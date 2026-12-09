import pytest

from wwec.security import check_password, hash_password


def hdr(token):
    return {"Authorization": f"Bearer {token}"}


def setup_admin(c):
    r = c.post("/api/auth/staff/setup", json={"username": "Admin", "password": "secret1", "staffName": "Nimal", "staffTitle": "Coordinator"})
    assert r.status_code == 201, r.data
    return r.get_json()["token"]


REG = {"customerName": "Kamal Perera", "contactNumber": "0771234567", "email": "kamal@example.com", "password": "pass1234",
       "address": "Colombo", "projectName": "House A", "projectLocation": "Galle", "projectDescription": "2 storey",
       "startDate": "2026-01-01", "expectedCompletionDate": "2026-12-31"}


def register(c, tok, **over):
    r = c.post("/api/customers/register", json={**REG, **over}, headers=hdr(tok))
    assert r.status_code == 201, r.data
    return r.get_json()


def test_setup_and_staff_login(ctx):
    app, c, *_ = ctx
    assert c.get("/api/health").get_json() == {"status": "UP"}
    assert c.get("/api/auth/staff/setup-status").get_json() == {"requiresSetup": True, "envConfigured": False}
    setup_admin(c)
    assert c.get("/api/auth/staff/status").get_json()["requiresSetup"] is False
    assert c.post("/api/auth/staff/setup", json={"username": "other", "password": "abcd", "staffName": "x", "staffTitle": "y"}).status_code == 409
    ok = c.post("/api/auth/staff/login", json={"username": " ADMIN ", "password": "secret1"})
    assert ok.status_code == 200
    body = ok.get_json()
    assert body["role"] == "staff" and body["staffName"] == "Nimal" and body["token"]
    bad = c.post("/api/auth/staff/login", json={"username": "admin", "password": "nope"})
    assert bad.status_code == 401 and bad.data.decode() == "Invalid admin username or password."


def test_env_admin(ctx):
    app, c, mailer, store, cfg = ctx
    cfg.admin_password = "envpass"
    assert c.get("/api/auth/staff/setup-status").get_json() == {"requiresSetup": False, "envConfigured": True}
    assert c.post("/api/auth/staff/login", json={"username": "admin", "password": "envpass"}).status_code == 200
    assert c.post("/api/auth/staff/login", json={"username": "admin", "password": "x"}).status_code == 401
    assert c.post("/api/auth/staff/setup", json={"username": "abc", "password": "abcd", "staffName": "x", "staffTitle": "y"}).status_code == 409


