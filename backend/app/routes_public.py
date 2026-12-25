"""Public API used by the website."""
from flask import Blueprint, current_app, jsonify, request

from . import store
from .auth import client_ip
from .db import get_db
from .specs import COLLECTIONS, MESSAGE_FIELDS
from .validation import validate

bp = Blueprint("public", __name__, url_prefix="/api")


@bp.get("/health")
def health():
    return jsonify(status="ok")


@bp.get("/content")
def content():
    db = get_db()
    data = {"profile": store.get_profile(db)}
    for collection in COLLECTIONS:
        data[collection] = store.list_items(db, collection)
    return jsonify(data)


@bp.post("/messages")
def create_message():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify(error="Send the message as JSON."), 400

    # Hidden "website" field: real visitors never fill it, bots usually do.
    if str(payload.get("website") or "").strip():
        return jsonify(ok=True), 201

    clean, errors = validate(MESSAGE_FIELDS, payload)
    if errors:
        return jsonify(error="Check the highlighted fields and try again.", fields=errors), 422

    if not current_app.extensions["limiters"]["message"].hit(client_ip()):
        return jsonify(error="Too many messages from this connection. Try again in a few minutes."), 429

    store.create_message(get_db(), clean)
    return jsonify(ok=True), 201
