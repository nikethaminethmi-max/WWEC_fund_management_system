"""Password hashing (bcrypt, compatible with hashes the Spring backend wrote), JWT tokens and role checks."""
from __future__ import annotations

import time
from dataclasses import dataclass
from functools import wraps

import bcrypt
import jwt
from flask import current_app, g, request

from .errors import ApiError


def _pw_bytes(password: str) -> bytes:
    return (password or "").encode("utf-8")[:72]  # bcrypt only uses the first 72 bytes


def hash_password(password: str) -> str:
    return bcrypt.hashpw(_pw_bytes(password), bcrypt.gensalt(rounds=10, prefix=b"2a")).decode("ascii")


def check_password(password: str, password_hash: str) -> bool:
    if not password_hash:
        return False
    try:
        return bcrypt.checkpw(_pw_bytes(password), password_hash.encode("utf-8"))
    except (ValueError, TypeError):
        return False


@dataclass
class Auth:
    subject: str
    role: str  # "STAFF" | "CUSTOMER"
    name: str


def generate_token(secret: str, lifetime_seconds: int, subject: str, role: str, display_name: str) -> str:
    now = int(time.time())
    return jwt.encode(
        {"sub": subject, "role": role, "name": display_name, "iat": now, "exp": now + lifetime_seconds},
        secret, algorithm="HS256")


def _read_auth() -> Auth | None:
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        return None
    token = header[7:].strip()
    try:
        claims = jwt.decode(token, current_app.config["WWEC"].jwt_secret, algorithms=["HS256"],
                            options={"require": ["exp", "sub"]})
    except jwt.PyJWTError:
        return None
    role = claims.get("role")
    if role not in ("STAFF", "CUSTOMER"):
        return None
    return Auth(str(claims["sub"]), role, claims.get("name") or "")


def require_roles(*roles: str):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            auth = _read_auth()
            if auth is None:
                raise ApiError(401, "Authentication required. Please sign in again.")
            if auth.role not in roles:
                raise ApiError(403, "You do not have permission to perform this action.")
            g.auth = auth
            return fn(*args, **kwargs)
        return wrapper
    return decorator
