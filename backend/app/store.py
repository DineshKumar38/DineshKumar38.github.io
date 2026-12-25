"""Read and write portfolio content."""
import json
import time
from datetime import datetime, timezone

from .specs import COLLECTIONS, PROFILE_FIELDS


def _now() -> int:
    return int(time.time())


def _default(rule):
    kind = rule.get("type", "str")
    return False if kind == "bool" else [] if kind == "list" else ""


# Profile ---------------------------------------------------------------

def get_profile(db) -> dict:
    row = db.execute("SELECT value FROM settings WHERE key = 'profile'").fetchone()
    data = json.loads(row["value"]) if row else {}
    return {name: data.get(name, _default(rule)) for name, rule in PROFILE_FIELDS.items()}


def save_profile(db, data: dict) -> dict:
    db.execute(
        "INSERT INTO settings (key, value) VALUES ('profile', ?) "
        "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        (json.dumps(data),),
    )
    db.commit()
    return get_profile(db)


# Collections -----------------------------------------------------------

def _to_item(row, collection: str) -> dict:
    data = json.loads(row["data"])
    item = {"id": row["id"]}
    for name, rule in COLLECTIONS[collection]["fields"].items():
        item[name] = data.get(name, _default(rule))
    return item


def list_items(db, collection: str) -> list:
    rows = db.execute(
        "SELECT id, data FROM items WHERE collection = ? ORDER BY position, id",
        (collection,),
    ).fetchall()
    return [_to_item(r, collection) for r in rows]


def get_item(db, collection: str, item_id: int):
    row = db.execute(
        "SELECT id, data FROM items WHERE collection = ? AND id = ?", (collection, item_id)
    ).fetchone()
    return _to_item(row, collection) if row else None


def create_item(db, collection: str, data: dict, at_top: bool = True) -> dict:
    agg = "MIN(position) - 1" if at_top else "MAX(position) + 1"
    position = db.execute(
        f"SELECT COALESCE({agg}, 0) AS p FROM items WHERE collection = ?", (collection,)
    ).fetchone()["p"]
    now = _now()
    cur = db.execute(
        "INSERT INTO items (collection, position, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
        (collection, position, json.dumps(data), now, now),
    )
    db.commit()
    return get_item(db, collection, cur.lastrowid)


def update_item(db, collection: str, item_id: int, data: dict):
    cur = db.execute(
        "UPDATE items SET data = ?, updated_at = ? WHERE collection = ? AND id = ?",
        (json.dumps(data), _now(), collection, item_id),
    )
    db.commit()
    return get_item(db, collection, item_id) if cur.rowcount else None


def delete_item(db, collection: str, item_id: int) -> bool:
    cur = db.execute("DELETE FROM items WHERE collection = ? AND id = ?", (collection, item_id))
    db.commit()
    return cur.rowcount > 0


def reorder_items(db, collection: str, ids: list) -> bool:
    existing = {r["id"] for r in db.execute("SELECT id FROM items WHERE collection = ?", (collection,))}
    if len(ids) != len(existing) or set(ids) != existing:
        return False
    db.executemany(
        "UPDATE items SET position = ? WHERE collection = ? AND id = ?",
        [(index, collection, item_id) for index, item_id in enumerate(ids)],
    )
    db.commit()
    return True


# Messages --------------------------------------------------------------

def _to_message(row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "topic": row["topic"],
        "message": row["message"],
        "is_read": bool(row["is_read"]),
        "created_at": datetime.fromtimestamp(row["created_at"], tz=timezone.utc).isoformat(),
    }


def create_message(db, data: dict) -> None:
    db.execute(
        "INSERT INTO messages (name, email, topic, message, created_at) VALUES (?, ?, ?, ?, ?)",
        (data["name"], data["email"], data["topic"], data["message"], _now()),
    )
    db.commit()


def list_messages(db) -> list:
    rows = db.execute("SELECT * FROM messages ORDER BY created_at DESC, id DESC").fetchall()
    return [_to_message(r) for r in rows]


def set_message_read(db, message_id: int, is_read: bool):
    cur = db.execute("UPDATE messages SET is_read = ? WHERE id = ?", (1 if is_read else 0, message_id))
    db.commit()
    if not cur.rowcount:
        return None
    return _to_message(db.execute("SELECT * FROM messages WHERE id = ?", (message_id,)).fetchone())


def delete_message(db, message_id: int) -> bool:
    cur = db.execute("DELETE FROM messages WHERE id = ?", (message_id,))
    db.commit()
    return cur.rowcount > 0
