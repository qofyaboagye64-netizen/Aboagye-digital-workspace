"""
ELITESTAY HOTEL — Flask Backend
================================
Run:  python app.py
Visit: http://localhost:5000
Public: ngrok http 5000
"""

import os
import re
import json
import sqlite3
import hashlib
import secrets
from datetime import datetime, date
from functools import wraps
from flask import (
    Flask, render_template, request, redirect, url_for,
    session, jsonify, flash, send_from_directory
)
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash

# ──────────────────────────────────────────────
# APP CONFIGURATION
# ──────────────────────────────────────────────
app = Flask(__name__, static_folder='.', static_url_path='')
app.secret_key = secrets.token_hex(32)

BASE_DIR    = os.path.dirname(os.path.abspath(__file__))
DB_PATH     = os.path.join(BASE_DIR, 'elitestay.db')
UPLOAD_DIR  = os.path.join(BASE_DIR, 'static', 'uploads')
ALLOWED_EXT = {'jpg', 'jpeg', 'png', 'webp'}

os.makedirs(UPLOAD_DIR, exist_ok=True)

ADMIN_USERNAME = 'admin'
ADMIN_PASSWORD = 'elitestay.hotel'


# ──────────────────────────────────────────────
# DATABASE HELPERS
# ──────────────────────────────────────────────
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db():
    """Create all tables and seed sample data on first run."""
    conn = get_db()
    c = conn.cursor()

    c.executescript("""
        CREATE TABLE IF NOT EXISTS rooms (
            id               INTEGER PRIMARY KEY AUTOINCREMENT,
            name             TEXT NOT NULL,
            price_per_night  REAL NOT NULL,
            image            TEXT DEFAULT 'default.jpg',
            description      TEXT,
            room_type        TEXT,
            capacity         INTEGER DEFAULT 2,
            bed_type         TEXT,
            room_size        TEXT,
            amenities        TEXT,
            availability     TEXT DEFAULT 'Available',
            created_at       TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS guests (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            name       TEXT NOT NULL,
            email      TEXT UNIQUE NOT NULL,
            password   TEXT NOT NULL,
            phone      TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS reservations (
            id               INTEGER PRIMARY KEY AUTOINCREMENT,
            guest_name       TEXT NOT NULL,
            phone            TEXT,
            email            TEXT,
            room_id          INTEGER,
            checkin_date     TEXT,
            checkout_date    TEXT,
            num_guests       INTEGER DEFAULT 1,
            special_requests TEXT,
            reservation_date TEXT DEFAULT CURRENT_TIMESTAMP,
            status           TEXT DEFAULT 'Pending',
            FOREIGN KEY (room_id) REFERENCES rooms(id)
        );

        CREATE TABLE IF NOT EXISTS messages (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            sender     TEXT NOT NULL,
            message    TEXT NOT NULL,
            timestamp  TEXT DEFAULT CURRENT_TIMESTAMP,
            status     TEXT DEFAULT 'unread',
            reply      TEXT
        );
    """)

    # Seed rooms if empty
    count = c.execute("SELECT COUNT(*) FROM rooms").fetchone()[0]
    if count == 0:
        rooms = [
            ("Classic Single",      1800,  "room1.jpg",
             "Cosy and refined for solo travellers.",
             "Single Room", 1, "Single", "24m²",
             "WiFi,AC,TV,Safe", "Available"),
            ("Superior Double",     3000,  "room2.jpg",
             "Spacious room with plush double bed, ideal for couples.",
             "Double Room", 2, "Double", "32m²",
             "WiFi,AC,TV,Minibar,Safe", "Available"),
            ("Grand Deluxe Suite",  4800,  "room3.jpg",
             "Elegantly appointed with king bed and panoramic city views.",
             "Deluxe Room", 2, "King", "42m²",
             "WiFi,AC,TV,Balcony,Minibar,Safe", "Available"),
            ("Family Comfort Suite",5700,  "room4.jpg",
             "Perfect for families with twin beds and ample living space.",
             "Double Room", 4, "Twin", "55m²",
             "WiFi,AC,TV,Kids Area,Breakfast,Safe", "Available"),
            ("Executive Premier",   8700,  "room5.jpg",
             "Private lounge, walk-in wardrobe, butler service on request.",
             "Executive Suite", 2, "King", "68m²",
             "WiFi,AC,TV,Lounge,Breakfast,Butler,Safe", "Available"),
            ("The Presidential",   18000,  "room6.jpg",
             "Full-floor suite — private terrace, dining room, dedicated concierge.",
             "Presidential Suite", 4, "Super King", "180m²",
             "WiFi,AC,TV,Terrace,Full Board,Butler,Jacuzzi,Ocean View", "Available"),
        ]
        c.executemany("""
            INSERT INTO rooms
              (name,price_per_night,image,description,room_type,capacity,
               bed_type,room_size,amenities,availability)
            VALUES (?,?,?,?,?,?,?,?,?,?)
        """, rooms)

    conn.commit()
    conn.close()


