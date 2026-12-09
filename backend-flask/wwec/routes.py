"""HTTP layer - same URLs, methods, request bodies and response shapes as WwecController.java."""
from __future__ import annotations

import os
from pathlib import Path
from flask import Blueprint, current_app, g, jsonify, request, send_from_directory

from . import validation as v
from .errors import ApiError
from .security import require_roles

api = Blueprint("api", __name__, url_prefix="/api")

STAFF = ("STAFF",)
STAFF_OR_CUSTOMER = ("STAFF", "CUSTOMER")
PHOTOS_UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads" / "part_photos"


def svc():
    return current_app.config["WWEC_SERVICE"]


def _body() -> dict:
    return v.body_dict(request.get_json(silent=True))


def _actor_name() -> str:
    return g.auth.name or g.auth.subject or "Staff"


# ---------- health ----------
@api.get("/health")
def health():
    return jsonify(status="UP")


# ---------- staff auth & setup ----------
@api.get("/auth/staff/setup-status")
@api.get("/auth/staff/status")
def staff_setup_status():
    return jsonify(svc().staff_setup_status())


@api.post("/auth/staff/setup")
def staff_setup():
    d = _body()
    req = {
        "username": v.text(d, "username", required=True, min_len=3, max_len=80),
        "password": v.text(d, "password", required=True, min_len=4, max_len=120),
        "staffName": v.text(d, "staffName", required=True, max_len=120),
        "staffTitle": v.text(d, "staffTitle", required=True, max_len=120),
    }
    return jsonify(svc().setup_initial_admin(req)), 201


@api.post("/auth/staff/login")
def staff_login():
    d = _body()
    req = {"username": v.text(d, "username", required=True), "password": v.text(d, "password", required=True)}
    return jsonify(svc().login_staff(req))


# ---------- customer auth & password reset ----------
@api.post("/auth/customer/login")
def customer_login():
    d = _body()
    req = {"email": v.text(d, "email", required=True, email=True), "password": v.text(d, "password", required=True)}
    return jsonify(svc().login_customer(req))


@api.post("/auth/customer/forgot-password")
def forgot_password():
    d = _body()
    email = v.text(d, "email", required=True, email=True)
    return jsonify(svc().request_password_reset(email))


@api.post("/auth/customer/reset-password")
def reset_password():
    d = _body()
    req = {
        "email": v.text(d, "email", required=True, email=True),
        "code": v.text(d, "code", required=True, pattern=r"\d{6}", pattern_message="Verification code must be 6 digits"),
        "newPassword": v.text(d, "newPassword", required=True, min_len=4, max_len=120),
    }
    svc().reset_password_with_code(req)
    return jsonify(message="Password has been reset successfully.")


@api.post("/auth/customer/change-password")
@require_roles(*STAFF_OR_CUSTOMER)
def change_password():
    d = _body()
    req = {
        "currentPassword": v.text(d, "currentPassword", required=True),
        "newPassword": v.text(d, "newPassword", required=True, min_len=4, max_len=120),
    }
    svc().change_customer_password(g.auth.subject, req)
    return jsonify(message="Password updated successfully.")


# ---------- bootstrap ----------
@api.get("/bootstrap/staff")
@require_roles(*STAFF)
def staff_bootstrap():
    return jsonify(svc().staff_bootstrap())


@api.get("/bootstrap/customer/<customer_id>")
@require_roles(*STAFF_OR_CUSTOMER)
def customer_bootstrap(customer_id):
    if g.auth.role == "CUSTOMER" and g.auth.subject != customer_id:
        raise ApiError(403, "You can only view your own projects and payments.")
    return jsonify(svc().customer_bootstrap(customer_id))


# ---------- customers & projects ----------
@api.post("/customers/register")
@require_roles(*STAFF)
def register_customer():
    d = _body()
    req = {
        "customerName": v.text(d, "customerName", required=True, max_len=150),
        "contactNumber": v.text(d, "contactNumber", required=True, max_len=40),
        "email": v.text(d, "email", required=True, email=True, max_len=180),
        "password": v.text(d, "password", required=True, min_len=4, max_len=120),
        "address": v.text(d, "address", required=True, max_len=300),
        "projectName": v.text(d, "projectName", required=True, max_len=180),
        "projectLocation": v.text(d, "projectLocation", required=True, max_len=180),
        "projectDescription": v.text(d, "projectDescription", max_len=1000),
        "startDate": v.text(d, "startDate", required=True),
        "expectedCompletionDate": v.text(d, "expectedCompletionDate", required=True),
    }
    return jsonify(svc().register_customer_and_first_project(req)), 201


