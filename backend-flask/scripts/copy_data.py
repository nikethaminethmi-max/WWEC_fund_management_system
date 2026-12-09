"""Copy all data between the two storage modes (e.g. your old Google Sheet -> SQLite, or SQLite -> Google Sheet).

    python scripts/copy_data.py --from sheets --to sqlite
    python scripts/copy_data.py --from sqlite --to sheets

Reads the same environment variables / .env file as the app (WWEC_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_FILE or
GOOGLE_SERVICE_ACCOUNT_JSON, WWEC_DB_PATH). The target must be empty. Password hashes are copied as they are,
so every customer and admin keeps their current password.
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass

from wwec.config import Config  # noqa: E402
from wwec.storage.copy import copy_all  # noqa: E402
from wwec.storage.sheets_store import SheetsStore  # noqa: E402
from wwec.storage.sqlite_store import SqliteStore  # noqa: E402


def open_store(kind: str, cfg: Config):
    if kind == "sqlite":
        return SqliteStore(cfg.db_path)
    return SheetsStore.from_credentials(cfg.sheet_id, cfg.credentials_file, cfg.credentials_json, cfg.sheets_cache_ttl)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--from", dest="src", choices=["sqlite", "sheets"], required=True)
    parser.add_argument("--to", dest="dst", choices=["sqlite", "sheets"], required=True)
    args = parser.parse_args()
    if args.src == args.dst:
        parser.error("--from and --to must be different")
    cfg = Config.from_env()
    counts = copy_all(open_store(args.src, cfg), open_store(args.dst, cfg))
    for name, n in counts.items():
        print(f"{name:14s} {n} rows copied")
    print("Done.")


if __name__ == "__main__":
    main()