def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXT


# ──────────────────────────────────────────────
# SECURITY HELPERS
# ──────────────────────────────────────────────
def sanitize(text):
    """Basic XSS sanitisation — strip dangerous tags."""
    if not text:
        return text
    return re.sub(r'<[^>]*>', '', str(text)).strip()


def login_required(f):
    """Protect guest routes."""
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'guest_id' not in session:
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return decorated


def admin_required(f):
    """Protect admin routes."""
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get('admin'):
            return redirect(url_for('admin_login'))
        return f(*args, **kwargs)
    return decorated


# ──────────────────────────────────────────────
# PUBLIC PAGES  (serve HTML files directly)
# ──────────────────────────────────────────────
@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/rooms')
def rooms_page():
    return send_from_directory('.', 'rooms.html')

@app.route('/compare')
def compare_page():
    return send_from_directory('.', 'compare.html')

@app.route('/reserve')
def reserve_page():
    return send_from_directory('.', 'reserve.html')

@app.route('/contact')
def contact_page():
    return send_from_directory('.', 'contact.html')

@app.route('/login')
def login_page():
    return send_from_directory('.', 'login.html')

@app.route('/register')
def register_page():
    return send_from_directory('.', 'register.html')

@app.route('/dashboard')
def dashboard_page():
    return send_from_directory('.', 'dashboard.html')

@app.route('/admin-rooms')
def admin_rooms_page():
    return send_from_directory('.', 'admin-rooms.html')

@app.route('/admin-reservations')
def admin_reservations_page():
    return send_from_directory('.', 'admin-reservations.html')

@app.route('/admin-users')
def admin_users_page():
    return send_from_directory('.', 'admin-users.html')

@app.route('/admin-chat')
def admin_chat_page():
    return send_from_directory('.', 'admin-chat.html')

@app.route('/admin-analytics')
def admin_analytics_page():
    return send_from_directory('.', 'admin-analytics.html')


# ──────────────────────────────────────────────
# API — ROOMS
# ──────────────────────────────────────────────
@app.route('/api/rooms', methods=['GET'])
def api_rooms():
    conn = get_db()
    filters = []
    params  = []

    room_type = request.args.get('type')
    bed_type  = request.args.get('bed')
    capacity  = request.args.get('capacity')
    min_price = request.args.get('min_price')
    max_price = request.args.get('max_price')
    avail     = request.args.get('availability')

    if room_type:
        filters.append("room_type = ?"); params.append(room_type)
    if bed_type:
        filters.append("bed_type = ?"); params.append(bed_type)
    if capacity:
        filters.append("capacity >= ?"); params.append(int(capacity))
    if min_price:
        filters.append("price_per_night >= ?"); params.append(float(min_price))
    if max_price:
        filters.append("price_per_night <= ?"); params.append(float(max_price))
    if avail:
        filters.append("availability = ?"); params.append(avail)

    where = ("WHERE " + " AND ".join(filters)) if filters else ""
    rows = conn.execute(
        f"SELECT * FROM rooms {where} ORDER BY price_per_night", params
    ).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route('/api/rooms/<int:room_id>', methods=['GET'])
