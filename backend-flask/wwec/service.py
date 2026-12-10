"""Business logic - WwecService with local part-photo storage."""
from __future__ import annotations

import json
import os
import re
import secrets
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from werkzeug.utils import secure_filename

from . import cloudinary_photos
from .drive_photos import delete_part_photo_from_drive, upload_part_photo_to_drive
from .errors import ApiError
from .security import check_password, generate_token, hash_password

_TRAILING_DIGITS = re.compile(r"(\d+)$")
CONSTRUCTION_STATUSES = ("Not Started", "In Progress", "Completed")
ALLOWED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
BACKEND_ROOT = Path(__file__).resolve().parent.parent
PHOTOS_UPLOAD_DIR = BACKEND_ROOT / "uploads" / "part_photos"


def _save_part_photo_locally(part_id: str, file_storage, caption: str = "", base_url: str = "") -> dict:
    original_name = secure_filename(getattr(file_storage, "filename", "") or "photo.jpg")
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        ext = ".jpg"

    PHOTOS_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    photo_id = uuid.uuid4().hex[:12]
    safe_part = re.sub(r"[^A-Za-z0-9_-]", "", part_id or "part") or "part"
    stored_filename = f"{safe_part}_{photo_id}{ext}"
    destination = PHOTOS_UPLOAD_DIR / stored_filename

    file_storage.save(str(destination))

    prefix = (base_url or "http://localhost:8080").rstrip("/")
    photo_url = f"{prefix}/api/uploads/part-photos/{stored_filename}"

    return {
        "id": stored_filename,
        "name": original_name or stored_filename,
        "url": photo_url,
        "viewUrl": photo_url,
        "caption": caption,
    }


def _delete_part_photo_locally(photo_id: str) -> None:
    if not photo_id:
        return
    clean_name = Path(os.path.basename(photo_id)).name
    if not clean_name:
        return
    target = (PHOTOS_UPLOAD_DIR / clean_name).resolve()
    upload_root = PHOTOS_UPLOAD_DIR.resolve()
    if upload_root in target.parents and target.is_file():
        try:
            target.unlink()
        except OSError:
            pass


def parse_photos_json(raw) -> list[dict]:
    if not raw:
        return []
    if isinstance(raw, list):
        return [item for item in raw if isinstance(item, dict) and item.get("url")]
    try:
        parsed = json.loads(str(raw))
        if isinstance(parsed, list):
            return [
                {
                    "id": str(item.get("id") or ""),
                    "name": str(item.get("name") or ""),
                    "url": str(item.get("url") or ""),
                    "viewUrl": str(item.get("viewUrl") or item.get("url") or ""),
                    "caption": str(item.get("caption") or ""),
                }
                for item in parsed
                if isinstance(item, dict) and item.get("url")
            ]
    except (ValueError, TypeError):
        pass
    return []


def dump_photos_json(photos: list[dict]) -> str:
    return json.dumps(photos, ensure_ascii=False)


# ---------- DTO mapping (never exposes password hashes) ----------
def customer_dto(c: dict) -> dict:
    return {"id": c["id"], "name": c["name"], "contactNumber": c["contact_number"], "email": c["email"],
            "address": c["address"], "registrationDate": c["registration_date"]}


def project_dto(p: dict) -> dict:
    return {"id": p["id"], "customerId": p["customer_id"], "name": p["name"], "location": p["location"],
            "description": p["description"], "startDate": p["start_date"],
            "expectedCompletionDate": p["expected_completion_date"], "createdAt": p["created_at"]}


def part_dto(p: dict) -> dict:
    return {"id": p["id"], "projectId": p["project_id"], "order": p["part_order"], "name": p["name"],
            "description": p["description"], "agreedCost": p["agreed_cost"], "paidAmount": p["paid_amount"],
            "constructionStatus": p["construction_status"], "photos": parse_photos_json(p.get("photos_json"))}


def payment_dto(p: dict) -> dict:
    return {"id": p["id"], "customerId": p["customer_id"], "projectId": p["project_id"], "partId": p["part_id"],
            "amount": p["amount"], "method": p["method"], "date": p["date"], "reference": p["reference"],
            "confirmed_by": p["confirmed_by"], "status": p["status"]}


# ---------- helpers ----------
def next_id(prefix: str, existing_ids, start_at: int) -> str:
    max_num = start_at - 1
    for ident in existing_ids:
        m = _TRAILING_DIGITS.search(ident or "")
        if m:
            max_num = max(max_num, int(m.group(1)))
    return f"{prefix}-{max(start_at, max_num + 1):03d}"


