"""Environment-driven configuration (same variable names as the old Spring Boot backend where possible)."""
from __future__ import annotations

import logging
import os
import secrets
from dataclasses import dataclass, field
from pathlib import Path

log = logging.getLogger("wwec")
BASE_DIR = Path(__file__).resolve().parent.parent


def _get(*names: str, default: str = "") -> str:
    for name in names:
        value = os.environ.get(name)
        if value is not None and value.strip() != "":
            return value.strip()
    return default


def _load_jwt_secret() -> str:
    configured = _get("WWEC_JWT_SECRET")
    if len(configured) >= 32:
        return configured
    path = BASE_DIR / "data" / ".jwt_secret"
    try:
        if path.exists():
            existing = path.read_text().strip()
            if len(existing) >= 32:
                return existing
        path.parent.mkdir(parents=True, exist_ok=True)
        generated = secrets.token_hex(32)
        path.write_text(generated)
        try:
            os.chmod(path, 0o600)
        except OSError:
            pass
        log.warning("WWEC_JWT_SECRET is not set (needs 32+ chars); generated one in %s. "
                    "Set WWEC_JWT_SECRET in your environment for production.", path)
        return generated
    except OSError:
        log.warning("WWEC_JWT_SECRET is not set and no writable data folder; using a temporary key "
                    "(everyone is logged out on restart).")
        return secrets.token_hex(32)


@dataclass
class Config:
    admin_username: str = "admin"
    admin_password: str = ""
    jwt_secret: str = ""
    jwt_expiration_seconds: int = 43200
    allowed_origins: list[str] = field(default_factory=lambda: ["http://localhost:3000", "https://*.vercel.app"])

    storage: str = "sqlite"  # "sqlite" | "sheets"
    db_path: str = str(BASE_DIR / "data" / "wwec.db")
    sheet_id: str = ""
    credentials_file: str = ""
    credentials_json: str = ""
    drive_photos_folder_id: str = ""
    cloudinary_cloud_name: str = ""
    cloudinary_api_key: str = ""
    cloudinary_api_secret: str = ""
    sheets_cache_ttl: int = 20

    mail_host: str = ""
    mail_port: int = 587
    mail_username: str = ""
    mail_password: str = ""
    mail_from: str = "no-reply@wwec.lk"

    @classmethod
    def from_env(cls) -> "Config":
        sheet_id = _get("WWEC_SHEET_ID")
        storage = _get("WWEC_STORAGE", default="sheets" if sheet_id else "sqlite").lower()
        db_path = _get("WWEC_DB_PATH", default=str(BASE_DIR / "data" / "wwec.db"))
        if not os.path.isabs(db_path):
            db_path = str((BASE_DIR / db_path).resolve())
        origins = [o.strip() for o in _get(
            "WWEC_ALLOWED_ORIGIN", default="http://localhost:3000,https://*.vercel.app").split(",") if o.strip()]
        creds_file = _get("GOOGLE_SERVICE_ACCOUNT_FILE")
        if creds_file and not os.path.isabs(creds_file):
            creds_file = str((BASE_DIR / creds_file).resolve())
        return cls(
            admin_username=_get("WWEC_ADMIN_USERNAME", default="admin"),
            admin_password=os.environ.get("WWEC_ADMIN_PASSWORD", "").strip(),
            jwt_secret=_load_jwt_secret(),
            jwt_expiration_seconds=int(_get("WWEC_JWT_EXPIRATION_MS", default="43200000")) // 1000,
            allowed_origins=origins,
            storage=storage,
            db_path=db_path,
            sheet_id=sheet_id,
            credentials_file=creds_file,
            credentials_json=_get("GOOGLE_SERVICE_ACCOUNT_JSON"),
            drive_photos_folder_id=_get("GOOGLE_DRIVE_PHOTOS_FOLDER_ID", "WWEC_DRIVE_PHOTOS_FOLDER_ID"),
            cloudinary_cloud_name=_get("CLOUDINARY_CLOUD_NAME"),
            cloudinary_api_key=_get("CLOUDINARY_API_KEY"),
            cloudinary_api_secret=_get("CLOUDINARY_API_SECRET"),
            sheets_cache_ttl=int(_get("WWEC_SHEETS_CACHE_TTL_SECONDS", default="20")),
            mail_host=_get("MAIL_HOST", "SPRING_MAIL_HOST"),
            mail_port=int(_get("MAIL_PORT", "SPRING_MAIL_PORT", default="587")),
            mail_username=_get("MAIL_USERNAME", "SPRING_MAIL_USERNAME"),
            mail_password=_get("MAIL_PASSWORD", "SPRING_MAIL_PASSWORD"),
            mail_from=_get("WWEC_MAIL_FROM", default="no-reply@wwec.lk"),
        )