def api_room_detail(room_id):
    conn = get_db()
    row = conn.execute("SELECT * FROM rooms WHERE id = ?", (room_id,)).fetchone()
    conn.close()
    if not row:
        return jsonify({'error': 'Room not found'}), 404
    return jsonify(dict(row))


@app.route('/api/rooms', methods=['POST'])
@admin_required
def api_add_room():
    data = request.form
    image_filename = 'default.jpg'

    if 'image' in request.files:
        file = request.files['image']
        if file and file.filename and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            file.save(os.path.join(UPLOAD_DIR, filename))
            image_filename = filename

    conn = get_db()
    conn.execute("""
        INSERT INTO rooms
          (name, price_per_night, image, description, room_type,
           capacity, bed_type, room_size, amenities, availability)
        VALUES (?,?,?,?,?,?,?,?,?,?)
    """, (
        sanitize(data.get('name')),
        float(data.get('price_per_night', 0)),
        image_filename,
        sanitize(data.get('description', '')),
        sanitize(data.get('room_type', '')),
        int(data.get('capacity', 2)),
        sanitize(data.get('bed_type', '')),
        sanitize(data.get('room_size', '')),
        sanitize(data.get('amenities', '')),
        sanitize(data.get('availability', 'Available')),
    ))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Room added successfully'})


@app.route('/api/rooms/<int:room_id>', methods=['PUT'])
@admin_required
def api_update_room(room_id):
    data = request.form
    conn = get_db()
    fields, params = [], []

    if 'name' in data:
        fields.append("name = ?"); params.append(sanitize(data['name']))
    if 'price_per_night' in data:
        fields.append("price_per_night = ?"); params.append(float(data['price_per_night']))
    if 'description' in data:
        fields.append("description = ?"); params.append(sanitize(data['description']))
    if 'room_type' in data:
        fields.append("room_type = ?"); params.append(sanitize(data['room_type']))
    if 'capacity' in data:
        fields.append("capacity = ?"); params.append(int(data['capacity']))
    if 'bed_type' in data:
        fields.append("bed_type = ?"); params.append(sanitize(data['bed_type']))
    if 'room_size' in data:
        fields.append("room_size = ?"); params.append(sanitize(data['room_size']))
    if 'amenities' in data:
        fields.append("amenities = ?"); params.append(sanitize(data['amenities']))
    if 'availability' in data:
        fields.append("availability = ?"); params.append(sanitize(data['availability']))

    if 'image' in request.files:
        file = request.files['image']
        if file and file.filename and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            file.save(os.path.join(UPLOAD_DIR, filename))
            fields.append("image = ?"); params.append(filename)

    if fields:
        params.append(room_id)
        conn.execute(f"UPDATE rooms SET {', '.join(fields)} WHERE id = ?", params)
        conn.commit()

    conn.close()
    return jsonify({'success': True, 'message': 'Room updated'})


