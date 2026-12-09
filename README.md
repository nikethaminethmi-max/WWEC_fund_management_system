# WWEC Construction Fund Management System

A web portal for **World Wide Engineering & Constructions (Pvt) Ltd**, Sri Lanka, to manage construction projects, agreed project parts, and customer payments.

It has two portals:

- **Staff / Admin portal** – register customers, create projects, divide projects into parts, record payments, upload progress photos.
- **Customer portal** – customers sign in to see their own projects, part progress, photos and payment history.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Python Flask (REST API), JWT login, bcrypt password hashing |
| Database | Google Sheets (production) or SQLite (local development) |
| Photos | Google Drive folder (or local `uploads/` folder in development) |

## Project structure

```
.
├── src/                 React frontend
├── public/              Static assets
├── index.html
├── package.json
├── vite.config.ts
└── backend-flask/       Flask API
    ├── app.py           Entry point
    ├── wwec/            Routes, services, storage (sqlite / sheets)
    ├── scripts/         copy_data.py (move data between sqlite and sheets)
    ├── tests/           Automated tests
    ├── requirements.txt
    └── .env.example     Copy to .env and fill in
```

## Run locally

### 1. Backend

```bash
cd backend-flask
python -m venv .venv
# Windows: .venv\Scripts\activate      Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then edit .env
python app.py               # runs on http://localhost:8080
```

Check it works: open `http://localhost:8080/api/health` – it should show `{"status":"UP"}`.

### 2. Frontend

In the main project folder:

```bash
npm install
npm run dev                 # runs on http://localhost:3000
```

The frontend talks to `http://localhost:8080` by default. To point it somewhere else, set `VITE_API_BASE_URL` (no `/api`, no trailing slash).

## Configuration (backend `.env`)

| Variable | Purpose |
| --- | --- |
| `WWEC_STORAGE` | `sqlite` (default) or `sheets` |
| `WWEC_SHEET_ID` | Google Sheet ID (sheets mode) |
| `GOOGLE_SERVICE_ACCOUNT_FILE` or `GOOGLE_SERVICE_ACCOUNT_JSON` | Service account key (file path, or the whole JSON on one line) |
| `GOOGLE_DRIVE_PHOTOS_FOLDER_ID` | Drive folder for part progress photos |
| `WWEC_ADMIN_USERNAME` / `WWEC_ADMIN_PASSWORD` | Fixed admin login. If the password is empty, the first visitor creates the admin account |
| `WWEC_JWT_SECRET` | Secret for login tokens (32+ characters) |
| `WWEC_ALLOWED_ORIGIN` | Frontend address(es) allowed to call the API, comma separated |

### Google Sheets mode

1. Enable the **Google Sheets API** and **Google Drive API** in your Google Cloud project.
2. Create a service account and download its JSON key.
3. Share the Google Sheet **and** the photos folder with the service account's email as **Editor**.
4. Set `WWEC_STORAGE=sheets`, `WWEC_SHEET_ID` and the key variables.

The sheet uses these tabs: `Customers`, `Projects`, `Parts`, `Payments`, `ResetTokens`, `Admins`. Missing tabs are created automatically.

To copy data between storage types:

```bash
python scripts/copy_data.py --from sqlite --to sheets
```

(The target must be empty.)

## Deployment (free tiers)

- **Backend:** Render (Web Service, root directory `backend-flask`)
  - Build command: `pip install -r requirements.txt`
  - Start command: `gunicorn app:app --workers 1 --threads 4 --timeout 120`
  - Use `WWEC_STORAGE=sheets`. Free hosts wipe the disk on restart, so do **not** use SQLite in production there.
- **Frontend:** Cloudflare Pages (or Netlify)
  - Build command: `npm run build`
  - Output directory: `dist`
  - Environment variable: `VITE_API_BASE_URL` = your backend address
- After deploying the frontend, set `WWEC_ALLOWED_ORIGIN` on the backend to the frontend's address.

> Note: Render's free plan sleeps when idle, so the first request after a break can take up to a minute.

## Tests

```bash
cd backend-flask
pip install pytest
python -m pytest tests
```

## Security

Never commit these files (they are listed in `.gitignore`):

- `backend-flask/.env`
- `backend-flask/service-account.json`
- `backend-flask/data/` (SQLite database and JWT secret)

If a secret is ever uploaded by mistake, treat it as exposed: create a new key or password and delete the old one.
