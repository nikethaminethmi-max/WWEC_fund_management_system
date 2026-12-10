"""Upload and delete project part photos on Cloudinary (free plan, no card needed).

Used instead of Google Drive because Google does not let service accounts store files in a
normal (personal) Drive folder ("Service Accounts do not have storage quota").
"""
from __future__ import annotations

import hashlib
import mimetypes
import time
import uuid

import requests

from .errors import ApiError

ALLOWED_MIME_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB per photo
TIMEOUT_SECONDS = 25


def is_configured(cfg) -> bool:
    return bool(cfg.cloudinary_cloud_name and cfg.cloudinary_api_key and cfg.cloudinary_api_secret)


def _sign(params: dict, api_secret: str) -> str:
    to_sign = "&".join(f"{k}={params[k]}" for k in sorted(params) if params[k] not in (None, ""))
    return hashlib.sha1((to_sign + api_secret).encode("utf-8")).hexdigest()


def _url(cfg, action: str) -> str:
    return f"https://api.cloudinary.com/v1_1/{cfg.cloudinary_cloud_name}/image/{action}"


def upload_part_photo(cfg, part_id: str, file_storage, caption: str = "") -> dict:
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

    safe_part = "".join(ch for ch in (part_id or "part") if ch.isalnum() or ch in "-_") or "part"
    public_id = f"wwec_{safe_part}_{uuid.uuid4().hex[:10]}"  # no "/" so it works in URLs
    params = {"public_id": public_id, "timestamp": str(int(time.time()))}
    params_signed = dict(params, signature=_sign(params, cfg.cloudinary_api_secret), api_key=cfg.cloudinary_api_key)

    try:
        res = requests.post(
            _url(cfg, "upload"),
            data=params_signed,
            files={"file": (filename, data, mime_type)},
            timeout=TIMEOUT_SECONDS,
        )
    except requests.RequestException as exc:
        raise ApiError(502, f"Photo upload failed: could not reach Cloudinary ({exc.__class__.__name__}).") from exc

    try:
        body = res.json()
    except ValueError:
        body = {}
    if res.status_code != 200 or not body.get("secure_url"):
        reason = (body.get("error") or {}).get("message") or f"HTTP {res.status_code}"
        raise ApiError(502, f"Photo upload failed: {reason}")

    url = body["secure_url"]
    return {
        "id": body.get("public_id") or public_id,
        "name": filename,
        "url": url,
        "viewUrl": url,
        "caption": (caption or "").strip(),
    }


def delete_part_photo(cfg, photo_id: str) -> None:
    if not photo_id:
        return
    params = {"public_id": photo_id, "timestamp": str(int(time.time()))}
    params_signed = dict(params, signature=_sign(params, cfg.cloudinary_api_secret), api_key=cfg.cloudinary_api_key)
    try:
        res = requests.post(_url(cfg, "destroy"), data=params_signed, timeout=TIMEOUT_SECONDS)
    except requests.RequestException as exc:
        raise ApiError(502, f"Failed to delete photo: {exc.__class__.__name__}") from exc
    if res.status_code != 200:
        raise ApiError(502, f"Failed to delete photo: HTTP {res.status_code}")
