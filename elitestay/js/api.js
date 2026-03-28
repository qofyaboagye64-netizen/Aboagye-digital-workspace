/**
 * ELITESTAY — api.js  (Flask edition)
 * =====================================
 * Wires every HTML form and admin page to the Flask backend.
 * All redirects use .html extensions so they work whether Flask
 * is serving at /login or the browser opens login.html directly.
 */

// ── Detect whether Flask is actually running ───────────────────────────
// Flask serves on port 5000. Live Server uses 5500 or similar.
// file:// means opened directly without any server.
const FLASK_RUNNING = (
  window.location.protocol !== 'file:' &&
  (window.location.port === '5000' || window.location.port === '')
);

// ── Base fetch helper ──────────────────────────────────────────────────
async function apiFetch(method, path, data = null, isForm = false) {
  const opts = { method, credentials: 'same-origin', headers: {} };
  if (data) {
    if (isForm) {
      opts.body = data;
    } else {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(data);
    }
  }
  try {
    const res = await fetch(path, opts);
    const json = await res.json();
    return json;
  } catch (err) {
    console.error('API error:', method, path, err);
    return { success: false, error: 'Could not reach server' };
  }
}

// ══════════════════════════════════════════════════════════════════════
// PAGE WIRING — runs on every page load
// ══════════════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;
  const on   = (...names) => names.some(n =>
    path.endsWith(n) || path === '/' + n.replace('.html', '')
  );

  // ──────────────────────────────────────────────────────────────────
  // REGISTER PAGE
  // ──────────────────────────────────────────────────────────────────
  if (on('register.html')) {
    const form = document.getElementById('register-form');
    if (!form) return;

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const fd  = new FormData(form);
      const pwd = fd.get('password');
      const cpw = fd.get('confirm');

      if (pwd !== cpw) {
        showNotification('Mismatch', 'Passwords do not match.', true);
        return;
      }
      if (pwd.length < 6) {
        showNotification('Too Short', 'Password must be at least 6 characters.', true);
        return;
      }

      const btn = form.querySelector('[type="submit"]');
      const btnSpan = btn?.querySelector('span') || btn;
      if (btnSpan) btnSpan.textContent = 'Creating account…';
      if (btn) btn.disabled = true;

      const payload = {
        name:     (fd.get('first_name') + ' ' + fd.get('last_name')).trim(),
        email:    fd.get('email'),
        phone:    fd.get('phone') || '',
        password: pwd,
      };

      const res = await apiFetch('POST', '/api/register', payload);

      if (btn) btn.disabled = false;
      if (btnSpan) btnSpan.textContent = 'Create My Account';

      if (res.success) {
        showNotification('Account Created!', 'Redirecting to login…');
        setTimeout(() => { window.location.href = 'login.html'; }, 1500);
      } else {
        showNotification('Registration Failed', res.error || 'Something went wrong.', true);
      }
    });
  }

  // ──────────────────────────────────────────────────────────────────
  // LOGIN PAGE
  // ──────────────────────────────────────────────────────────────────
  if (on('login.html')) {
    const form = document.getElementById('login-form');
    if (!form) return;

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(form);

      const btn = form.querySelector('[type="submit"]');
      const btnSpan = btn?.querySelector('span') || btn;
      if (btnSpan) btnSpan.textContent = 'Signing in…';
      if (btn) btn.disabled = true;

      const res = await apiFetch('POST', '/api/login', {
        email:    fd.get('email'),
        password: fd.get('password'),
      });

      if (btn) btn.disabled = false;
      if (btnSpan) btnSpan.textContent = 'Sign In to My Account';

      if (res.success) {
        showNotification('Welcome Back!', `Signed in as ${res.name}`);
        setTimeout(() => { window.location.href = 'index.html'; }, 1400);
      } else {
        showNotification('Login Failed', res.error || 'Incorrect email or password.', true);
      }
    });
  }

  // ──────────────────────────────────────────────────────────────────
  // ADMIN LOGIN PAGE
  // ──────────────────────────────────────────────────────────────────
  if (on('admin.html')) {
    const form = document.getElementById('admin-login-form');
    if (!form) return;

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(form);

      const btn = form.querySelector('[type="submit"]');
      const btnSpan = btn?.querySelector('span') || btn;
      if (btnSpan) btnSpan.textContent = 'Verifying…';
      if (btn) btn.disabled = true;

      const res = await apiFetch('POST', '/api/admin/login', {
        username: fd.get('username'),
        password: fd.get('password'),
      });

      if (btn) btn.disabled = false;
      if (btnSpan) btnSpan.textContent = 'Access Dashboard';

      if (res.success) {
        showNotification('Access Granted', 'Redirecting to dashboard…');
        setTimeout(() => { window.location.href = 'dashboard.html'; }, 1200);
      } else {
        showNotification('Access Denied', res.error || 'Invalid credentials.', true);
      }
    });
  }

  // ──────────────────────────────────────────────────────────────────
  // RESERVATION PAGE
  // ──────────────────────────────────────────────────────────────────
  if (on('reserve.html')) {
    const form = document.getElementById('reserve-form');
    if (!form) return;

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(form);

      const btn = form.querySelector('[type="submit"]');
      const btnSpan = btn?.querySelector('span') || btn;
      if (btnSpan) btnSpan.textContent = 'Processing…';
      if (btn) btn.disabled = true;

      const res = await apiFetch('POST', '/api/reservations', {
        guest_name:       (fd.get('first_name') + ' ' + fd.get('last_name')).trim(),
        phone:            fd.get('phone'),
        email:            fd.get('email'),
        room_id:          fd.get('room'),
        checkin_date:     fd.get('checkin'),
        checkout_date:    fd.get('checkout'),
        num_guests:       fd.get('guests'),
        special_requests: fd.get('requests') || '',
      });

      if (btn) btn.disabled = false;
      if (btnSpan) btnSpan.textContent = 'Reserve Now — Confirm Booking';

      if (res.success) {
        showNotification('Reservation Submitted! ✓', res.message || 'We will confirm shortly.');
        form.reset();
      } else {
        showNotification('Error', res.error || 'Could not submit reservation.', true);
      }
    });
  }

  // ──────────────────────────────────────────────────────────────────
  // ADMIN DASHBOARD
  // ──────────────────────────────────────────────────────────────────
  if (on('dashboard.html')) {
    loadDashboard();
  }

  // ──────────────────────────────────────────────────────────────────
  // ADMIN — ROOM MANAGER
  // ──────────────────────────────────────────────────────────────────
  if (on('admin-rooms.html')) {
    loadAdminRooms();

    document.getElementById('add-room-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      const fd  = new FormData(e.target);
      const res = await apiFetch('POST', '/api/rooms', fd, true);
      if (res.success) {
        showNotification('Room Added', res.message || 'Room added successfully.');
        e.target.reset();
        document.getElementById('add-room-panel').style.display = 'none';
        loadAdminRooms();
      } else {
        showNotification('Error', res.error || 'Could not add room.', true);
      }
    });
  }

  // ──────────────────────────────────────────────────────────────────
  // ADMIN — RESERVATION MANAGER
  // ──────────────────────────────────────────────────────────────────
  if (on('admin-reservations.html')) {
    loadAdminReservations();

    // Filter tabs if present
    document.querySelectorAll('[data-status-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-status-filter]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        loadAdminReservations(btn.dataset.statusFilter);
      });
    });
  }

  // ──────────────────────────────────────────────────────────────────
  // ADMIN — GUEST MANAGER
  // ──────────────────────────────────────────────────────────────────
  if (on('admin-users.html')) {
    loadAdminGuests();
  }

  // ──────────────────────────────────────────────────────────────────
  // ADMIN — ANALYTICS
  // ──────────────────────────────────────────────────────────────────
  if (on('admin-analytics.html')) {
    loadAnalytics();
  }

  // ──────────────────────────────────────────────────────────────────
  // ADMIN — CHAT (handled by admin-chat.html's own script)
  // ──────────────────────────────────────────────────────────────────

  // ──────────────────────────────────────────────────────────────────
  // LOGOUT LINKS
  // ──────────────────────────────────────────────────────────────────
  document.querySelectorAll('[data-action="admin-logout"]').forEach(el => {
    el.addEventListener('click', async e => {
      e.preventDefault();
      await apiFetch('POST', '/api/admin/logout');
      window.location.href = 'admin.html';
    });
  });

  document.querySelectorAll('[data-action="logout"]').forEach(el => {
    el.addEventListener('click', async e => {
      e.preventDefault();
      await apiFetch('POST', '/api/logout');
      window.location.href = 'index.html';
    });
  });
});