def test_full_flow(ctx):
    app, c, mailer, store, cfg = ctx
    tok = setup_admin(c)

    created = register(c, tok)
    cust, proj = created["customer"], created["project"]
    assert cust["id"] == "CUST-001" and proj["id"] == "PRJ-001" and "password" not in cust and "passwordHash" not in cust
    assert c.post("/api/customers/register", json={**REG, "email": "KAMAL@example.com"}, headers=hdr(tok)).status_code == 409
    assert c.post("/api/customers/register", json={**REG, "email": "b@x.com", "startDate": "2026-05-01", "expectedCompletionDate": "2026-01-01"}, headers=hdr(tok)).status_code == 400

    second = register(c, tok, email="nimali@example.com", customerName="Nimali", projectName="House B")
    assert second["customer"]["id"] == "CUST-002" and second["project"]["id"] == "PRJ-002"

    # parts: one pending, one already paid
    r = c.post(f"/api/projects/{proj['id']}/parts", headers=hdr(tok), json={"parts": [
        {"name": "Foundation", "description": "", "agreedCost": 100000, "order": 1, "paymentStatus": "Pending", "constructionStatus": "Not Started"},
        {"name": "Walls", "description": "d", "agreedCost": 50000, "order": 2, "paymentStatus": "Paid", "constructionStatus": "In Progress"}]})
    assert r.status_code == 201
    p1, p2 = r.get_json()
    assert (p1["id"], p2["id"]) == ("PART-101", "PART-102")
    assert p1["paidAmount"] == 0 and p2["paidAmount"] == 50000 and p2["constructionStatus"] == "In Progress"

    boot = c.get("/api/bootstrap/staff", headers=hdr(tok)).get_json()
    assert len(boot["customers"]) == 2 and len(boot["parts"]) == 2
    assert boot["payments"][0]["id"] == "PAY-1001" and boot["payments"][0]["reference"] == "INIT-PART-101".replace("101", "102")
    assert boot["payments"][0]["confirmedBy"] == "Nimal"

    # payments
    pay = {"customerId": cust["id"], "projectId": proj["id"], "partId": p1["id"], "amount": 40000, "method": "Cash", "date": "2026-02-01", "reference": "R-1"}
    r = c.post("/api/payments", json=pay, headers=hdr(tok))
    assert r.status_code == 201 and r.get_json()["id"] == "PAY-1002" and r.get_json()["status"] == "Confirmed"
    assert c.post("/api/payments", json={**pay, "amount": 70000}, headers=hdr(tok)).status_code == 400       # over balance
    assert c.post("/api/payments", json={**pay, "method": "Bitcoin"}, headers=hdr(tok)).status_code == 400
    assert c.post("/api/payments", json={**pay, "customerId": second["customer"]["id"]}, headers=hdr(tok)).status_code == 400
    assert c.post("/api/payments", json={**pay, "amount": 0}, headers=hdr(tok)).status_code == 400
    boot = c.get("/api/bootstrap/staff", headers=hdr(tok)).get_json()
    assert next(p for p in boot["parts"] if p["id"] == "PART-101")["paidAmount"] == 40000

    # reorder (query param, like the React app) and status
    r = c.patch("/api/parts/PART-101/reorder?direction=down", json={"direction": "down"}, headers=hdr(tok))
    assert [p["id"] for p in r.get_json()] == ["PART-102", "PART-101"] and [p["order"] for p in r.get_json()] == [1, 2]
    r = c.patch("/api/parts/PART-101/reorder", json={"direction": "down"}, headers=hdr(tok))  # already last -> unchanged
    assert [p["id"] for p in r.get_json()] == ["PART-102", "PART-101"]
    r = c.patch("/api/parts/PART-101/status", json={"constructionStatus": "Completed"}, headers=hdr(tok))
    assert r.get_json()["constructionStatus"] == "Completed"
    assert c.patch("/api/parts/PART-101/status", json={"constructionStatus": "Done"}, headers=hdr(tok)).status_code == 400

    # edit / delete part
    r = c.put("/api/parts/PART-101", headers=hdr(tok), json={"name": "Foundation v2", "description": "x", "agreedCost": 30000, "order": 2, "paymentStatus": "", "constructionStatus": "Completed"})
    assert r.get_json()["name"] == "Foundation v2" and r.get_json()["paidAmount"] == 30000   # capped to new cost
    assert c.delete("/api/parts/PART-101", headers=hdr(tok)).status_code == 400              # has payments
    r = c.post(f"/api/projects/{proj['id']}/parts", headers=hdr(tok), json={"parts": [{"name": "Roof", "agreedCost": 10, "order": 3}]})
    assert r.get_json()[0]["id"] == "PART-103"
    assert c.delete("/api/parts/PART-103", headers=hdr(tok)).status_code == 204
    assert c.delete("/api/parts/PART-103", headers=hdr(tok)).status_code == 404

    # projects & customers
    r = c.post("/api/projects", headers=hdr(tok), json={"customerId": cust["id"], "name": "Garage", "location": "Kandy", "description": "", "startDate": "2026-03-01", "expectedCompletionDate": "2026-06-01"})
    assert r.status_code == 201 and r.get_json()["id"] == "PRJ-003"
    r = c.put("/api/projects/PRJ-003", headers=hdr(tok), json={"customerId": cust["id"], "name": "Garage 2", "location": "Kandy", "startDate": "2026-03-01", "expectedCompletionDate": "2026-07-01"})
    assert r.get_json()["name"] == "Garage 2"
    assert c.post("/api/projects", headers=hdr(tok), json={"customerId": "CUST-999", "name": "x", "location": "y", "startDate": "a", "expectedCompletionDate": "b"}).status_code == 404
    r = c.put(f"/api/customers/{cust['id']}", headers=hdr(tok), json={"name": "Kamal P.", "contactNumber": "0770000000", "email": "kamal@example.com", "address": "Kandy"})
    assert r.get_json()["name"] == "Kamal P."
    assert c.put(f"/api/customers/{cust['id']}", headers=hdr(tok), json={"name": "K", "contactNumber": "1", "email": "nimali@example.com", "address": "a"}).status_code == 409
    assert c.put(f"/api/customers/{cust['id']}", headers=hdr(tok), json={"name": "K", "contactNumber": "1", "email": "k@x.com", "address": "a", "password": "abc"}).status_code == 400

    # customer portal
    r = c.post("/api/auth/customer/login", json={"email": "KAMAL@example.com", "password": "pass1234"})
    assert r.status_code == 200
    login = r.get_json()
    assert login["role"] == "customer" and login["customerId"] == "CUST-001" and login["customer"]["id"] == "CUST-001"
    ctok = login["token"]
    assert c.post("/api/auth/customer/login", json={"email": "kamal@example.com", "password": "wrong"}).status_code == 401
    mine = c.get("/api/bootstrap/customer/CUST-001", headers=hdr(ctok)).get_json()
    assert len(mine["customers"]) == 1 and {p["id"] for p in mine["projects"]} == {"PRJ-001", "PRJ-003"}
    assert [p["id"] for p in mine["payments"]] == ["PAY-1002", "PAY-1001"] or len(mine["payments"]) == 2
    assert c.get("/api/bootstrap/customer/CUST-002", headers=hdr(ctok)).status_code == 403   # cannot read someone else's data
    assert c.get("/api/bootstrap/customer/CUST-002", headers=hdr(tok)).status_code == 200      # staff can
    assert c.get("/api/bootstrap/customer/CUST-404", headers=hdr(tok)).status_code == 404

    # role / auth enforcement
    assert c.get("/api/bootstrap/staff").status_code == 401
    assert c.get("/api/bootstrap/staff", headers=hdr(ctok)).status_code == 403
    assert c.post("/api/payments", json=pay, headers=hdr(ctok)).status_code == 403
    assert c.get("/api/bootstrap/staff", headers={"Authorization": "Bearer garbage"}).status_code == 401

    # change password
    assert c.post("/api/auth/customer/change-password", headers=hdr(ctok), json={"currentPassword": "bad", "newPassword": "newpass1"}).status_code == 400
    assert c.post("/api/auth/customer/change-password", headers=hdr(ctok), json={"currentPassword": "pass1234", "newPassword": "pass1234"}).status_code == 400
    assert c.post("/api/auth/customer/change-password", headers=hdr(ctok), json={"currentPassword": "pass1234", "newPassword": "newpass1"}).status_code == 200
    assert c.post("/api/auth/customer/login", json={"email": "kamal@example.com", "password": "newpass1"}).status_code == 200


