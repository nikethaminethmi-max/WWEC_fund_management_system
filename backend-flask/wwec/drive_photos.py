"""Upload and delete project part photos in a Google Drive folder using the service account."""
from __future__ import annotations

import io
import json
import mimetypes
import uuid

from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaIoBaseUpload

from .errors import ApiError

SCOPES = [
    "https://www.googleapis.com/auth/drive",
    "https://www.googleapis.com/auth/spreadsheets",
]

ALLOWED_MIME_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}

MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB per photo


def _build_drive_service(cfg):
    if not cfg.drive_photos_folder_id:
        raise ApiError(
            500,
            "GOOGLE_DRIVE_PHOTOS_FOLDER_ID is not configured on the backend.",
        )

    if cfg.credentials_json:
        info = json.loads(cfg.credentials_json)
        creds = service_account.Credentials.from_service_account_info(info, scopes=SCOPES)
    elif cfg.credentials_file:
        creds = service_account.Credentials.from_service_account_file(
            cfg.credentials_file, scopes=SCOPES
        )
    else:
        raise ApiError(
            500,
            "Google service account credentials are not configured.",
        )

    return build("drive", "v3", credentials=creds, cache_discovery=False)


def upload_part_photo_to_drive(cfg, part_id: str, file_storage, caption: str = "") -> dict:
    filename = (file_storage.filename or "photo.jpg").strip()
    mime_type = (file_storage.mimetype or "").lower().strip()

    if not mime_type or mime_type == "application/octet-stream":
        guessed, _ = mimetypes.guess_type(filename)
        mime_type = (guessed or "").lower()

    if mime_type not in ALLOWED_MIME_TYPES:
        raise ApiError(400, "Only JPG, PNG, WEBP, and GIF image files are allowed.")

    data = file_storage.read()
    if not data:
        raise ApiError(400, "Uploaded photo file is empty.")
    if len(data) > MAX_FILE_BYTES:
        raise ApiError(400, "Each photo must be 10 MB or smaller.")

    safe_name = f"{part_id}_{uuid.uuid4().hex[:8]}{ALLOWED_MIME_TYPES[mime_type]}"
    drive = _build_drive_service(cfg)

    try:
        metadata = {
            "name": safe_name,
            "parents": [cfg.drive_photos_folder_id],
        }
        media = MediaIoBaseUpload(io.BytesIO(data), mimetype=mime_type, resumable=False)
        created = (
            drive.files()
            .create(
                body=metadata,
                media_body=media,
                fields="id, name, webViewLink, webContentLink",
                supportsAllDrives=True,
            )
            .execute()
        )
        file_id = created["id"]

        # Allow anyone with the link to view the image in the portal
        drive.permissions().create(
            fileId=file_id,
            body={"type": "anyone", "role": "reader"},
            supportsAllDrives=True,
        ).execute()

        # Direct image URL for <img> tags + fallback view URL
        image_url = f"https://lh3.googleusercontent.com/d/{file_id}=w1600"
        view_url = created.get("webViewLink") or f"https://drive.google.com/file/d/{file_id}/view"

        return {
            "id": file_id,
            "name": created.get("name") or safe_name,
            "url": image_url,
            "viewUrl": view_url,
            "caption": (caption or "").strip(),
        }
    except HttpError as exc:
        raise ApiError(502, f"Google Drive upload failed: {exc}") from exc


def delete_part_photo_from_drive(cfg, photo_id: str) -> None:
    if not photo_id:
        return
    try:
        drive = _build_drive_service(cfg)
        drive.files().delete(fileId=photo_id, supportsAllDrives=True).execute()
    except HttpError as exc:
        # Ignore 404 if already removed from Drive
        if getattr(exc, "resp", None) and exc.resp.status == 404:
            return
        raise ApiError(502, f"Failed to delete photo from Google Drive: {exc}") from exc