// ══════════════════════════════════════════════════════════════════════
// DATA LOADERS
// ══════════════════════════════════════════════════════════════════════

async function loadDashboard() {
  // Analytics stats
  const data = await apiFetch('GET', '/api/analytics');
  if (data && !data.error) {
    setText('.stat-rooms',        data.total_rooms);
    setText('.stat-reservations', data.total_reservations);
    setText('.stat-guests',       data.total_guests);
    setText('.stat-revenue',      '₵' + ((data.estimated_revenue || 0) / 1000).toFixed(1) + 'k');
    setText('.stat-occupancy',    (data.occupancy_rate || 0) + '%');
  }

  // Recent reservations
  const tbody = document.querySelector('#recent-reservations');
  if (!tbody) return;

  const rows = await apiFetch('GET', '/api/reservations');
  if (!Array.isArray(rows)) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--gray-mid);padding:2rem">No reservations yet</td></tr>';
    return;
  }

  const recent = rows.slice(0, 5);
  if (recent.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--gray-mid);padding:2rem">No reservations yet</td></tr>';
    return;
  }

  tbody.innerHTML = recent.map(r => `
    <tr>
      <td style="color:var(--gold)">#${String(r.id).padStart(3,'0')}</td>
      <td style="color:var(--white)">${r.guest_name}</td>
      <td>${r.room_name || '—'}</td>
      <td>${r.checkin_date}</td>
      <td>${r.checkout_date}</td>
      <td><span class="status-badge status-${(r.status||'pending').toLowerCase()}">${r.status}</span></td>
    </tr>`).join('');
}