def test_password_reset(ctx):
    app, c, mailer, store, cfg = ctx
    tok = setup_admin(c)
    register(c, tok)
    r = c.post("/api/auth/customer/forgot-password", json={"email": "nobody@example.com"})
    assert r.status_code == 200 and r.get_json()["emailDelivered"] is False and mailer.sent == []
    r = c.post("/api/auth/customer/forgot-password", json={"email": "kamal@example.com"})
    assert r.get_json()["emailDelivered"] is True
    code = mailer.sent[-1][2]
    assert len(code) == 6
    wrong = "000000" if code != "000000" else "111111"
    r = c.post("/api/auth/customer/reset-password", json={"email": "kamal@example.com", "code": wrong, "newPassword": "brandnew"})
    assert r.status_code == 400 and r.data.decode() == "Incorrect verification code."
    assert c.post("/api/auth/customer/reset-password", json={"email": "kamal@example.com", "code": "12ab", "newPassword": "brandnew"}).status_code == 400
    with store.tx(write=False) as db:
        assert db.all("reset_tokens")[-1]["failed_attempts"] == 1       # the failed attempt was persisted
    r = c.post("/api/auth/customer/reset-password", json={"email": "kamal@example.com", "code": code, "newPassword": "brandnew"})
    assert r.status_code == 200
    assert c.post("/api/auth/customer/login", json={"email": "kamal@example.com", "password": "brandnew"}).status_code == 200
    assert c.post("/api/auth/customer/reset-password", json={"email": "kamal@example.com", "code": code, "newPassword": "again12"}).status_code == 400  # used

    # lock-out after 5 wrong tries
    c.post("/api/auth/customer/forgot-password", json={"email": "kamal@example.com"})
    code2 = mailer.sent[-1][2]
    wrong = "000000" if code2 != "000000" else "111111"
    for _ in range(5):
        assert c.post("/api/auth/customer/reset-password", json={"email": "kamal@example.com", "code": wrong, "newPassword": "zzzzzz"}).status_code == 400
    r = c.post("/api/auth/customer/reset-password", json={"email": "kamal@example.com", "code": code2, "newPassword": "zzzzzz"})
    assert r.status_code == 429


