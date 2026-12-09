from __future__ import annotations

from .schema import TABLES


def copy_all(source, target) -> dict:
    """Copy every table from one store to another. Refuses to touch a target that already has data."""
    with target.tx(write=False) as db:
        existing = {name: db.count(name) for name in TABLES}
    if any(existing.values()):
        raise RuntimeError("The target already contains data (" +
                           ", ".join(f"{k}: {v}" for k, v in existing.items() if v) + "). Aborting to protect it.")
    copied = {}
    with source.tx(write=False) as src, target.tx() as dst:
        for name in TABLES:
            rows = src.all(name)
            for row in rows:
                dst.save(name, row)
            copied[name] = len(rows)
    return copied
