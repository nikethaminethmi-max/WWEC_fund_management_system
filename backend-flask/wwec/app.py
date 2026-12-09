from __future__ import annotations

import logging
import re

from flask import Flask, Response, jsonify, request
from werkzeug.exceptions import HTTPException

from .config import Config
from .errors import ApiError
from .mailer import Mailer
from .routes import api
from .service import WwecService
from .storage import build_store

log = logging.getLogger("wwec")


def _origin_regex(pattern: str) -> re.Pattern:
    return re.compile("^" + re.escape(pattern).replace(r"\*", r"[A-Za-z0-9.-]+") + "$")


def create_app(config: Config | None = None, store=None) -> Flask:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
    config = config or Config.from_env()
    store = store or build_store(config)

    app = Flask(__name__)
    app.json.sort_keys = False
    app.config["WWEC"] = config
    app.config["WWEC_SERVICE"] = WwecService(store, config, Mailer(config))
    app.register_blueprint(api)

    origin_patterns = [_origin_regex(o) for o in config.allowed_origins if o != "*"]

    @app.after_request
    def add_headers(resp: Response):
        origin = request.headers.get("Origin")
        if origin and any(p.match(origin) for p in origin_patterns):
            resp.headers["Access-Control-Allow-Origin"] = origin
            resp.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
            resp.headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type"
            resp.headers["Access-Control-Max-Age"] = "3600"
            resp.headers.add("Vary", "Origin")
        resp.headers.setdefault("X-Content-Type-Options", "nosniff")
        return resp

    def plain(message: str, status: int) -> Response:
        # The React app shows the raw response body in its error toasts, so send a readable sentence.
        return Response(message, status=status, mimetype="text/plain")

    @app.errorhandler(ApiError)
    def handle_api_error(err: ApiError):
        return plain(err.message, err.status)

    @app.errorhandler(HTTPException)
    def handle_http_error(err: HTTPException):
        return plain(err.description or err.name, err.code or 500)

    @app.errorhandler(Exception)
    def handle_unexpected(err: Exception):
        log.exception("Unhandled error: %s", err)
        return plain("Something went wrong on the server. Please try again.", 500)

    @app.get("/")
    def index():
        return jsonify(service="WWEC Construction Fund Management API", status="UP", health="/api/health")

    log.info("WWEC backend ready (storage: %s)", store.kind)
    return app