@api.put("/customers/<customer_id>")
@require_roles(*STAFF)
def update_customer(customer_id):
    d = _body()
    req = {
        "name": v.text(d, "name", required=True, max_len=150),
        "contactNumber": v.text(d, "contactNumber", required=True, max_len=40),
        "email": v.text(d, "email", required=True, email=True, max_len=180),
        "password": v.text(d, "password", min_len=4, max_len=120),
        "address": v.text(d, "address", required=True, max_len=300),
    }
    return jsonify(svc().update_customer(customer_id, req))


def _project_request(d: dict) -> dict:
    return {
        "customerId": v.text(d, "customerId", required=True),
        "name": v.text(d, "name", required=True, max_len=180),
        "location": v.text(d, "location", required=True, max_len=180),
        "description": v.text(d, "description", max_len=1000),
        "startDate": v.text(d, "startDate", required=True),
        "expectedCompletionDate": v.text(d, "expectedCompletionDate", required=True),
    }


@api.post("/projects")
@require_roles(*STAFF)
def create_project():
    return jsonify(svc().create_project(_project_request(_body()))), 201


@api.put("/projects/<project_id>")
@require_roles(*STAFF)
def update_project(project_id):
    return jsonify(svc().update_project(project_id, _project_request(_body())))


# ---------- project parts ----------
def _part_request(d, prefix: str = "") -> dict:
    d = v.body_dict(d)
    return {
        "name": v.text(d, "name", required=True, max_len=180),
        "description": v.text(d, "description", max_len=1000),
        "agreedCost": v.integer(d, "agreedCost", minimum=1),
        "order": v.integer(d, "order", minimum=1),
        "paymentStatus": v.text(d, "paymentStatus"),
        "constructionStatus": v.text(d, "constructionStatus"),
    }


@api.post("/projects/<project_id>/parts")
@require_roles(*STAFF)
def add_parts(project_id):
    d = _body()
    items = d.get("parts")
    if not isinstance(items, list) or not items:
        raise ApiError(400, "parts: must not be empty")
    parts = [_part_request(item) for item in items]
    return jsonify(svc().add_parts(project_id, parts, _actor_name())), 201


@api.put("/parts/<part_id>")
@require_roles(*STAFF)
def update_part(part_id):
    return jsonify(svc().update_part(part_id, _part_request(_body())))


@api.delete("/parts/<part_id>")
@require_roles(*STAFF)
def delete_part(part_id):
    svc().delete_part(part_id)
    return "", 204


@api.patch("/parts/<part_id>/reorder")
@require_roles(*STAFF)
def reorder_part(part_id):
    direction = (request.args.get("direction") or "").strip()
    if not direction:
        body = request.get_json(silent=True)
        direction = (body.get("direction") if isinstance(body, dict) else None) or "down"
    if direction not in ("up", "down"):
        raise ApiError(400, 'direction: must match "up|down"')
    return jsonify(svc().reorder_part(part_id, direction))


@api.patch("/parts/<part_id>/status")
@require_roles(*STAFF)
def update_construction_status(part_id):
    status = v.text(_body(), "constructionStatus", required=True,
                    pattern=r"Not Started|In Progress|Completed",
                    pattern_message='must match "Not Started|In Progress|Completed"')
    return jsonify(svc().update_construction_status(part_id, status))


@api.post("/parts/<part_id>/photos")
@require_roles(*STAFF)
def upload_part_photos(part_id):
    files = request.files.getlist("photos") or request.files.getlist("photo")
    if not files:
        raise ApiError(400, "Please choose at least one photo file to upload.")
    caption = (request.form.get("caption") or "").strip()
    return jsonify(svc().upload_part_photos(part_id, files, caption=caption, base_url=request.host_url)), 201


@api.delete("/parts/<part_id>/photos/<photo_id>")
@require_roles(*STAFF)
def delete_part_photo(part_id, photo_id):
    return jsonify(svc().delete_part_photo(part_id, photo_id))


@api.get("/uploads/part-photos/<filename>")
def serve_part_photo(filename):
    clean_name = os.path.basename(filename)
    return send_from_directory(PHOTOS_UPLOAD_DIR, clean_name)


# ---------- payments ----------
@api.post("/payments")
@require_roles(*STAFF)
def record_payment():
    d = _body()
    req = {
        "customerId": v.text(d, "customerId", required=True),
        "projectId": v.text(d, "projectId", required=True),
        "partId": v.text(d, "partId", required=True),
        "amount": v.integer(d, "amount", minimum=1),
        "method": v.text(d, "method", required=True, pattern=r"Cash|Bank Transfer|Cheque",
                         pattern_message='must match "Cash|Bank Transfer|Cheque"'),
        "date": v.text(d, "date", required=True),
        "reference": v.text(d, "reference", required=True, max_len=120),
    }
    return jsonify(svc().record_payment(req, _actor_name())), 201