@app.route('/api/rooms/<int:room_id>', methods=['DELETE'])
@admin_required
def api_delete_room(room_id):
    conn = get_db()
    conn.execute("DELETE FROM rooms WHERE id = ?", (room_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Room deleted'})


# ──────────────────────────────────────────────
# API — RESERVATIONS
# ──────────────────────────────────────────────
@app.route('/api/reservations', methods=['POST'])
def api_make_reservation():
    data = request.get_json() or request.form

    guest_name = sanitize(data.get('guest_name', ''))
    phone      = sanitize(data.get('phone', ''))
    email      = sanitize(data.get('email', ''))
    room_id    = data.get('room_id')
    checkin    = data.get('checkin_date', '')
    checkout   = data.get('checkout_date', '')
    num_guests = int(data.get('num_guests', 1))
    requests_  = sanitize(data.get('special_requests', ''))

    # Validate dates
    try:
        ci = datetime.strptime(checkin, '%Y-%m-%d').date()
        co = datetime.strptime(checkout, '%Y-%m-%d').date()
        if co <= ci:
            return jsonify({'success': False, 'error': 'Check-out must be after check-in'}), 400
        if ci < date.today():
            return jsonify({'success': False, 'error': 'Check-in cannot be in the past'}), 400
    except ValueError:
        return jsonify({'success': False, 'error': 'Invalid date format'}), 400

    if not all([guest_name, email, room_id, checkin, checkout]):
        return jsonify({'success': False, 'error': 'Missing required fields'}), 400

    conn = get_db()
    # Check room exists
    room = conn.execute("SELECT * FROM rooms WHERE id = ?", (room_id,)).fetchone()
    if not room:
        conn.close()
        return jsonify({'success': False, 'error': 'Room not found'}), 404

    conn.execute("""
        INSERT INTO reservations
          (guest_name, phone, email, room_id, checkin_date, checkout_date,
           num_guests, special_requests, status)
        VALUES (?,?,?,?,?,?,?,?,'Pending')
    """, (guest_name, phone, email, room_id, checkin, checkout, num_guests, requests_))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Reservation submitted! We will confirm shortly.'})


@app.route('/api/reservations', methods=['GET'])
@admin_required
def api_get_reservations():
    conn = get_db()
    status = request.args.get('status')
    if status:
        rows = conn.execute("""
            SELECT r.*, rm.name AS room_name
            FROM reservations r
            LEFT JOIN rooms rm ON r.room_id = rm.id
            WHERE r.status = ?
            ORDER BY r.reservation_date DESC
        """, (status,)).fetchall()
    else:
        rows = conn.execute("""
            SELECT r.*, rm.name AS room_name
            FROM reservations r
            LEFT JOIN rooms rm ON r.room_id = rm.id
            ORDER BY r.reservation_date DESC
        """).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route('/api/reservations/<int:res_id>/status', methods=['PUT'])
@admin_required
def api_update_reservation_status(res_id):
    data   = request.get_json()
    status = data.get('status', '')
    valid  = ['Pending', 'Confirmed', 'Completed', 'Cancelled']
    if status not in valid:
        return jsonify({'success': False, 'error': 'Invalid status'}), 400
    conn = get_db()
    conn.execute("UPDATE reservations SET status = ? WHERE id = ?", (status, res_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': f'Status updated to {status}'})


@app.route('/api/reservations/<int:res_id>', methods=['DELETE'])
@admin_required
def api_delete_reservation(res_id):
    conn = get_db()
    conn.execute("DELETE FROM reservations WHERE id = ?", (res_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})


# ──────────────────────────────────────────────
# API — GUEST AUTH
# ──────────────────────────────────────────────
@app.route('/api/register', methods=['POST'])
def api_register():
    data  = request.get_json() or request.form
    name  = sanitize(data.get('name', ''))
    email = sanitize(data.get('email', ''))
    phone = sanitize(data.get('phone', ''))
    pwd   = data.get('password', '')

    if not all([name, email, pwd]):
        return jsonify({'success': False, 'error': 'Name, email and password are required'}), 400
    if len(pwd) < 6:
        return jsonify({'success': False, 'error': 'Password must be at least 6 characters'}), 400

    conn = get_db()
    existing = conn.execute("SELECT id FROM guests WHERE email = ?", (email,)).fetchone()
    if existing:
        conn.close()
        return jsonify({'success': False, 'error': 'Email already registered'}), 409

    hashed = generate_password_hash(pwd)
    conn.execute(
        "INSERT INTO guests (name, email, password, phone) VALUES (?,?,?,?)",
        (name, email, hashed, phone)
    )
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Account created! Please log in.'})


@app.route('/api/login', methods=['POST'])
def api_login():
    data  = request.get_json() or request.form
    email = sanitize(data.get('email', ''))
    pwd   = data.get('password', '')

    conn  = get_db()
    guest = conn.execute("SELECT * FROM guests WHERE email = ?", (email,)).fetchone()
    conn.close()

    if guest and check_password_hash(guest['password'], pwd):
        session['guest_id']   = guest['id']
        session['guest_name'] = guest['name']
        return jsonify({'success': True, 'name': guest['name'], 'message': 'Login successful'})

    return jsonify({'success': False, 'error': 'Invalid email or password'}), 401


@app.route('/api/logout', methods=['POST'])
def api_logout():
    session.pop('guest_id', None)
    session.pop('guest_name', None)
    return jsonify({'success': True})


@app.route('/api/me', methods=['GET'])
@login_required
def api_me():
    conn  = get_db()
    guest = conn.execute("SELECT id, name, email, phone, created_at FROM guests WHERE id = ?",
                         (session['guest_id'],)).fetchone()
    reservations = conn.execute("""
        SELECT r.*, rm.name AS room_name
        FROM reservations r
        LEFT JOIN rooms rm ON r.room_id = rm.id
        WHERE r.email = (SELECT email FROM guests WHERE id = ?)
        ORDER BY r.reservation_date DESC
    """, (session['guest_id'],)).fetchall()
    conn.close()
    return jsonify({
        'guest': dict(guest),
        'reservations': [dict(r) for r in reservations]
    })


# ──────────────────────────────────────────────
# API — ADMIN AUTH
# ──────────────────────────────────────────────
@app.route('/admin')
def admin_login():
    return send_from_directory('.', 'admin.html')


@app.route('/api/admin/login', methods=['POST'])
def api_admin_login():
    data = request.get_json() or request.form
    username = data.get('username', '')
    password = data.get('password', '')

    if username == ADMIN_USERNAME and password == ADMIN_PASSWORD:
        session['admin'] = True
        return jsonify({'success': True, 'message': 'Access granted'})
    return jsonify({'success': False, 'error': 'Invalid credentials'}), 401


@app.route('/api/admin/logout', methods=['POST'])
def api_admin_logout():
    session.pop('admin', None)
    return jsonify({'success': True})


# ──────────────────────────────────────────────
# API — GUESTS (admin management)
# ──────────────────────────────────────────────
@app.route('/api/guests', methods=['GET'])
@admin_required
def api_get_guests():
    conn = get_db()
    rows = conn.execute(
        "SELECT id, name, email, phone, created_at FROM guests ORDER BY created_at DESC"
    ).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route('/api/guests/<int:guest_id>', methods=['DELETE'])
@admin_required
def api_delete_guest(guest_id):
    conn = get_db()
    conn.execute("DELETE FROM guests WHERE id = ?", (guest_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Guest account deleted'})


# ──────────────────────────────────────────────
# API — LIVE CHAT / MESSAGES
# ──────────────────────────────────────────────
@app.route('/api/messages', methods=['POST'])
def api_send_message():
    data    = request.get_json() or request.form
    sender  = sanitize(data.get('sender', 'Guest'))
    message = sanitize(data.get('message', ''))

    if not message:
        return jsonify({'success': False, 'error': 'Message cannot be empty'}), 400

    conn = get_db()
    conn.execute(
        "INSERT INTO messages (sender, message) VALUES (?,?)",
        (sender, message)
    )
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Message sent'})


@app.route('/api/messages', methods=['GET'])
@admin_required
def api_get_messages():
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM messages ORDER BY timestamp DESC"
    ).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route('/api/messages/<int:msg_id>/reply', methods=['POST'])
@admin_required
def api_reply_message(msg_id):
    data  = request.get_json()
    reply = sanitize(data.get('reply', ''))
    if not reply:
        return jsonify({'success': False, 'error': 'Reply cannot be empty'}), 400
    conn = get_db()
    conn.execute(
        "UPDATE messages SET reply = ?, status = 'replied' WHERE id = ?",
        (reply, msg_id)
    )
    conn.commit()
    conn.close()
    return jsonify({'success': True})


@app.route('/api/messages/unread-count', methods=['GET'])
@admin_required
def api_unread_count():
    conn  = get_db()
    count = conn.execute("SELECT COUNT(*) FROM messages WHERE status='unread'").fetchone()[0]
    conn.close()
    return jsonify({'unread': count})


# ──────────────────────────────────────────────
# API — ANALYTICS
# ──────────────────────────────────────────────
@app.route('/api/analytics', methods=['GET'])
@admin_required
def api_analytics():
    conn = get_db()

    total_rooms        = conn.execute("SELECT COUNT(*) FROM rooms").fetchone()[0]
    total_reservations = conn.execute("SELECT COUNT(*) FROM reservations").fetchone()[0]
    total_guests       = conn.execute("SELECT COUNT(*) FROM guests").fetchone()[0]
    pending            = conn.execute("SELECT COUNT(*) FROM reservations WHERE status='Pending'").fetchone()[0]
    confirmed          = conn.execute("SELECT COUNT(*) FROM reservations WHERE status='Confirmed'").fetchone()[0]
    completed          = conn.execute("SELECT COUNT(*) FROM reservations WHERE status='Completed'").fetchone()[0]
    cancelled          = conn.execute("SELECT COUNT(*) FROM reservations WHERE status='Cancelled'").fetchone()[0]
    available_rooms    = conn.execute("SELECT COUNT(*) FROM rooms WHERE availability='Available'").fetchone()[0]

    # Most booked rooms
    top_rooms = conn.execute("""
        SELECT rm.name, COUNT(r.id) AS bookings
        FROM reservations r
        JOIN rooms rm ON r.room_id = rm.id
        GROUP BY r.room_id
        ORDER BY bookings DESC LIMIT 5
    """).fetchall()

    # Revenue estimate (price × nights per completed/confirmed reservation)
    revenue_rows = conn.execute("""
        SELECT r.checkin_date, r.checkout_date, rm.price_per_night
        FROM reservations r
        JOIN rooms rm ON r.room_id = rm.id
        WHERE r.status IN ('Confirmed','Completed')
    """).fetchall()
    revenue = 0
    for row in revenue_rows:
        try:
            ci = datetime.strptime(row['checkin_date'], '%Y-%m-%d').date()
            co = datetime.strptime(row['checkout_date'], '%Y-%m-%d').date()
            nights = (co - ci).days
            revenue += nights * row['price_per_night']
        except Exception:
            pass

    occupancy_rate = round((total_rooms - available_rooms) / total_rooms * 100, 1) if total_rooms else 0

    conn.close()
    return jsonify({
        'total_rooms':        total_rooms,
        'total_reservations': total_reservations,
        'total_guests':       total_guests,
        'reservations_by_status': {
            'pending':   pending,
            'confirmed': confirmed,
            'completed': completed,
            'cancelled': cancelled,
        },
        'available_rooms':  available_rooms,
        'occupancy_rate':   occupancy_rate,
        'estimated_revenue': round(revenue, 2),
        'top_rooms': [dict(r) for r in top_rooms],
    })


# ──────────────────────────────────────────────
# STATIC FILES — uploads & assets
# ──────────────────────────────────────────────
@app.route('/static/uploads/<path:filename>')
def uploaded_file(filename):
    return send_from_directory(UPLOAD_DIR, filename)

@app.route('/assets/<path:filename>')
def assets(filename):
    return send_from_directory(os.path.join(BASE_DIR, 'assets'), filename)

@app.route('/css/<path:filename>')
def css_files(filename):
    return send_from_directory(os.path.join(BASE_DIR, 'css'), filename)

@app.route('/js/<path:filename>')
def js_files(filename):
    return send_from_directory(os.path.join(BASE_DIR, 'js'), filename)


# ──────────────────────────────────────────────
# ERROR HANDLERS
# ──────────────────────────────────────────────
@app.errorhandler(404)
def not_found(e):
    return jsonify({'error': 'Not found'}), 404

@app.errorhandler(500)
def server_error(e):
    return jsonify({'error': 'Internal server error'}), 500


# ──────────────────────────────────────────────
# STARTUP
# ──────────────────────────────────────────────
if __name__ == '__main__':
    print("=" * 50)
    print("  ELITESTAY HOTEL — Flask Backend")
    print("=" * 50)
    print(f"  DB:      {DB_PATH}")
    print(f"  Uploads: {UPLOAD_DIR}")
    print(f"  URL:     http://localhost:5000")
    print(f"  Admin:   http://localhost:5000/admin")
    print("  Creds:   admin / elitestay.hotel")
    print("=" * 50)
    init_db()
    print("  ✓ Database ready")
    print("  ✓ Starting server...\n")
    app.run(debug=True, host='0.0.0.0', port=5000)
