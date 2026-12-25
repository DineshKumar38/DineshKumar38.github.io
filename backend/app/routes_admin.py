"""Admin API used by the dashboard at /admin. Everything except login needs a token."""
from flask import Blueprint, abort, current_app, jsonify, request
from werkzeug.security import check_password_hash

from . import store
from .auth import client_ip, is_authorized, issue_token
from .db import get_db
from .specs import COLLECTIONS, PROFILE_FIELDS
from .validation import validate

bp = Blueprint("admin", __name__, url_prefix="/api/admin")
COLLECTION_RULE = "<any(" + ", ".join(COLLECTIONS) + "):collection>"


@bp.before_request
def require_login():
    # Allow browser CORS preflight requests.
    if request.method == "OPTIONS":
        return None

    # Login endpoint does not require an existing token.
    if request.endpoint == "admin.login":
        return None

    # All other admin endpoints require authentication.
    if not is_authorized():
        return jsonify(error="Your session has ended. Log in again."), 401

    return None


def _json_body() -> dict:
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400)
    return data


def _invalid(errors):
    return jsonify(error="Check the highlighted fields and try again.", fields=errors), 422


@bp.post("/login")
def login():
    password_hash = current_app.config.get("ADMIN_PASSWORD_HASH")
    if not password_hash:
        return jsonify(error="Admin login is off. Set ADMIN_PASSWORD (at least 8 characters) "
                             "in backend/.env and restart the server."), 503
    if not current_app.extensions["limiters"]["login"].hit(client_ip()):
        return jsonify(error="Too many login attempts. Try again in 15 minutes."), 429
    payload = request.get_json(silent=True)
    password = payload.get("password") if isinstance(payload, dict) else None
    if not isinstance(password, str) or not check_password_hash(password_hash, password):
        return jsonify(error="That password isn't right. Try again."), 401
    return jsonify(token=issue_token(), expires_in=current_app.config["TOKEN_MAX_AGE"])


@bp.get("/session")
def session():
    unread = sum(1 for m in store.list_messages(get_db()) if not m["is_read"])
    return jsonify(ok=True, unread_messages=unread)


# Profile ---------------------------------------------------------------

@bp.get("/profile")
def get_profile():
    return jsonify(store.get_profile(get_db()))


@bp.put("/profile")
def save_profile():
    clean, errors = validate(PROFILE_FIELDS, _json_body())
    if errors:
        return _invalid(errors)
    return jsonify(store.save_profile(get_db(), clean))


# Experience, projects, education -------------------------------------

@bp.get(f"/{COLLECTION_RULE}")
def list_collection(collection):
    return jsonify(store.list_items(get_db(), collection))


@bp.post(f"/{COLLECTION_RULE}")
def create_entry(collection):
    clean, errors = validate(COLLECTIONS[collection]["fields"], _json_body())
    if errors:
        return _invalid(errors)
    return jsonify(store.create_item(get_db(), collection, clean)), 201


@bp.put(f"/{COLLECTION_RULE}/<int:item_id>")
def update_entry(collection, item_id):
    clean, errors = validate(COLLECTIONS[collection]["fields"], _json_body())
    if errors:
        return _invalid(errors)
    item = store.update_item(get_db(), collection, item_id, clean)
    if item is None:
        abort(404)
    return jsonify(item)


@bp.delete(f"/{COLLECTION_RULE}/<int:item_id>")
def delete_entry(collection, item_id):
    if not store.delete_item(get_db(), collection, item_id):
        abort(404)
    return jsonify(ok=True)


@bp.put(f"/{COLLECTION_RULE}/order")
def reorder(collection):
    ids = _json_body().get("ids")
    if not isinstance(ids, list) or not all(isinstance(i, int) for i in ids):
        return jsonify(error="Send the new order as a list of ids."), 400
    if not store.reorder_items(get_db(), collection, ids):
        return jsonify(error="The list changed while you were editing. Reload and try again."), 409
    return jsonify(store.list_items(get_db(), collection))


# Messages ----------------------------------------------------------------

@bp.get("/messages")
def list_messages():
    return jsonify(store.list_messages(get_db()))


@bp.patch("/messages/<int:message_id>")
def update_message(message_id):
    is_read = _json_body().get("is_read")
    if not isinstance(is_read, bool):
        return jsonify(error="Send is_read as true or false."), 400
    message = store.set_message_read(get_db(), message_id, is_read)
    if message is None:
        abort(404)
    return jsonify(message)


@bp.delete("/messages/<int:message_id>")
def delete_message(message_id):
    if not store.delete_message(get_db(), message_id):
        abort(404)
    return jsonify(ok=True)
