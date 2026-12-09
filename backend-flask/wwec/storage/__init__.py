from __future__ import annotations

import logging

from .schema import TABLES

log = logging.getLogger("wwec")


def build_store(config):
    if config.storage == "sheets":
        from .sheets_store import SheetsStore

        store = SheetsStore.from_credentials(
            config.sheet_id, config.credentials_file, config.credentials_json, config.sheets_cache_ttl)
        log.info("Storage: Google Sheets (%s)", config.sheet_id)
        return store
    from .sqlite_store import SqliteStore

    log.info("Storage: SQLite (%s)", config.db_path)
    return SqliteStore(config.db_path)


__all__ = ["build_store", "TABLES"]
