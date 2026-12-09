# WWEC Fund Management – React frontend + Flask backend

* `src/`, `public/`, `package.json`, … – your frontend, **unchanged**.
* `backend-flask/` – the new Python Flask backend. It replaces `backend-springboot/` (delete that folder from your repo).

1. Backend: open `backend-flask/README.md` (local run in 5 commands, hosting, Google Sheets, moving your data).
2. Frontend: set `VITE_API_BASE_URL` to the backend's address (only needed once the backend is online; locally it
   already points to http://localhost:8080).