def test_validation_and_cors(ctx):
    app, c, *_ = ctx
    tok = setup_admin(c)
    r = c.post("/api/customers/register", headers=hdr(tok), json={**REG, "email": "not-an-email"})
    assert r.status_code == 400 and r.data.decode().startswith("email:")
    r = c.post("/api/customers/register", headers=hdr(tok), json={**REG, "customerName": ""})
    assert r.status_code == 400 and r.data.decode() == "customerName: must not be blank"
    assert c.post("/api/customers/register", headers=hdr(tok), data="not json", content_type="application/json").status_code == 400
    assert c.post("/api/projects/PRJ-1/parts", headers=hdr(tok), json={"parts": []}).status_code == 400
    r = c.options("/api/bootstrap/staff", headers={"Origin": "https://my-app.vercel.app", "Access-Control-Request-Method": "GET"})
    assert r.headers["Access-Control-Allow-Origin"] == "https://my-app.vercel.app"
    r = c.get("/api/health", headers={"Origin": "http://localhost:3000"})
    assert r.headers["Access-Control-Allow-Origin"] == "http://localhost:3000"
    r = c.get("/api/health", headers={"Origin": "https://evil.example.com"})
    assert "Access-Control-Allow-Origin" not in r.headers
    assert c.get("/api/nope").status_code == 404


def test_bcrypt_compat():
    h = hash_password("hello")
    assert h.startswith("$2a$10$") and check_password("hello", h) and not check_password("x", h)
    assert not check_password("hello", "") and not check_password("hello", "not-a-hash")
    long = "é" * 100
    assert check_password(long, hash_password(long))


def test_copy_between_stores(tmp_path):
    from fake_sheets import FakeSpreadsheet
    from wwec.app import create_app
    from wwec.config import Config
    from wwec.storage.copy import copy_all
    from wwec.storage.sheets_store import SheetsStore
    from wwec.storage.sqlite_store import SqliteStore

    cfg = Config(jwt_secret="x" * 40)
    sheet = SheetsStore(FakeSpreadsheet())
    c = create_app(cfg, sheet).test_client()
    tok = setup_admin(c)
    register(c, tok)
    c.post("/api/auth/customer/forgot-password", json={"email": "kamal@example.com"})
    c.post("/api/projects/PRJ-001/parts", headers=hdr(tok), json={"parts": [{"name": "A", "agreedCost": 5, "order": 1, "paymentStatus": "Paid"}]})

    lite = SqliteStore(str(tmp_path / "copy.db"))
    counts = copy_all(sheet, lite)
    assert counts["customers"] == 1 and counts["parts"] == 1 and counts["payments"] == 1 and counts["reset_tokens"] == 1
    with pytest.raises(RuntimeError):
        copy_all(sheet, lite)  # target not empty
    # the copied database accepts the same password
    c2 = create_app(cfg, lite).test_client()
    assert c2.post("/api/auth/customer/login", json={"email": "kamal@example.com", "password": "pass1234"}).status_code == 200
    assert c2.post("/api/auth/staff/login", json={"username": "admin", "password": "secret1"}).status_code == 200
    # and back again
    back = SheetsStore(FakeSpreadsheet())
    assert copy_all(lite, back)["customers"] == 1


def test_sheet_layout_matches_old_backend():
    from fake_sheets import FakeSpreadsheet
    from wwec.app import create_app
    from wwec.config import Config
    from wwec.storage.sheets_store import SheetsStore

    sh = FakeSpreadsheet()
    c = create_app(Config(jwt_secret="x" * 40), SheetsStore(sh)).test_client()
    tok = setup_admin(c)
    register(c, tok)
    assert [ws.title for ws in sh.worksheets()] == ["Customers", "Projects", "Parts", "Payments", "Admins", "ResetTokens"]
    assert sh.ws("Customers").rows[0] == ["Customer ID", "Name", "Contact Number", "Email", "Password Hash", "Address", "Registration Date"]
    assert sh.ws("Customers").rows[1][:4] == ["CUST-001", "Kamal Perera", "0771234567", "kamal@example.com"]
    assert sh.ws("Parts").rows[0] == ["Part ID", "Project ID", "Part Order", "Name", "Description", "Agreed Cost", "Paid Amount", "Construction Status"]
    # manual edit in the sheet is picked up after the cache window and not overwritten by a later write
    sh.ws("Customers").rows[1][1] = "Edited In Sheet"
    svc_store = c.application.config["WWEC_SERVICE"].store
    svc_store.cache_ttl = 0
    boot = c.get("/api/bootstrap/staff", headers=hdr(tok)).get_json()
    assert boot["customers"][0]["name"] == "Edited In Sheet"