async function loadAdminRooms() {
  const tbody = document.querySelector('#admin-rooms-tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--gray-mid);padding:2rem">Loading…</td></tr>';
  const rooms = await apiFetch('GET', '/api/rooms');

  if (!Array.isArray(rooms) || rooms.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--gray-mid);padding:2rem">No rooms found</td></tr>';
    return;
  }

  const FALLBACK_IMGS = [
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=80&q=60',
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=80&q=60',
    'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=80&q=60',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=80&q=60',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=80&q=60',
    'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=80&q=60',
  ];

  tbody.innerHTML = rooms.map((r, i) => {
    const imgSrc = (r.image && r.image !== 'default.jpg')
      ? `/static/uploads/${r.image}`
      : FALLBACK_IMGS[i % FALLBACK_IMGS.length];
    return `
      <tr>
        <td><img src="${imgSrc}" style="width:60px;height:40px;object-fit:cover;display:block" alt=""></td>
        <td style="color:var(--white)">${r.name}</td>
        <td>${r.room_type}</td>
        <td style="color:var(--gold)">₵${r.price_per_night}</td>
        <td>${r.bed_type}</td>
        <td>${r.capacity}</td>
        <td><span class="status-badge ${r.availability === 'Available' ? 'status-confirmed' : 'status-pending'}">${r.availability}</span></td>
        <td>
          <div style="display:flex;gap:0.5rem">
            <button class="btn-sm btn-sm-outline" onclick="editRoom(${r.id})">Edit</button>
            <button class="btn-sm" style="background:rgba(244,67,54,0.15);color:#F44336;border:none"
              onclick="deleteRoom(${r.id}, this)">Delete</button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

window.deleteRoom = async function(id, btn) {
  if (!confirm('Delete this room permanently?')) return;
  const res = await apiFetch('DELETE', `/api/rooms/${id}`);
  if (res.success) {
    btn.closest('tr').remove();
    showNotification('Deleted', 'Room removed from catalogue.');
  } else {
    showNotification('Error', res.error || 'Could not delete.', true);
  }
};

window.editRoom = async function(id) {
  const room = await apiFetch('GET', `/api/rooms/${id}`);
  if (!room || room.error) return;
  const panel = document.getElementById('add-room-panel');
  if (!panel) return;
  panel.style.display = 'block';
  const f = panel.querySelector('form') || document.getElementById('add-room-form');
  if (!f) return;
  const set = (name, val) => { const el = f.querySelector(`[name="${name}"]`); if (el) el.value = val || ''; };
  set('name', room.name);
  set('price_per_night', room.price_per_night);
  set('room_type', room.room_type);
  set('bed_type', room.bed_type);
  set('capacity', room.capacity);
  set('room_size', room.room_size);
  set('description', room.description);
  set('amenities', room.amenities);
  set('availability', room.availability);
  f.dataset.editId = id;

  // Switch submit to update
  const btn = f.querySelector('[type="submit"]');
  if (btn) {
    const sp = btn.querySelector('span') || btn;
    sp.textContent = 'Update Room';
  }
  f.onsubmit = async (e) => {
    e.preventDefault();
    const fd  = new FormData(f);
    const res = await apiFetch('PUT', `/api/rooms/${id}`, fd, true);
    if (res.success) {
      showNotification('Updated', res.message || 'Room updated.');
      panel.style.display = 'none';
      delete f.dataset.editId;
      const sp = btn?.querySelector('span') || btn;
      if (sp) sp.textContent = 'Add Room';
      f.onsubmit = null;
      loadAdminRooms();
    } else {
      showNotification('Error', res.error || 'Could not update.', true);
    }
  };
};


async function loadAdminReservations(statusFilter = '') {
  const tbody = document.querySelector('#reservations-body');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;color:var(--gray-mid);padding:2rem">Loading…</td></tr>';

  const url  = '/api/reservations' + (statusFilter && statusFilter !== 'all' ? `?status=${statusFilter}` : '');
  const rows = await apiFetch('GET', url);

  if (!Array.isArray(rows) || rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;color:var(--gray-mid);padding:2rem">No reservations found</td></tr>';
    return;
  }

  tbody.innerHTML = rows.map(r => `
    <tr>
      <td style="color:var(--gold)">#${String(r.id).padStart(3,'0')}</td>
      <td style="color:var(--white)">${r.guest_name}</td>
      <td>${r.email}</td>
      <td>${r.phone || '—'}</td>
      <td>${r.room_name || '—'}</td>
      <td>${r.checkin_date}</td>
      <td>${r.checkout_date}</td>
      <td>${r.num_guests}</td>
      <td>${(r.reservation_date || '').split(' ')[0]}</td>
      <td><span class="status-badge status-${(r.status||'').toLowerCase()}">${r.status}</span></td>
      <td>
        <div style="display:flex;gap:0.3rem;flex-wrap:wrap">
          ${r.status === 'Pending'   ? `<button class="btn-sm btn-sm-gold" style="padding:0.25rem 0.6rem;font-size:0.55rem" onclick="updateResStatus(${r.id},'Confirmed',this)">✓ Approve</button>` : ''}
          ${r.status === 'Confirmed' ? `<button class="btn-sm btn-sm-outline" style="padding:0.25rem 0.6rem;font-size:0.55rem" onclick="updateResStatus(${r.id},'Completed',this)">Done</button>` : ''}
          ${['Pending','Confirmed'].includes(r.status) ? `<button class="btn-sm" style="background:rgba(244,67,54,0.15);color:#F44336;border:none;padding:0.25rem 0.6rem;font-size:0.55rem" onclick="updateResStatus(${r.id},'Cancelled',this)">✕</button>` : ''}
        </div>
      </td>
    </tr>`).join('');
}

window.updateResStatus = async function(id, newStatus, btn) {
  const res = await apiFetch('PUT', `/api/reservations/${id}/status`, { status: newStatus });
  if (res.success) {
    showNotification('Updated', `Marked as ${newStatus}`);
    loadAdminReservations();
  } else {
    showNotification('Error', res.error || 'Could not update.', true);
  }
};


async function loadAdminGuests() {
  const tbody = document.querySelector('#guests-tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--gray-mid);padding:2rem">Loading…</td></tr>';
  const rows = await apiFetch('GET', '/api/guests');

  if (!Array.isArray(rows) || rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--gray-mid);padding:2rem">No guests registered yet</td></tr>';
    return;
  }

  tbody.innerHTML = rows.map((g, i) => `
    <tr>
      <td style="color:var(--gray-mid)">${String(i+1).padStart(3,'0')}</td>
      <td style="color:var(--white)">${g.name}</td>
      <td>${g.email}</td>
      <td>${g.phone || '—'}</td>
      <td>—</td>
      <td>${(g.created_at || '').split(' ')[0]}</td>
      <td>
        <div style="display:flex;gap:0.5rem">
          <button class="btn-sm btn-sm-outline">View</button>
          <button class="btn-sm" style="background:rgba(244,67,54,0.15);color:#F44336;border:none"
            onclick="deleteGuest(${g.id}, this)">Delete</button>
        </div>
      </td>
    </tr>`).join('');
}

window.deleteGuest = async function(id, btn) {
  if (!confirm('Permanently delete this guest account?')) return;
  const res = await apiFetch('DELETE', `/api/guests/${id}`);
  if (res.success) {
    btn.closest('tr').remove();
    showNotification('Deleted', 'Guest account removed.');
  } else {
    showNotification('Error', res.error || 'Could not delete.', true);
  }
};


async function loadAnalytics() {
  const data = await apiFetch('GET', '/api/analytics');
  if (!data || data.error) return;
  setText('.stat-revenue',   '₵' + (data.estimated_revenue || 0).toLocaleString());
  setText('.stat-bookings',  data.total_reservations);
  setText('.stat-occupancy', (data.occupancy_rate || 0) + '%');
  setText('.stat-guests',    data.total_guests);
  setText('.stat-rooms',     data.total_rooms);
}


// ── Utility ───────────────────────────────────────────────────────────
function setText(selector, value) {
  const el = document.querySelector(selector);
  if (el) el.textContent = value;
}
