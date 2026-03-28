ELITESTAY HOTEL — Website README
==================================
Currency: Ghana Cedi (₵)
Version:  2.0 — Flask Edition

QUICK START (3 steps)
---------------------
1. Install dependencies (one time only):
   pip install flask werkzeug

2. Start the server:
   python app.py

3. Open your browser:
   http://localhost:5000

For a public URL, run Ngrok in a separate terminal:
   ngrok http 5000

ADMIN PANEL
-----------
URL:      http://localhost:5000/admin
Username: admin
Password: elitestay.hotel

ROOM PRICES (Ghana Cedi)
------------------------
Classic Single       ₵1,800 / night
Superior Double      ₵3,000 / night
Grand Deluxe Suite   ₵4,800 / night
Family Comfort Suite ₵5,700 / night
Executive Premier    ₵8,700 / night
The Presidential    ₵18,000 / night

FILE STRUCTURE
--------------
app.py                  — Flask backend (run this)
requirements.txt        — Python dependencies
css/style.css           — Black & Gold design system
js/main.js              — Animations & interactions
js/api.js               — Flask API connector
index.html              — Homepage
rooms.html              — Room catalogue with filter
compare.html            — Room comparison
reserve.html            — Booking form
contact.html            — Contact page
login.html              — Guest login
register.html           — Guest registration
admin.html              — Admin login
dashboard.html          — Admin dashboard
admin-rooms.html        — Room manager
admin-reservations.html — Reservation manager
admin-users.html        — Guest manager
admin-chat.html         — Live chat
admin-analytics.html    — Analytics

IMPORTANT NOTES
---------------
- Keep the Flask terminal open while using the site
- Do NOT run VS Code Live Server at the same time
- Visit http://localhost:5000, NOT port 5500
- Database (elitestay.db) is auto-created on first run
- To reset all data: delete elitestay.db and restart app.py
