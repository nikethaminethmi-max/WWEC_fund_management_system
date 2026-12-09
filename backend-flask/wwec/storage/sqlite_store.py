"""SQLite storage: one file, zero setup, no expiry. Safe across several gunicorn workers."""
from __future__ import annotations

import os
import sqlite3
import threading
from contextlib import contextmanager

from .schema import TABLES, Table

_SQL_TYPE = {"str": "TEXT NOT NULL DEFAULT ''", "int": "INTEGER NOT NULL DEFAULT 0", "bool": "INTEGER NOT NULL DEFAULT 0"}


class SqliteStore:
    kind = "sqlite"

    def __init__(self, path: str):
        self.path = path
        self._lock = threading.RLock()
        folder = os.path.dirname(path)
        if folder:
            os.makedirs(folder, exist_ok=True)
        conn = self._connect()
        try:
            try:
                conn.execute("PRAGMA journal_mode=WAL")
            except sqlite3.DatabaseError:
                pass
            for table in TABLES.values():
                cols = []
                for f in table.fields:
                    col = f"{f.name} {_SQL_TYPE[f.kind]}"
                    if f.name == table.key:
                        col = f"{f.name} INTEGER PRIMARY KEY" if f.kind == "int" else f"{f.name} TEXT PRIMARY KEY"
                    cols.append(col)
                conn.execute(f"CREATE TABLE IF NOT EXISTS {table.name} ({', '.join(cols)})")
                # Upgrade databases created by an older version: add any column that is missing
                # (e.g. parts.photos_json), otherwise every query on that table fails with a 500.
                existing = {row[1] for row in conn.execute(f"PRAGMA table_info({table.name})")}
                for f in table.fields:
                    if f.name not in existing:
                        conn.execute(f"ALTER TABLE {table.name} ADD COLUMN {f.name} {_SQL_TYPE[f.kind]}")
        finally:
            conn.close()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.path, timeout=30, isolation_level=None)
        conn.row_factory = sqlite3.Row
        return conn

    @contextmanager
    def tx(self, write: bool = True):
        with self._lock:
            conn = self._connect()
            try:
                conn.execute("BEGIN IMMEDIATE" if write else "BEGIN")
                yield _SqliteTx(conn)
                conn.execute("COMMIT")
            except BaseException:
                try:
                    conn.execute("ROLLBACK")
                except sqlite3.Error:
                    pass
                raise
            finally:
                conn.close()


class _SqliteTx:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    @staticmethod
    def _row(table: Table, row: sqlite3.Row) -> dict:
        return table.coerce({f.name: row[f.name] for f in table.fields})

    def all(self, name: str) -> list[dict]:
        table = TABLES[name]
        cols = ", ".join(f.name for f in table.fields)
        return [self._row(table, r) for r in self.conn.execute(f"SELECT {cols} FROM {table.name} ORDER BY rowid")]

    def get(self, name: str, key) -> dict | None:
        table = TABLES[name]
        cols = ", ".join(f.name for f in table.fields)
        if table.key_kind == "int":
            try:
                key = int(key)
            except (TypeError, ValueError):
                return None
        row = self.conn.execute(f"SELECT {cols} FROM {table.name} WHERE {table.key} = ?", (key,)).fetchone()
        return self._row(table, row) if row else None

    def count(self, name: str) -> int:
        return self.conn.execute(f"SELECT COUNT(*) FROM {TABLES[name].name}").fetchone()[0]

    def save(self, name: str, rec: dict) -> dict:
        table = TABLES[name]
        rec = table.coerce(rec)
        if table.key_kind == "int" and not rec[table.key]:
            rec[table.key] = self.conn.execute(
                f"SELECT COALESCE(MAX({table.key}), 0) + 1 FROM {table.name}").fetchone()[0]
        names = [f.name for f in table.fields]
        updates = ", ".join(f"{n}=excluded.{n}" for n in names if n != table.key)
        sql = (f"INSERT INTO {table.name} ({', '.join(names)}) VALUES ({', '.join('?' * len(names))}) "
               f"ON CONFLICT({table.key}) DO UPDATE SET {updates}")
        self.conn.execute(sql, [int(rec[n]) if isinstance(rec[n], bool) else rec[n] for n in names])
        return rec

    def delete(self, name: str, key) -> None:
        table = TABLES[name]
        self.conn.execute(f"DELETE FROM {table.name} WHERE {table.key} = ?", (key,))