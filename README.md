# HrishiHub

A starter notes-sharing website with:
- React + Vite frontend
- Python Flask backend
- SQLite database
- Student access requests
- Admin approval/rejection
- Admin PDF upload
- Downloads restricted to approved email addresses

## Requirements
- Node.js (LTS recommended)
- Python 3.10+
- VS Code

## 1. Start the backend (Windows PowerShell)

Open a terminal in `HrishiHub/backend`:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Open `.env` and change `ADMIN_KEY` to a private password/key.

Then start Flask:

```powershell
python app.py
```

Backend runs at http://127.0.0.1:5000

If PowerShell blocks activation, run the commands without activating:
```powershell
py -m pip install -r requirements.txt
py app.py
```

## 2. Start the frontend

Open a second terminal in `HrishiHub/frontend`:

```powershell
npm install
npm run dev
```

Open the Local URL shown by Vite (usually http://localhost:5173).

## 3. Use the site

### Student
1. Open the website.
2. Use **Request access** and enter name, email, and reason.
3. Wait for admin approval.
4. After approval, enter the same email in the notes access section to view/download notes.

### Admin
1. Open the **Admin** tab.
2. Enter the `ADMIN_KEY` value from `backend/.env`.
3. Review requests and approve/reject them.
4. Upload PDF notes with a title and subject.

## Important
- This is a local development starter, not production-ready.
- Before public deployment, add proper student accounts/authentication, HTTPS, rate limiting, secure admin authentication, email notifications, file scanning, backups, and production database/storage.
- Do not publish your `.env` file or share your admin key.
- Uploaded PDFs are stored in `backend/uploads/`; SQLite data is in `backend/hrishihub.db`.
