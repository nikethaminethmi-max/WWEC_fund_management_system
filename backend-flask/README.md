# WWEC Fund Management – Flask backend

A Python/Flask replacement for the old `backend-springboot`. **The React frontend is untouched**: same URLs
(`/api/...`), same JSON, same login tokens. You only change where the frontend points.

## 1. Run it on your computer

```bash
cd backend-flask
python -m venv venv
venv\Scripts\activate            # Windows      (Mac/Linux:  source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env           # Mac/Linux:   cp .env.example .env
# open .env and set WWEC_ADMIN_PASSWORD and WWEC_JWT_SECRET
python app.py                    # API on http://localhost:8080
```

In another terminal, from the project root, `npm install` then `npm run dev` (frontend on http://localhost:3000).
The frontend already defaults to `http://localhost:8080`, so it works with no changes.

Check it: open http://localhost:8080/api/health → `{"status":"UP"}`.

## 2. Pick where the data lives

| Mode | Set | Good for |
|---|---|---|
| **SQLite** (default) | nothing (`WWEC_DB_PATH` optional) | Your own PC, or a host with a disk that is kept (PythonAnywhere, a VPS) |
| **Google Sheets** | `WWEC_STORAGE=sheets`, `WWEC_SHEET_ID`, service-account key | Hosts that wipe the disk on restart (Render free), or if you want to keep editing data in your sheet |

Google Sheets mode uses the **same sheet and tab/column layout as the Spring Boot version** (Customers, Projects,
Parts, Payments, Admins, ResetTokens), so your existing `WWEC_fund_database` works as it is. Missing tabs and header
rows are created automatically. One-time Google setup:

1. Google Cloud Console → *APIs & Services → Library* → enable **Google Sheets API**.
2. *IAM & Admin → Service accounts → your account → Keys → Add key → JSON*. Keep that file private.
3. Open the sheet → **Share** → add the service account's `client_email` as **Editor**.
4. Put the sheet ID (the part of the URL between `/d/` and `/edit`) in `WWEC_SHEET_ID`, and either
   `GOOGLE_SERVICE_ACCOUNT_FILE=./service-account.json` or the whole JSON on one line in `GOOGLE_SERVICE_ACCOUNT_JSON`.
5. In the sheet select all cells → *Format → Number → Plain text* (keeps phone numbers and dates as typed).

Sheets allows roughly 60 writes per minute and the app keeps a 20-second read cache: fine for an office, not for heavy
traffic. Run **one** backend process in this mode (the supplied Procfile/render.yaml already do).

### Move existing data
```bash
python scripts/copy_data.py --from sheets --to sqlite     # or:  --from sqlite --to sheets
```
Password hashes are copied unchanged (the Spring backend used bcrypt, and so does this one), so every customer and
admin keeps their current password. The target must be empty.

## 3. Hosting without the one-month limit

I checked the providers' current docs; free plans change, so re-check before you rely on them.

* **Render (free web service)** – no expiry on the web service, but it sleeps after ~15 minutes without traffic
  (first request afterwards takes about a minute) and its disk is wiped on every restart, so use **Google Sheets
  mode** there. Render's *free Postgres* expires after 30 days, so don't use it.
  A ready `render.yaml` is included: New → Blueprint → pick the repo. Then fill in `WWEC_SHEET_ID`,
  `GOOGLE_SERVICE_ACCOUNT_JSON`, `WWEC_ADMIN_PASSWORD` and `WWEC_ALLOWED_ORIGIN` (your frontend URL).
* **PythonAnywhere (free Beginner)** – keeps its disk, so **SQLite** works. Limits: 1 web app, 100 CPU-seconds/day,
  outbound internet only to an allow-list, and the web app has a **1-month expiry** you must extend from the Web tab
  (nothing is deleted if you forget, it just stops running). Steps: upload `backend-flask`, create a virtualenv and
  `pip install -r requirements.txt`, Web tab → *Add a new web app → Manual configuration*, point the WSGI file to
  `from wsgi import application` (add the folder to `sys.path`), set the variables from `.env.example` in a `.env`
  file inside `backend-flask`, Reload.
* Any VPS / Docker host: `Dockerfile` and `Procfile` are included.

Keep the **frontend** on Vercel (free). In Vercel → Project → Settings → Environment Variables set
`VITE_API_BASE_URL` to your new backend address (no trailing slash, no `/api`), e.g. `https://wwec-backend.onrender.com`,
then redeploy. Put the frontend's address in `WWEC_ALLOWED_ORIGIN`.

## 4. Security notes
* Set `WWEC_ADMIN_PASSWORD`, **or** create the admin account right after deploying – until one of those exists, the
  first person to open the staff login page can claim the admin account (same as before).
* Set `WWEC_JWT_SECRET` (32+ chars) on hosts with a wiped disk, or everyone is logged out on each restart.
* Never commit `.env` or the service-account key (`.gitignore` already excludes them).

## 5. API (unchanged paths)
`GET /api/health` · `GET /api/auth/staff/setup-status` · `POST /api/auth/staff/setup|login` ·
`POST /api/auth/customer/login|forgot-password|reset-password|change-password` ·
`GET /api/bootstrap/staff` · `GET /api/bootstrap/customer/<id>` · `POST /api/customers/register` ·
`PUT /api/customers/<id>` · `POST /api/projects` · `PUT /api/projects/<id>` · `POST /api/projects/<id>/parts` ·
`PUT|DELETE /api/parts/<id>` · `PATCH /api/parts/<id>/reorder|status` · `POST /api/payments`

## 6. Small differences from the Spring Boot version (all on purpose)
* Customer login also returns `customerId`. The login screen reads it; before, it fell back to the first customer in its list.
* A customer can only load **their own** data from `/api/bootstrap/customer/<id>` (before, any customer could read anyone's).
* Errors are plain sentences (`Invalid admin username or password.`) instead of `{"message": ...}`, because the frontend
  shows the raw response body in its pop-ups. Missing/invalid token → 401, wrong role → 403.
* "Confirmed by" on payments stores the staff member's display name (e.g. *WWEC Administrator*) instead of the login name.
* Recording a payment also checks that the project belongs to the customer sent.

## 7. Heads-up about the frontend (not changed)
The "forgot password" screens and the customer-password change in the *staff* area only update the browser's local state;
they don't call the backend, so those don't change the stored password. The endpoints exist
(`forgot-password`, `reset-password`, `change-password`) and work, if you ever want to wire them up.
Editing a customer (including their password) from the staff Customers page **does** save.

## 8. Tests
`pip install pytest` then `python -m pytest -q` – 13 tests run the whole API against SQLite and against a simulated Google Sheet.
