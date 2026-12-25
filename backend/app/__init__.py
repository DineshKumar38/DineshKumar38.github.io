
"""Portfolio backend: a small Flask API plus the built React site."""
from pathlib import Path

from flask import Flask, abort, jsonify, request, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import HTTPException
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.security import generate_password_hash

from . import db
from .config import load_settings
from .ratelimit import RateLimiter
from .routes_admin import bp as admin_bp
from .routes_public import bp as public_bp

API_ERRORS = {
    400: "The request couldn't be read. Send valid JSON.",
    404: "Not found.",
    405: "That method isn't allowed here.",
    413: "The request is too large.",
}


def create_app(overrides: dict | None = None) -> Flask:
    settings = load_settings()
    if overrides:
        settings.update(overrides)

    app = Flask(__name__, static_folder=None)
    app.config.update(settings)

    # Allow the GitHub Pages frontend to access the API.
    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": ["https://dineshkumar38.github.io"],
                "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
                "allow_headers": ["Content-Type", "Authorization"],
            }
        },
    )

    app.config["MAX_CONTENT_LENGTH"] = 64 * 1024

    password = app.config.pop("ADMIN_PASSWORD", "") or ""
    app.config["ADMIN_PASSWORD_HASH"] = (
        generate_password_hash(password) if len(password) >= 8 else None
    )

    if not app.config["ADMIN_PASSWORD_HASH"]:
        app.logger.warning(
            "ADMIN_PASSWORD is missing or under 8 characters, so admin login is off."
        )

    if app.config.get("SECRET_KEY_GENERATED"):
        app.logger.warning(
            "SECRET_KEY isn't set; using a random one. Admins will be logged out on restart."
        )

    if app.config.get("TRUST_PROXY"):
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)

    app.extensions["limiters"] = {
        "message": RateLimiter(*app.config["MESSAGE_LIMIT"]),
        "login": RateLimiter(*app.config["LOGIN_LIMIT"]),
    }

    db.init_app(app)
    app.register_blueprint(public_bp)
    app.register_blueprint(admin_bp)

    _register_errors(app)
    _register_headers(app)
    _register_frontend(app)

    return app


def _register_errors(app: Flask) -> None:
    @app.errorhandler(HTTPException)
    def http_error(err):
        if request.path.startswith("/api/"):
            return jsonify(error=API_ERRORS.get(err.code, err.description)), err.code
        return err

    @app.errorhandler(Exception)
    def server_error(err):
        app.logger.exception("Unhandled error")
        if request.path.startswith("/api/"):
            return jsonify(
                error="Something went wrong on the server. Try again."
            ), 500
        return "Something went wrong on the server.", 500


def _register_headers(app: Flask) -> None:
    @app.after_request
    def security_headers(resp):
        resp.headers.setdefault("X-Content-Type-Options", "nosniff")
        resp.headers.setdefault(
            "Referrer-Policy", "strict-origin-when-cross-origin"
        )
        resp.headers.setdefault("X-Frame-Options", "DENY")

        if request.path.startswith("/api/"):
            resp.headers["Cache-Control"] = "no-store"

        return resp


def _register_frontend(app: Flask) -> None:
    """Serve the built React app, falling back to index.html for /admin and other routes."""
    static_dir = Path(app.config["STATIC_DIR"])

    @app.get("/", defaults={"path": ""})
    @app.get("/<path:path>")
    def frontend(path):
        if path == "api" or path.startswith("api/"):
            abort(404)

        if not (static_dir / "index.html").is_file():
            return (
                "<p>The website isn't built yet. For development run "
                "<code>npm run dev</code> in frontend/, or run "
                "<code>npm run build</code> to create it.</p>"
            ), 404

        if path and (static_dir / path).is_file():
            resp = send_from_directory(static_dir, path)

            if path.startswith("assets/"):
                resp.headers["Cache-Control"] = (
                    "public, max-age=31536000, immutable"
                )

            return resp

        resp = send_from_directory(static_dir, "index.html")
        resp.headers["Cache-Control"] = "no-cache"
        return resp