def normalize_construction_status(raw) -> str:
    return raw if raw in CONSTRUCTION_STATUSES else "Not Started"


def _find_customer_by_email(db, email: str):
    wanted = email.strip().lower()
    return next((c for c in db.all("customers") if c["email"].lower() == wanted), None)


def _parse_instant(value: str) -> datetime:
    if not value:
        return datetime.fromtimestamp(0, timezone.utc)
    text = value.strip().replace("Z", "+00:00")
    text = re.sub(r"\.(\d+)", lambda m: "." + (m.group(1) + "000000")[:6], text)
    dt = datetime.fromisoformat(text)
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _eq(a: str, b: str) -> bool:
    return secrets.compare_digest((a or "").encode("utf-8"), (b or "").encode("utf-8"))


class WwecService:
    def __init__(self, store, config, mailer):
        self.store = store
        self.cfg = config
        self.mailer = mailer

    def _token(self, subject: str, role: str, name: str) -> str:
        return generate_token(self.cfg.jwt_secret, self.cfg.jwt_expiration_seconds, subject, role, name)

    # ---------- staff auth & first-run setup ----------
    def staff_setup_status(self) -> dict:
        env_configured = bool(self.cfg.admin_password)
        with self.store.tx(write=False) as db:
            requires_setup = not env_configured and db.count("admins") == 0
        return {"requiresSetup": requires_setup, "envConfigured": env_configured}

    def setup_initial_admin(self, req: dict) -> dict:
        if self.cfg.admin_password:
            raise ApiError(409, "Admin credentials are already configured by environment variables.")
        with self.store.tx() as db:
            if db.count("admins") > 0:
                raise ApiError(409, "Admin account has already been claimed.")
            admin = {"username": req["username"].strip().lower(), "password_hash": hash_password(req["password"].strip()),
                     "staff_name": req["staffName"].strip(), "staff_title": req["staffTitle"].strip()}
            db.save("admins", admin)
        token = self._token(admin["username"], "STAFF", admin["staff_name"])
        return {"token": token, "role": "staff", "staffName": admin["staff_name"], "staffTitle": admin["staff_title"]}

    def login_staff(self, req: dict) -> dict:
        username = req["username"].strip().lower()
        bad = ApiError(401, "Invalid admin username or password.")
        if self.cfg.admin_password:
            if _eq(username, self.cfg.admin_username.strip().lower()) and _eq(req["password"], self.cfg.admin_password):
                name, title = "WWEC Administrator", "Project Coordinator"
                return {"token": self._token(username, "STAFF", name), "role": "staff",
                        "staffName": name, "staffTitle": title}
            raise bad
        with self.store.tx(write=False) as db:
            admin = db.get("admins", username)
        if not admin or not check_password(req["password"], admin["password_hash"]):
            raise bad
        return {"token": self._token(admin["username"], "STAFF", admin["staff_name"]), "role": "staff",
                "staffName": admin["staff_name"], "staffTitle": admin["staff_title"]}

    # ---------- customer auth & password reset ----------
    def login_customer(self, req: dict) -> dict:
        with self.store.tx(write=False) as db:
            customer = _find_customer_by_email(db, req["email"])
        if not customer or not check_password(req["password"], customer["password_hash"]):
            raise ApiError(401, "Invalid customer email or password.")
        token = self._token(customer["id"], "CUSTOMER", customer["name"])
        return {"token": token, "role": "customer", "customerId": customer["id"], "customer": customer_dto(customer)}

    def request_password_reset(self, email: str) -> dict:
        normalized = email.strip().lower()
        delivered = False
        pending = None
        with self.store.tx() as db:
            customer = _find_customer_by_email(db, normalized)
            if customer:
                for token in db.all("reset_tokens"):
                    if token["email"].lower() == normalized and not token["used"]:
                        token["used"] = True
                        db.save("reset_tokens", token)
                code = str(100000 + secrets.randbelow(900000))
                db.save("reset_tokens", {
                    "id": 0, "customer_id": customer["id"], "email": customer["email"], "code_hash": hash_password(code),
                    "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat(),
                    "used": False, "failed_attempts": 0})
                pending = (customer["email"], customer["name"], code)
        if pending:
            delivered = self.mailer.send_password_reset_code(*pending)
        return {"message": "If an account exists for that email address, a 6-digit verification code has been sent.",
                "emailDelivered": delivered}

    def reset_password_with_code(self, req: dict) -> None:
        normalized = req["email"].strip().lower()
        error = None
        with self.store.tx() as db:
            candidates = [t for t in db.all("reset_tokens") if t["email"].lower() == normalized and not t["used"]]
            if not candidates:
                raise ApiError(400, "Invalid or expired verification code.")
            token = max(candidates, key=lambda t: t["id"])
            if datetime.now(timezone.utc) > _parse_instant(token["expires_at"]):
                token["used"] = True
                db.save("reset_tokens", token)
                error = ApiError(400, "This verification code has expired. Please request a new code.")
            elif token["failed_attempts"] >= 5:
                token["used"] = True
                db.save("reset_tokens", token)
                error = ApiError(429, "Too many incorrect attempts. Please request a new verification code.")
            elif not check_password(req["code"].strip(), token["code_hash"]):
                token["failed_attempts"] += 1
                db.save("reset_tokens", token)
                error = ApiError(400, "Incorrect verification code.")
            else:
                customer = db.get("customers", token["customer_id"])
                if not customer:
                    raise ApiError(404, "Customer account not found.")
                customer["password_hash"] = hash_password(req["newPassword"].strip())
                db.save("customers", customer)
                token["used"] = True
                db.save("reset_tokens", token)
        if error:
            raise error

    def change_customer_password(self, customer_id: str, req: dict) -> None:
        with self.store.tx() as db:
            customer = db.get("customers", customer_id)
            if not customer:
                raise ApiError(404, "Customer account not found.")
            if not check_password(req["currentPassword"], customer["password_hash"]):
                raise ApiError(400, "Your current password is incorrect.")
            if check_password(req["newPassword"].strip(), customer["password_hash"]):
                raise ApiError(400, "New password must be different from your current password.")
            customer["password_hash"] = hash_password(req["newPassword"].strip())
            db.save("customers", customer)

    # ---------- bootstrap queries ----------
    def staff_bootstrap(self) -> dict:
        with self.store.tx(write=False) as db:
            parts = sorted(db.all("parts"), key=lambda p: p["part_order"])
            return {"customers": [customer_dto(c) for c in db.all("customers")],
                    "projects": [project_dto(p) for p in db.all("projects")],
                    "parts": [part_dto(p) for p in parts],
                    "payments": [payment_dto(p) for p in db.all("payments")]}

    def customer_bootstrap(self, customer_id: str) -> dict:
        with self.store.tx(write=False) as db:
            customer = db.get("customers", customer_id)
            if not customer:
                raise ApiError(404, "Customer not found.")
            projects = [p for p in db.all("projects") if p["customer_id"] == customer_id]
            ids = {p["id"] for p in projects}
            parts = sorted((p for p in db.all("parts") if p["project_id"] in ids), key=lambda p: p["part_order"])
            payments = sorted((p for p in db.all("payments") if p["customer_id"] == customer_id),
                              key=lambda p: p["date"], reverse=True)
            return {"customers": [customer_dto(customer)], "projects": [project_dto(p) for p in projects],
                    "parts": [part_dto(p) for p in parts], "payments": [payment_dto(p) for p in payments]}

    # ---------- staff mutations ----------
    def register_customer_and_first_project(self, req: dict) -> dict:
        if req["expectedCompletionDate"] < req["startDate"]:
            raise ApiError(400, "Expected completion date must be on or after start date.")
        with self.store.tx() as db:
            if _find_customer_by_email(db, req["email"]):
                raise ApiError(409, "A customer account with this email already exists.")
            today = date.today().isoformat()
            customer_id = next_id("CUST", [c["id"] for c in db.all("customers")], 1)
            project_id = next_id("PRJ", [p["id"] for p in db.all("projects")], 1)
            customer = db.save("customers", {
                "id": customer_id, "name": req["customerName"].strip(), "contact_number": req["contactNumber"].strip(),
                "email": req["email"].strip(), "password_hash": hash_password(req["password"].strip()),
                "address": req["address"].strip(), "registration_date": today})
            project = db.save("projects", {
                "id": project_id, "customer_id": customer_id, "name": req["projectName"].strip(),
                "location": req["projectLocation"].strip(), "description": (req.get("projectDescription") or "").strip(),
                "start_date": req["startDate"], "expected_completion_date": req["expectedCompletionDate"],
                "created_at": today})
        return {"customer": customer_dto(customer), "project": project_dto(project)}

    def update_customer(self, customer_id: str, req: dict) -> dict:
        with self.store.tx() as db:
            customer = db.get("customers", customer_id)
            if not customer:
                raise ApiError(404, "Customer not found.")
            other = _find_customer_by_email(db, req["email"])
            if other and other["id"] != customer_id:
                raise ApiError(409, "Another customer already uses this email address.")
            customer["name"] = req["name"].strip()
            customer["contact_number"] = req["contactNumber"].strip()
            customer["email"] = req["email"].strip()
            customer["address"] = req["address"].strip()
            if req.get("password") and req["password"].strip():
                customer["password_hash"] = hash_password(req["password"].strip())
            return customer_dto(db.save("customers", customer))

    def create_project(self, req: dict) -> dict:
        with self.store.tx() as db:
            if not db.get("customers", req["customerId"]):
                raise ApiError(404, "Customer not found.")
            project_id = next_id("PRJ", [p["id"] for p in db.all("projects")], 1)
            return project_dto(db.save("projects", {
                "id": project_id, "customer_id": req["customerId"], "name": req["name"].strip(),
                "location": req["location"].strip(), "description": (req.get("description") or "").strip(),
                "start_date": req["startDate"], "expected_completion_date": req["expectedCompletionDate"],
                "created_at": date.today().isoformat()}))

    def update_project(self, project_id: str, req: dict) -> dict:
        with self.store.tx() as db:
            project = db.get("projects", project_id)
            if not project:
                raise ApiError(404, "Project not found.")
            project.update({"name": req["name"].strip(), "location": req["location"].strip(),
                            "description": (req.get("description") or "").strip(),
                            "start_date": req["startDate"], "expected_completion_date": req["expectedCompletionDate"]})
            return project_dto(db.save("projects", project))

    def add_parts(self, project_id: str, parts: list[dict], staff_name: str) -> list[dict]:
        with self.store.tx() as db:
            project = db.get("projects", project_id)
            if not project:
                raise ApiError(404, "Project not found.")
            part_ids = [p["id"] for p in db.all("parts")]
            pay_ids = [p["id"] for p in db.all("payments")]
            created = []
            for item in parts:
                part_id = next_id("PART", part_ids, 101)
                part_ids.append(part_id)
                is_paid = (item.get("paymentStatus") or "").lower() == "paid"
                part = db.save("parts", {
                    "id": part_id, "project_id": project_id, "part_order": item["order"], "name": item["name"].strip(),
                    "description": (item.get("description") or "").strip(), "agreed_cost": item["agreedCost"],
                    "paid_amount": item["agreedCost"] if is_paid else 0,
                    "construction_status": normalize_construction_status(item.get("constructionStatus")),
                    "photos_json": "[]"})
                created.append(part_dto(part))
                if is_paid:
                    pay_id = next_id("PAY", pay_ids, 1001)
                    pay_ids.append(pay_id)
                    db.save("payments", {
                        "id": pay_id, "customer_id": project["customer_id"], "project_id": project["id"],
                        "part_id": part_id, "amount": item["agreedCost"], "method": "Bank Transfer",
                        "date": date.today().isoformat(), "reference": "INIT-" + part_id,
                        "confirmed_by": staff_name, "status": "Confirmed"})
            return created

    def update_part(self, part_id: str, req: dict) -> dict:
        with self.store.tx() as db:
            part = db.get("parts", part_id)
            if not part:
                raise ApiError(404, "Project part not found.")
            part["name"] = req["name"].strip()
            part["description"] = (req.get("description") or "").strip()
            part["agreed_cost"] = req["agreedCost"]
            part["part_order"] = req["order"]
            status = (req.get("paymentStatus") or "").lower()
            if status == "paid":
                part["paid_amount"] = req["agreedCost"]
            elif status == "pending":
                part["paid_amount"] = 0
            else:
                part["paid_amount"] = min(part["paid_amount"], req["agreedCost"])
            if req.get("constructionStatus") and req["constructionStatus"].strip():
                part["construction_status"] = normalize_construction_status(req["constructionStatus"])
            return part_dto(db.save("parts", part))

    def delete_part(self, part_id: str) -> None:
        with self.store.tx() as db:
            part = db.get("parts", part_id)
            if not part:
                raise ApiError(404, "Project part not found.")
            if part["paid_amount"] > 0:
                raise ApiError(400, "Cannot delete a project part that already has recorded payments.")
            existing_photos = parse_photos_json(part.get("photos_json"))
            db.delete("parts", part_id)
        for photo in existing_photos:
            if photo.get("id"):
                _delete_part_photo_locally(photo["id"])

    def upload_part_photos(self, part_id: str, files: list, caption: str = "", base_url: str = "") -> dict:
        with self.store.tx(write=False) as db:
            part = db.get("parts", part_id)
            if not part:
                raise ApiError(404, "Project part not found.")

        uploaded = []
        for f in files:
            if cloudinary_photos.is_configured(self.cfg):
                # Production (recommended): Cloudinary. Hosting disks are read-only / temporary.
                uploaded.append(cloudinary_photos.upload_part_photo(self.cfg, part_id, f, caption=caption))
            elif self.cfg.drive_photos_folder_id:
                uploaded.append(upload_part_photo_to_drive(self.cfg, part_id, f, caption=caption))
            else:
                uploaded.append(_save_part_photo_locally(part_id, f, caption=caption, base_url=base_url))

        with self.store.tx() as db:
            current = db.get("parts", part_id)
            if not current:
                raise ApiError(404, "Project part not found.")
            photos = parse_photos_json(current.get("photos_json"))
            photos.extend(uploaded)
            current["photos_json"] = dump_photos_json(photos)
            saved = db.save("parts", current)
            return part_dto(saved)

    def delete_part_photo(self, part_id: str, photo_id: str) -> dict:
        with self.store.tx() as db:
            part = db.get("parts", part_id)
            if not part:
                raise ApiError(404, "Project part not found.")
            photos = parse_photos_json(part.get("photos_json"))
            remaining = [p for p in photos if p.get("id") != photo_id]
            if len(remaining) == len(photos):
                raise ApiError(404, "Photo not found on this project part.")
            part["photos_json"] = dump_photos_json(remaining)
            saved = db.save("parts", part)
            dto = part_dto(saved)

        if "." not in photo_id and (cloudinary_photos.is_configured(self.cfg) or self.cfg.drive_photos_folder_id):
            # Cloudinary / Drive ids have no extension; local files are named like PART_abc123.jpg
            try:
                if cloudinary_photos.is_configured(self.cfg):
                    cloudinary_photos.delete_part_photo(self.cfg, photo_id)
                else:
                    delete_part_photo_from_drive(self.cfg, photo_id)
            except ApiError:
                pass  # the photo is already removed from the part; do not block on remote cleanup
        else:
            _delete_part_photo_locally(photo_id)
        return dto

    def reorder_part(self, part_id: str, direction: str) -> list[dict]:
        with self.store.tx() as db:
            target = db.get("parts", part_id)
            if not target:
                raise ApiError(404, "Project part not found.")
            ordered = sorted((p for p in db.all("parts") if p["project_id"] == target["project_id"]),
                             key=lambda p: p["part_order"])
            idx = next((i for i, p in enumerate(ordered) if p["id"] == part_id), -1)
            swap = idx - 1 if direction == "up" else idx + 1
            if idx >= 0 and 0 <= swap < len(ordered):
                moved = ordered.pop(idx)
                ordered.insert(swap, moved)
                for i, p in enumerate(ordered):
                    p["part_order"] = i + 1
                    db.save("parts", p)
            return [part_dto(p) for p in ordered]

    def update_construction_status(self, part_id: str, status: str) -> dict:
        with self.store.tx() as db:
            part = db.get("parts", part_id)
            if not part:
                raise ApiError(404, "Project part not found.")
            part["construction_status"] = normalize_construction_status(status)
            return part_dto(db.save("parts", part))

    def record_payment(self, req: dict, staff_name: str) -> dict:
        with self.store.tx() as db:
            part = db.get("parts", req["partId"])
            if not part:
                raise ApiError(404, "Project part not found.")
            if part["project_id"] != req["projectId"]:
                raise ApiError(400, "Selected part does not belong to this project.")
            project = db.get("projects", req["projectId"])
            if not project or project["customer_id"] != req["customerId"]:
                raise ApiError(400, "Selected project does not belong to this customer.")
            remaining = part["agreed_cost"] - part["paid_amount"]
            if req["amount"] > remaining:
                raise ApiError(400, "Payment exceeds remaining balance for this project part.")
            pay_id = next_id("PAY", [p["id"] for p in db.all("payments")], 1001)
            payment = db.save("payments", {
                "id": pay_id, "customer_id": req["customerId"], "project_id": req["projectId"],
                "part_id": req["partId"], "amount": req["amount"], "method": req["method"], "date": req["date"],
                "reference": req["reference"].strip(), "confirmed_by": staff_name, "status": "Confirmed"})
            part["paid_amount"] = min(part["agreed_cost"], part["paid_amount"] + req["amount"])
            db.save("parts", part)
            return payment_dto(payment)
