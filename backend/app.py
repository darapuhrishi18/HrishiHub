from pathlib import Path
import os
import sqlite3
import uuid
from functools import wraps

from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory, abort
from flask_cors import CORS
from werkzeug.utils import secure_filename

ROOT = Path(__file__).resolve().parent
UPLOAD_DIR = ROOT / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
DB_PATH = ROOT / "hrishihub.db"
ALLOWED_EXTENSIONS = {"pdf"}

load_dotenv(ROOT / ".env")
ADMIN_KEY = os.getenv("ADMIN_KEY", "change-this-to-a-long-private-secret")

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 20 * 1024 * 1024  # 20 MB
CORS(app, resources={r"/api/*": {"origins": ["http://localhost:5173", "http://127.0.0.1:5173"]}})


def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS requests (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                reason TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                subject TEXT NOT NULL,
                filename TEXT NOT NULL,
                original_name TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        supplied = request.headers.get("X-Admin-Key", "")
        if not ADMIN_KEY or supplied != ADMIN_KEY:
            return jsonify({"error": "Unauthorized. Check your admin key."}), 401
        return fn(*args, **kwargs)
    return wrapper


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


@app.get("/api/health")
def health():
    return jsonify({"ok": True, "app": "HrishiHub"})


@app.post("/api/requests")
def create_request():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    reason = str(data.get("reason", "")).strip()
    if not name or not email or "@" not in email or not reason:
        return jsonify({"error": "Please provide a valid name, email, and reason."}), 400
    with db() as conn:
        existing = conn.execute(
            "SELECT id, status FROM requests WHERE email=? AND status='pending' ORDER BY id DESC LIMIT 1",
            (email,)
        ).fetchone()
        if existing:
            return jsonify({"message": "You already have a pending request.", "status": "pending"})
        conn.execute(
            "INSERT INTO requests (name, email, reason) VALUES (?, ?, ?)",
            (name, email, reason)
        )
    return jsonify({"message": "Your access request has been submitted.", "status": "pending"}), 201


@app.get("/api/access")
def check_access():
    email = request.args.get("email", "").strip().lower()
    if not email or "@" not in email:
        return jsonify({"error": "Enter a valid email address."}), 400
    with db() as conn:
        row = conn.execute(
            "SELECT status FROM requests WHERE email=? ORDER BY id DESC LIMIT 1", (email,)
        ).fetchone()
    status = row["status"] if row else "not_requested"
    return jsonify({"email": email, "status": status})


@app.get("/api/notes")
def list_notes():
    email = request.args.get("email", "").strip().lower()
    if not email or "@" not in email:
        return jsonify({"error": "Enter the email address used for your access request."}), 400
    with db() as conn:
        row = conn.execute(
            "SELECT status FROM requests WHERE email=? ORDER BY id DESC LIMIT 1", (email,)
        ).fetchone()
        if not row or row["status"] != "approved":
            return jsonify({"error": "Access is not approved for this email.", "status": row["status"] if row else "not_requested"}), 403
        notes = conn.execute(
            "SELECT id, title, subject, original_name, created_at FROM notes ORDER BY id DESC"
        ).fetchall()
    return jsonify([dict(n) for n in notes])


@app.get("/api/notes/<int:note_id>/download")
def download_note(note_id):
    email = request.args.get("email", "").strip().lower()
    with db() as conn:
        access = conn.execute(
            "SELECT status FROM requests WHERE email=? ORDER BY id DESC LIMIT 1", (email,)
        ).fetchone()
        if not access or access["status"] != "approved":
            abort(403)
        note = conn.execute("SELECT filename, original_name FROM notes WHERE id=?", (note_id,)).fetchone()
    if not note:
        abort(404)
    return send_from_directory(UPLOAD_DIR, note["filename"], as_attachment=True, download_name=note["original_name"])


@app.get("/api/admin/requests")
@admin_required
def admin_requests():
    with db() as conn:
        rows = conn.execute("SELECT * FROM requests ORDER BY created_at DESC, id DESC").fetchall()
    return jsonify([dict(r) for r in rows])


@app.patch("/api/admin/requests/<int:request_id>")
@admin_required
def update_request(request_id):
    data = request.get_json(silent=True) or {}
    status = data.get("status")
    if status not in {"approved", "rejected", "pending"}:
        return jsonify({"error": "Invalid status."}), 400
    with db() as conn:
        cur = conn.execute("UPDATE requests SET status=? WHERE id=?", (status, request_id))
        if cur.rowcount == 0:
            return jsonify({"error": "Request not found."}), 404
    return jsonify({"message": f"Request {status}."})


@app.post("/api/admin/notes")
@admin_required
def upload_note():
    title = request.form.get("title", "").strip()
    subject = request.form.get("subject", "").strip()
    file = request.files.get("file")
    if not title or not subject or not file or not file.filename:
        return jsonify({"error": "Title, subject, and a PDF file are required."}), 400
    if not allowed_file(file.filename):
        return jsonify({"error": "Only PDF files are allowed."}), 400
    original = secure_filename(file.filename)
    stored = f"{uuid.uuid4().hex}_{original}"
    file.save(UPLOAD_DIR / stored)
    with db() as conn:
        conn.execute(
            "INSERT INTO notes (title, subject, filename, original_name) VALUES (?, ?, ?, ?)",
            (title, subject, stored, original)
        )
    return jsonify({"message": "Note uploaded successfully."}), 201


@app.delete("/api/admin/notes/<int:note_id>")
@admin_required
def delete_note(note_id):
    with db() as conn:
        row = conn.execute("SELECT filename FROM notes WHERE id=?", (note_id,)).fetchone()
        if not row:
            return jsonify({"error": "Note not found."}), 404
        conn.execute("DELETE FROM notes WHERE id=?", (note_id,))
    try:
        (UPLOAD_DIR / row["filename"]).unlink(missing_ok=True)
    except OSError:
        pass
    return jsonify({"message": "Note deleted."})


@app.errorhandler(413)
def too_large(_):
    return jsonify({"error": "File is too large. Maximum size is 20 MB."}), 413


@app.errorhandler(403)
def forbidden(_):
    return jsonify({"error": "Access denied. Your email may not be approved."}), 403


@app.errorhandler(404)
def not_found(_):
    return jsonify({"error": "Not found."}), 404


if __name__ == "__main__":
    init_db()
    port = int(os.getenv("PORT", "5000"))
    print(f"HrishiHub API running at http://127.0.0.1:{port}")
    app.run(host="127.0.0.1", port=port, debug=True)
