// =====================
// ELITESTAY — main.js
// =====================

document.addEventListener('DOMContentLoaded', () => {

  // ── Custom Cursor ──────────────────────────────────────────────
  const cursor = document.querySelector('.cursor');
  const follower = document.querySelector('.cursor-follower');
  if (cursor && follower) {
    let mx = 0, my = 0, fx = 0, fy = 0;
    document.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      cursor.style.left = mx + 'px';
      cursor.style.top = my + 'px';
    });
    (function animFollower() {
      fx += (mx - fx) * 0.12;
      fy += (my - fy) * 0.12;
      follower.style.left = (fx - 18) + 'px';
      follower.style.top = (fy - 18) + 'px';
      requestAnimationFrame(animFollower);
    })();
    document.querySelectorAll('a, button, .room-card, .service-card').forEach(el => {
      el.addEventListener('mouseenter', () => cursor.classList.add('expanded'));
      el.addEventListener('mouseleave', () => cursor.classList.remove('expanded'));
    });
  }

  // ── Navbar ─────────────────────────────────────────────────────
  const nav = document.querySelector('nav');
  if (nav) {
    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 60);
    });
  }

  // ── Mobile Menu ────────────────────────────────────────────────
  const hamburger = document.querySelector('.hamburger');
  const mobileMenu = document.querySelector('.mobile-menu');
  const mobileClose = document.querySelector('.mobile-close');
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => mobileMenu.classList.add('open'));
    mobileClose?.addEventListener('click', () => mobileMenu.classList.remove('open'));
    mobileMenu.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => mobileMenu.classList.remove('open'));
    });
  }

  // ── Scroll Animations ──────────────────────────────────────────
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.fade-up, .why-item').forEach(el => observer.observe(el));

  // ── Counter Animation ──────────────────────────────────────────
  function animateCounter(el, target, suffix = '') {
    let start = 0;
    const dur = 2000;
    const step = (timestamp) => {
      if (!start) start = timestamp;
      const prog = Math.min((timestamp - start) / dur, 1);
      const eased = 1 - Math.pow(1 - prog, 3);
      el.textContent = Math.floor(eased * target) + suffix;
      if (prog < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const statObs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const nums = e.target.querySelectorAll('[data-count]');
        nums.forEach(n => {
          const target = parseInt(n.dataset.count);
          const suffix = n.dataset.suffix || '';
          animateCounter(n, target, suffix);
        });
        statObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.3 });

  document.querySelectorAll('.about-strip').forEach(el => statObs.observe(el));

  // ── Hero Canvas (Three.js Particles) ──────────────────────────
  const heroCanvas = document.getElementById('hero-canvas');
  if (heroCanvas && typeof THREE !== 'undefined') {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 50;

    const renderer = new THREE.WebGLRenderer({ canvas: heroCanvas, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Gold particles
    const geo = new THREE.BufferGeometry();
    const count = 1200;
    const pos = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * 200;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 200;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 100;
      vel.push({ x: (Math.random() - 0.5) * 0.02, y: (Math.random() - 0.5) * 0.02 });
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xC9A84C, size: 0.6, transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const particles = new THREE.Points(geo, mat);
    scene.add(particles);

    // Rotating torus
    const torusGeo = new THREE.TorusGeometry(18, 0.15, 8, 120);
    const torusMat = new THREE.MeshBasicMaterial({ color: 0xC9A84C, wireframe: true, opacity: 0.12, transparent: true });
    const torus = new THREE.Mesh(torusGeo, torusMat);
    scene.add(torus);

    const torusGeo2 = new THREE.TorusGeometry(12, 0.1, 8, 80);
    const torus2 = new THREE.Mesh(torusGeo2, new THREE.MeshBasicMaterial({ color: 0xC9A84C, wireframe: true, opacity: 0.08, transparent: true }));
    torus2.rotation.x = Math.PI / 2;
    scene.add(torus2);

    let mouseX = 0, mouseY = 0;
    document.addEventListener('mousemove', e => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    let t = 0;
    (function animate() {
      requestAnimationFrame(animate);
      t += 0.005;
      particles.rotation.y += 0.0008;
      particles.rotation.x += 0.0003;
      torus.rotation.y = t * 0.3 + mouseX * 0.5;
      torus.rotation.x = t * 0.1 + mouseY * 0.3;
      torus2.rotation.z = t * 0.2;
      torus2.rotation.y = mouseX * 0.4;
      camera.position.x += (mouseX * 8 - camera.position.x) * 0.02;
      camera.position.y += (-mouseY * 5 - camera.position.y) * 0.02;
      renderer.render(scene, camera);
    })();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // ── Why-Us Canvas ──────────────────────────────────────────────
  const whyCanvas = document.getElementById('why-canvas');
  if (whyCanvas && typeof THREE !== 'undefined') {
    const scene2 = new THREE.Scene();
    const cam2 = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
    cam2.position.z = 40;
    const r2 = new THREE.WebGLRenderer({ canvas: whyCanvas, alpha: true });
    r2.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const resize2 = () => {
      const w = whyCanvas.offsetWidth, h = whyCanvas.offsetHeight;
      cam2.aspect = w / h; cam2.updateProjectionMatrix();
      r2.setSize(w, h);
    };
    resize2();
    window.addEventListener('resize', resize2);

    // DNA helix style
    const helixGeo = new THREE.BufferGeometry();
    const hCount = 600;
    const hPos = new Float32Array(hCount * 3);
    for (let i = 0; i < hCount; i++) {
      const t2 = (i / hCount) * Math.PI * 8 - Math.PI * 4;
      hPos[i * 3]     = Math.cos(t2) * 12;
      hPos[i * 3 + 1] = t2 * 3.5;
      hPos[i * 3 + 2] = Math.sin(t2) * 12;
    }
    helixGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
    const helixMat = new THREE.PointsMaterial({ color: 0xC9A84C, size: 0.5, transparent: true, opacity: 0.6 });
    const helix = new THREE.Points(helixGeo, helixMat);
    scene2.add(helix);

    let t2 = 0;
    (function anim2() {
      requestAnimationFrame(anim2);
      t2 += 0.01;
      helix.rotation.y = t2 * 0.4;
      r2.render(scene2, cam2);
    })();
  }

  // ── Chat Widget — Real-time via localStorage bus ───────────────
  (function initGuestChat() {
    const chatBubble   = document.querySelector('.chat-bubble');
    const chatPanel    = document.querySelector('.chat-panel');
    const chatClose    = document.querySelector('.chat-close');
    const chatSend     = document.querySelector('.chat-send');
    const chatInput    = document.querySelector('.chat-input');
    const chatMessages = document.querySelector('.chat-messages');
    if (!chatBubble || !chatPanel) return;

    const MSG_KEY   = 'elitestay_chat_messages';
    const ADMIN_KEY = 'elitestay_admin_online';

    // Generate or retrieve stable guest session ID
    let sessionId = sessionStorage.getItem('elitestay_session_id');
    if (!sessionId) {
      sessionId = 'guest_' + Date.now() + '_' + Math.random().toString(36).slice(2,7);
      sessionStorage.setItem('elitestay_session_id', sessionId);
    }

    // Prompt for guest name once
    let guestName = sessionStorage.getItem('elitestay_guest_name');

    const nowTime = () => new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
    const todayStr = () => new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
    const isAdminOnline = () => {
      const t = parseInt(localStorage.getItem(ADMIN_KEY)||'0');
      return Date.now() - t < 8000; // admin pinged within 8s
    };

    function loadSession() {
      try {
        const all = JSON.parse(localStorage.getItem(MSG_KEY)||'{}');
        return all[sessionId] || null;
      } catch { return null; }
    }

    function saveMessage(msg) {
      try {
        const all = JSON.parse(localStorage.getItem(MSG_KEY)||'{}');
        if (!all[sessionId]) {
          all[sessionId] = { guestName: guestName || 'Guest', messages: [], created: Date.now() };
        }
        all[sessionId].messages.push(msg);
        all[sessionId].guestName = guestName || 'Guest';
        localStorage.setItem(MSG_KEY, JSON.stringify(all));
      } catch(e) { console.warn('Chat storage error', e); }
    }

    function renderChatMessages() {
      const session = loadSession();
      if (!session || !chatMessages) return;
      const msgs = session.messages || [];

      chatMessages.innerHTML = msgs.map(m => {
        const isAdmin = m.from === 'admin';
        const isSystem = m.isSystem;
        if (isSystem) {
          return `<div style="text-align:center;font-size:0.8rem;color:var(--gray-mid);font-style:italic;padding:0.5rem;border-top:1px solid rgba(201,168,76,0.1);margin-top:0.5rem">${m.text}</div>`;
        }
        return `<div class="chat-msg ${isAdmin ? 'chat-msg-in' : 'chat-msg-out'}">${m.text}</div>`;
      }).join('');

      // Add online status line
      const statusEl = document.querySelector('.chat-status-line');
      if (!statusEl) {
        const s = document.createElement('div');
        s.className = 'chat-status-line';
        s.style.cssText = 'font-family:var(--font-ui);font-size:0.55rem;letter-spacing:0.1em;text-align:center;padding:0.3rem;color:' + (isAdminOnline() ? '#4CAF50' : 'var(--gray-mid)');
        s.textContent = isAdminOnline() ? '● Concierge is online' : '○ We\'ll reply shortly';
        chatMessages.parentElement?.insertBefore(s, chatMessages);
      } else {
        statusEl.style.color = isAdminOnline() ? '#4CAF50' : 'var(--gray-mid)';
        statusEl.textContent = isAdminOnline() ? '● Concierge is online' : '○ We\'ll reply shortly';
      }

      chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function sendGuestMessage(text) {
      if (!text) return;
      if (!guestName) {
        guestName = 'Guest';
        sessionStorage.setItem('elitestay_guest_name', guestName);
      }
      saveMessage({ from:'guest', text, time:nowTime(), date:todayStr(), read:false });
      renderChatMessages();

      // Auto-reply if admin is offline
      if (!isAdminOnline()) {
        setTimeout(() => {
          saveMessage({
            from:'admin',
            text:'Thank you for your message. Our concierge team will respond shortly. For urgent assistance call +0536 361 453.',
            time:nowTime(), date:todayStr(), read:true,
          });
          renderChatMessages();
        }, 1500);
      }
    }

    // Open/close
    chatBubble.addEventListener('click', () => {
      const isOpen = chatPanel.classList.toggle('open');
      document.querySelector('.chat-badge')?.remove();
      if (isOpen) {
        // Show name prompt if first time
        if (!guestName && !loadSession()) {
          setTimeout(() => {
            if (chatMessages) {
              chatMessages.innerHTML = '<div class="chat-msg chat-msg-in">Welcome to Elitestay Hotel! 👋 How may our concierge assist you today?</div>';
            }
          }, 100);
        } else {
          renderChatMessages();
        }
      }
    });
    chatClose?.addEventListener('click', () => chatPanel.classList.remove('open'));

    // Send
    const doSend = () => {
      const val = chatInput?.value.trim();
      if (!val) return;
      chatInput.value = '';
      sendGuestMessage(val);
    };
    chatSend?.addEventListener('click', doSend);
    chatInput?.addEventListener('keydown', e => { if (e.key === 'Enter') doSend(); });

    // Poll for admin replies (every 2s)
    let lastKnownCount = 0;
    setInterval(() => {
      const session = loadSession();
      if (!session) return;
      const msgs = session.messages || [];
      if (msgs.length !== lastKnownCount) {
        lastKnownCount = msgs.length;
        renderChatMessages();
        // Show badge if panel is closed and last msg is from admin
        const last = msgs[msgs.length - 1];
        if (last && last.from === 'admin' && !chatPanel.classList.contains('open')) {
          let badge = document.querySelector('.chat-badge');
          if (!badge) {
            badge = document.createElement('span');
            badge.className = 'chat-badge';
            chatBubble.appendChild(badge);
          }
          badge.textContent = msgs.filter(m => m.from==='admin' && !m.guestSeen).length || '!';
        }
        // If closed chat that admin closed
        if (session.closed && chatPanel.classList.contains('open')) {
          renderChatMessages();
        }
      }
      // Update online status label
      renderChatMessages();
    }, 2000);

  })();

  // ── Room Filtering ─────────────────────────────────────────────
  const filterForm = document.querySelector('.filter-bar');
  if (filterForm) {
    const filterBtn = filterForm.querySelector('.filter-btn');
    filterBtn?.addEventListener('click', () => {
      const type = document.querySelector('#filter-type')?.value;
      const beds = document.querySelector('#filter-beds')?.value;
      document.querySelectorAll('.room-card').forEach(card => {
        const match =
          (!type || type === 'all' || card.dataset.type === type) &&
          (!beds || beds === 'all' || card.dataset.beds === beds);
        card.closest('.room-card-wrap').style.display = match ? '' : 'none';
      });
      showNotification('Rooms filtered', 'Showing matching rooms');
    });
  }

  // ── Favorites ─────────────────────────────────────────────────
  document.querySelectorAll('.fav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('active');
      const active = btn.classList.contains('active');
      btn.textContent = active ? '♥' : '♡';
      btn.style.color = active ? '#C9A84C' : '';
      showNotification(active ? 'Added to Favourites' : 'Removed from Favourites', '');
    });
  });

  // ── Compare Room Selection ─────────────────────────────────────
  document.querySelectorAll('.compare-check').forEach(cb => {
    cb.addEventListener('change', () => {
      const checked = document.querySelectorAll('.compare-check:checked');
      const compareLink = document.querySelector('.compare-float-btn');
      if (compareLink) {
        compareLink.style.display = checked.length >= 2 ? 'block' : 'none';
        compareLink.textContent = `Compare ${checked.length} Rooms →`;
      }
    });
  });

  // ── Reservation Form ───────────────────────────────────────────
  // ── Admin Room Add (image preview only — submit handled by api.js) ──
  const addRoomForm = document.querySelector('#add-room-form');
  if (addRoomForm) {
    const imgInput = addRoomForm.querySelector('[type="file"]');
    imgInput?.addEventListener('change', () => {
      const preview = document.querySelector('#img-preview');
      if (preview && imgInput.files[0]) {
        preview.src = URL.createObjectURL(imgInput.files[0]);
        preview.style.display = 'block';
      }
    });
  }

  // ── Reservation Status Toggle (Admin) ─────────────────────────
  document.querySelectorAll('.status-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const row = btn.closest('tr');
      const badge = row?.querySelector('.status-badge');
      const current = badge?.dataset.status;
      const next = { pending: 'confirmed', confirmed: 'completed', completed: 'completed' };
      if (badge && next[current]) {
        badge.dataset.status = next[current];
        badge.className = `status-badge status-${next[current]}`;
        badge.textContent = next[current].charAt(0).toUpperCase() + next[current].slice(1);
        showNotification('Status Updated', `Reservation marked as ${next[current]}`);
      }
    });
  });

  // ── Chart Bars Animate ─────────────────────────────────────────
  const barObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.querySelectorAll('.chart-bar-fill').forEach(bar => {
          bar.style.width = bar.dataset.width || '0%';
        });
        barObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.3 });
  document.querySelectorAll('.chart-bar-wrap').forEach(el => {
    el.querySelectorAll('.chart-bar-fill').forEach(bar => { bar.style.width = '0%'; });
    barObs.observe(el);
  });

  // ── Notification ───────────────────────────────────────────────
  window.showNotification = function(title, msg, isError = false) {
    let n = document.querySelector('.notification');
    if (!n) {
      n = document.createElement('div');
      n.className = 'notification';
      document.body.appendChild(n);
    }
    n.style.borderColor = isError ? '#F44336' : 'var(--gold)';
    n.innerHTML = `
      <div class="notification-title" style="color:${isError ? '#F44336' : 'var(--gold)'}">${title}</div>
      ${msg ? `<div class="notification-msg">${msg}</div>` : ''}
    `;
    n.classList.add('show');
    setTimeout(() => n.classList.remove('show'), 3500);
  };

  // ── Smooth fade-up trigger ─────────────────────────────────────
  document.querySelectorAll('.fade-up').forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 0.1 + 's';
  });

});
