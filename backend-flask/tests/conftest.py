import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fake_sheets import FakeSpreadsheet  # noqa: E402
from wwec.app import create_app  # noqa: E402
from wwec.config import Config  # noqa: E402
from wwec.storage.sheets_store import SheetsStore  # noqa: E402
from wwec.storage.sqlite_store import SqliteStore  # noqa: E402


class CapturingMailer:
    def __init__(self):
        self.sent = []

    def is_configured(self):
        return True

    def send_password_reset_code(self, to, name, code):
        self.sent.append((to, name, code))
        return True


@pytest.fixture(params=["sqlite", "sheets"])
def ctx(request, tmp_path):
    cfg = Config(admin_username="admin", admin_password="", jwt_secret="x" * 40,
                 allowed_origins=["http://localhost:3000", "https://*.vercel.app"])
    if request.param == "sqlite":
        store = SqliteStore(str(tmp_path / "t.db"))
    else:
        store = SheetsStore(FakeSpreadsheet(), cache_ttl=20)
    app = create_app(cfg, store)
    mailer = CapturingMailer()
    app.config["WWEC_SERVICE"].mailer = mailer
    return app, app.test_client(), mailer, store, cfg
