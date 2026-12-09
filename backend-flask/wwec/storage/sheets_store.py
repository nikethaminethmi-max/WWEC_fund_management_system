"""Google Sheets storage (optional). One tab per table, row 1 = headers, same layout as the old Spring Boot backend.

Reads are cached for WWEC_SHEETS_CACHE_TTL_SECONDS. Every write re-reads the tab first, so manual edits made in the
sheet are never overwritten by stale row numbers. Run a single backend process in this mode.
"""
from __future__ import annotations

import json
import re
import threading
import time
from contextlib import contextmanager

from .schema import TABLES, Table, coerce_value


class SheetsStore:
    kind = "sheets"

    def __init__(self, spreadsheet, cache_ttl: int = 20):
        self.sh = spreadsheet
        self.cache_ttl = cache_ttl
        self._lock = threading.RLock()
        self._worksheets: dict[str, object] = {}
        self._cache: dict[str, _TabCache] = {name: _TabCache() for name in TABLES}
        self._ensure_tabs()

    @classmethod
    def from_credentials(cls, sheet_id: str, credentials_file: str = "", credentials_json: str = "", cache_ttl: int = 20):
        import gspread

        if credentials_json:
            client = gspread.service_account_from_dict(json.loads(credentials_json))
        elif credentials_file:
            client = gspread.service_account(filename=credentials_file)
        else:
            raise RuntimeError(
                "Google Sheets storage needs GOOGLE_SERVICE_ACCOUNT_FILE or GOOGLE_SERVICE_ACCOUNT_JSON.")
        if not sheet_id:
            raise RuntimeError("Google Sheets storage needs WWEC_SHEET_ID.")
        return cls(client.open_by_key(sheet_id), cache_ttl)

    # ---- setup ----
    def _ensure_tabs(self):
        existing = {ws.title: ws for ws in self.sh.worksheets()}
        for table in TABLES.values():
            ws = existing.get(table.tab)
            if ws is None:
                ws = self.sh.add_worksheet(title=table.tab, rows=1000, cols=max(len(table.fields), 10))
                ws.update(values=[table.headers], range_name=f"A1:{_col(len(table.fields))}1", value_input_option="RAW")
            else:
                first = ws.get_all_values()[:1]
                if not first or not any(c.strip() for c in first[0]):
                    ws.update(values=[table.headers], range_name=f"A1:{_col(len(table.fields))}1",
                              value_input_option="RAW")
            self._worksheets[table.name] = ws

    # ---- transaction ----
    @contextmanager
    def tx(self, write: bool = True):
        with self._lock:
            yield _SheetsTx(self)

    # ---- internals used by _SheetsTx ----
    def _reload(self, table: Table) -> "_TabCache":
        rows = self._worksheets[table.name].get_all_values()
        cache = self._cache[table.name]
        cache.records.clear()
        cache.row_of.clear()
        for idx, raw in enumerate(rows[1:], start=2):  # data starts on sheet row 2
            row = list(raw) + [""] * (len(table.fields) - len(raw))
            if all(not str(c).strip() for c in row):
                continue
            rec = table.coerce({f.name: row[i] for i, f in enumerate(table.fields)})
            key = str(rec[table.key])
            if not key or key == "0":
                continue
            cache.records[key] = rec
            cache.row_of[key] = idx
        cache.loaded_at = time.time()
        return cache

    def _fresh(self, table: Table) -> "_TabCache":
        cache = self._cache[table.name]
        if time.time() - cache.loaded_at > self.cache_ttl:
            self._reload(table)
        return cache


class _TabCache:
    def __init__(self):
        self.records: dict[str, dict] = {}
        self.row_of: dict[str, int] = {}
        self.loaded_at = 0.0


def _col(n: int) -> str:
    return chr(64 + n)


def _cell(value, kind: str):
    if kind == "bool":
        return bool(value)
    if kind == "int":
        return int(value or 0)
    return "" if value is None else str(value)


class _SheetsTx:
    def __init__(self, store: SheetsStore):
        self.store = store
        self._reloaded: set[str] = set()

    def all(self, name: str) -> list[dict]:
        cache = self.store._fresh(TABLES[name])
        return [dict(r) for r in cache.records.values()]

    def get(self, name: str, key) -> dict | None:
        cache = self.store._fresh(TABLES[name])
        rec = cache.records.get(str(key))
        return dict(rec) if rec else None

    def count(self, name: str) -> int:
        return len(self.store._fresh(TABLES[name]).records)

    def _for_write(self, table: Table) -> _TabCache:
        # Always write against the sheet's current state: reload once per request before the first write.
        if table.name not in self._reloaded:
            self.store._reload(table)
            self._reloaded.add(table.name)
        return self.store._cache[table.name]

    def save(self, name: str, rec: dict) -> dict:
        table = TABLES[name]
        cache = self._for_write(table)
        rec = table.coerce(rec)
        if table.key_kind == "int" and not rec[table.key]:
            rec[table.key] = max((int(k) for k in cache.records if str(k).isdigit()), default=0) + 1
        key = str(rec[table.key])
        values = [_cell(rec[f.name], f.kind) for f in table.fields]
        ws = self.store._worksheets[name]
        row = cache.row_of.get(key)
        if row is not None:
            ws.update(values=[values], range_name=f"A{row}:{_col(len(table.fields))}{row}", value_input_option="RAW")
        else:
            res = ws.append_rows([values], value_input_option="RAW", table_range="A1")
            row = _row_from_append(res)
            if row is None:
                self.store._reload(table)
                row = self.store._cache[name].row_of.get(key)
            cache.row_of[key] = row
        cache.records[key] = rec
        cache.loaded_at = time.time()
        return dict(rec)

    def delete(self, name: str, key) -> None:
        table = TABLES[name]
        cache = self._for_write(table)
        row = cache.row_of.get(str(key))
        if row is None:
            return
        self.store._worksheets[name].delete_rows(row)
        self.store._reload(table)  # row numbers below the deleted row shifted up


def _row_from_append(response) -> int | None:
    try:
        updated = response["updates"]["updatedRange"]
        match = re.search(r"![A-Z]+(\d+)", updated) or re.search(r"^[A-Z]+(\d+)", updated)
        return int(match.group(1)) if match else None
    except (KeyError, TypeError):
        return None
