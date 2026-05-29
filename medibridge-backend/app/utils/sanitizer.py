import re
from datetime import datetime


def sanitize_string(value, max_length=255):
    if value is None:
        return ""
    cleaned = str(value).strip()
    cleaned = re.sub(r"<[^>]+>", "", cleaned)
    return cleaned[:max_length]


def sanitize_int(value, min_val=0, max_val=999999):
    iv = int(value)
    if iv < min_val:
        iv = min_val
    if iv > max_val:
        iv = max_val
    return iv


def sanitize_decimal(value, min_val=0.0):
    fv = round(float(value), 2)
    if fv < min_val:
        raise ValueError("below minimum")
    return fv


def sanitize_date(value):
    if not value:
        raise ValueError("date required")
    return datetime.strptime(str(value)[:10], "%Y-%m-%d").date()
