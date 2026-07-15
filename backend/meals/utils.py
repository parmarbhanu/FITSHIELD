import re


def normalize_name(name: str) -> str:
    """Lowercase, trim, and collapse internal whitespace for duplicate comparison."""
    return re.sub(r"\s+", " ", name.strip().lower())
