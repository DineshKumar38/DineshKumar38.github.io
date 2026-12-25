"""Settings loaded from environment variables and an optional backend/.env file."""
import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _load_env_file(path: Path) -> None:
    """Read KEY=VALUE lines into os.environ without overriding real env vars."""
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key:
            os.environ.setdefault(key, value)


def load_settings() -> dict:
    _load_env_file(BASE_DIR / ".env")
    secret = os.environ.get("SECRET_KEY", "").strip()
    return {
        "SECRET_KEY": secret or secrets.token_hex(32),
        "SECRET_KEY_GENERATED": not secret,
        "ADMIN_PASSWORD": os.environ.get("ADMIN_PASSWORD", ""),
        "DATABASE_PATH": os.environ.get("DATABASE_PATH", str(BASE_DIR / "data" / "portfolio.db")),
        "STATIC_DIR": os.environ.get("STATIC_DIR", str(BASE_DIR.parent / "frontend" / "dist")),
        "TOKEN_MAX_AGE": int(os.environ.get("TOKEN_MAX_AGE", str(60 * 60 * 12))),
        "TRUST_PROXY": os.environ.get("TRUST_PROXY", "") == "1",
        "MESSAGE_LIMIT": (5, 600),   # 5 messages per 10 minutes per IP
        "LOGIN_LIMIT": (10, 900),    # 10 login attempts per 15 minutes per IP
    }
