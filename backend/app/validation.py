"""Validate and clean incoming JSON against the field specs."""
import re

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
URL_RE = re.compile(r"^https?://[^\s<>\"']+$", re.IGNORECASE)
HANDLE_RE = re.compile(r"^[a-z0-9_-]+$")

FORMAT_ERRORS = {
    "email": "Enter an email address like name@example.com.",
    "url": "Enter a full link that starts with https://",
    "handle": "Use lowercase letters, numbers, - or _ only.",
}
FORMAT_CHECKS = {"email": EMAIL_RE, "url": URL_RE, "handle": HANDLE_RE}


def _validate_list(name, rule, raw, clean, errors):
    if raw in (None, ""):
        clean[name] = []
        return
    if not isinstance(raw, list):
        errors[name] = f"Send {rule['label'].lower()} as a list."
        return
    values = []
    for entry in raw:
        if not isinstance(entry, str):
            errors[name] = f"Each {rule['item']} must be text."
            return
        entry = entry.strip()
        if not entry:
            continue
        if len(entry) > rule["max"]:
            errors[name] = f"Keep each {rule['item']} under {rule['max']} characters."
            return
        values.append(entry)
    if len(values) > rule["max_items"]:
        errors[name] = f"Add at most {rule['max_items']} {rule['item']}s."
        return
    clean[name] = values


def validate(fields: dict, payload: dict):
    """Return (clean_data, errors). errors maps field name -> message."""
    clean, errors = {}, {}
    for name, rule in fields.items():
        kind = rule.get("type", "str")
        raw = payload.get(name)

        if kind == "bool":
            clean[name] = bool(raw)
            continue
        if kind == "list":
            _validate_list(name, rule, raw, clean, errors)
            continue

        if raw is not None and not isinstance(raw, str):
            errors[name] = f"{rule['label']} must be text."
            continue
        value = (raw or "").strip()

        if not value:
            if rule.get("required"):
                errors[name] = rule["required"]
            else:
                clean[name] = ""
            continue
        if "min" in rule and len(value) < rule["min"]:
            errors[name] = rule["required"]
            continue
        if "max" in rule and len(value) > rule["max"]:
            errors[name] = f"Keep {rule['label'].lower()} under {rule['max']} characters."
            continue
        if "choices" in rule and value not in rule["choices"]:
            errors[name] = rule["required"]
            continue
        fmt = rule.get("format")
        if fmt and not FORMAT_CHECKS[fmt].match(value):
            errors[name] = FORMAT_ERRORS[fmt]
            continue
        clean[name] = value
    return clean, errors
