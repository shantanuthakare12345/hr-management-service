# HR Management System — React JavaScript edition

All application TSX/TS source files were converted to JSX/JS. Existing CSS, Python backend and API logic were retained. TypeScript configuration was removed and the Vite build no longer invokes tsc. Some original development dependencies are retained to preserve the existing lockfile.

## Run on Windows

Backend (from project root):

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Use your original backend `.env` file and existing MySQL database. The original `.env` is intentionally excluded from this ZIP to avoid packaging secrets. Copy it from your original project into `backend/.env`.

Frontend (new terminal, from project root):

```powershell
cd frontend
npm ci
npm run dev
```

Open the local URL shown by Vite (typically http://localhost:5173). Use a Node.js version supported by the existing Vite dependencies.

To build: `npm run build`.

## Verification

Converted JavaScript source passed static syntax and relative-import checks. Full Vite build was blocked in the review environment because the uploaded Windows dependencies lacked the Linux native Rolldown binding. Install dependencies fresh on your computer. Backend and browser integration have not been tested against your database.
