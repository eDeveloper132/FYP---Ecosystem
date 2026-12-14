/* ============================================
   LEAVEFLOW - SHARED FRONTEND RUNTIME
   JWT Auth, API Client, Role-Aware Shell, Helpers
   ============================================ */

(function () {
  const saved = localStorage.getItem('leave_theme') || 'system';
  const dark =
    saved === 'dark' ||
    (saved === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
})();

const LeaveApp = (function () {
  const TOKEN_KEY = 'leave_token';
  const USER_KEY = 'leave_user';
  const THEME_KEY = 'leave_theme';

  const ICONS = {
    calendar: `<rect x="3" y="4" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><line x1="16" y1="2" x2="16" y2="6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="8" y1="2" x2="8" y2="6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" stroke-width="2"/>`,
    dashboard: `<rect x="3" y="3" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="3" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="14" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3" y="14" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="2"/>`,
    fileText: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8" fill="none" stroke="currentColor" stroke-width="2"/><line x1="16" y1="13" x2="8" y2="13" stroke="currentColor" stroke-width="2"/><line x1="16" y1="17" x2="8" y2="17" stroke="currentColor" stroke-width="2"/>`,
    checkCircle: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    users: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>`,
    layers: `<polygon points="12 2 2 7 12 12 22 7 12 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><polyline points="2 17 12 22 22 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><polyline points="2 12 12 17 22 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`,
    chart: `<line x1="18" y1="20" x2="18" y2="10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="12" y1="20" x2="12" y2="4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="6" y1="20" x2="6" y2="14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
    user: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="2"/>`,
    logout: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>`,
    theme: `<path fill="currentColor" d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 0 1-4.4 2.26a5.4 5.4 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1"/>`,
    menu: `<line x1="3" y1="6" x2="21" y2="6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="3" y1="12" x2="21" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="3" y1="18" x2="21" y2="18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
    plus: `<line x1="12" y1="5" x2="12" y2="19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
    close: `<line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
    download: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="12" y1="15" x2="12" y2="3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
    home: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>`
  };

  function icon(name, size) {
    const s = size || 18;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.calendar}</svg>`;
  }

  function escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getApiOrigin() {
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      return window.location.origin;
    }
    return 'http://localhost:3000';
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveSession(token, user) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function toggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  }

  function toast(message, type) {
    let container = document.getElementById('leave-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'leave-toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const el = document.createElement('div');
    el.className = `toast toast-${type || 'info'}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3600);
  }

  async function api(method, path, body, options) {
    const opts = options || {};
    const headers = { Accept: 'application/json' };
    if (body !== undefined && body !== null) {
      headers['Content-Type'] = 'application/json';
    }
    const token = getToken();
    if (token && !opts.noAuth) {
      headers.Authorization = `Bearer ${token}`;
    }

    const url = `${getApiOrigin()}/api/leave${path.startsWith('/') ? path : '/' + path}`;
    const res = await fetch(url, {
      method,
      headers,
      body: body !== undefined && body !== null ? JSON.stringify(body) : undefined
    });

    let payload = null;
    try {
      payload = await res.json();
    } catch {
      payload = { success: false, message: `HTTP ${res.status}` };
    }

    if (res.status === 401 && !opts.skipAuthRedirect) {
      clearSession();
      window.location.href = '/leave/login.html?expired=1';
      throw new Error(payload?.message || 'Session expired. Please sign in again.');
    }

    if (!res.ok) {
      const err = new Error(payload?.message || `Request failed (${res.status})`);
      err.status = res.status;
      err.errors = payload?.errors || null;
      err.payload = payload;
      throw err;
    }

    return payload;
  }

  function extractErrorText(err) {
    if (!err) return 'Something went wrong.';
    if (err.errors && typeof err.errors === 'object') {
      const firstKey = Object.keys(err.errors)[0];
      if (firstKey && Array.isArray(err.errors[firstKey]) && err.errors[firstKey][0]) {
        return err.errors[firstKey][0];
      }
    }
    return err.message || 'Request failed.';
  }

  async function requireAuth(options) {
    const opts = options || {};
    const token = getToken();
    if (!token) {
      window.location.href = '/leave/login.html';
      return null;
    }
    try {
      const res = await api('GET', '/me');
      const user = res?.data?.user;
      if (!user) {
        clearSession();
        window.location.href = '/leave/login.html';
        return null;
      }
      saveSession(token, user);
      if (opts.adminOnly && user.role !== 'admin') {
        toast('Admin privileges are required to view that page.', 'warning');
        window.location.href = '/leave/dashboard.html';
        return null;
      }
      return user;
    } catch {
      return null;
    }
  }

  async function logout() {
    try {
      await api('POST', '/logout', null, { skipAuthRedirect: true });
    } catch {
      // Ignore network/revocation errors on logout
    }
    clearSession();
    window.location.href = '/leave/login.html';
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric', timeZone: 'UTC' });
  }

  function toIsoDate(iso) {
    if (!iso) return '';
    return String(iso).slice(0, 10);
  }

  function todayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function calculateWorkingDays(startStr, endStr) {
    if (!startStr || !endStr) return 0;
    const [sy, sm, sd] = startStr.split('-').map(Number);
    const [ey, em, ed] = endStr.split('-').map(Number);
    if (!sy || !sm || !sd || !ey || !em || !ed) return 0;
    const cur = new Date(Date.UTC(sy, sm - 1, sd));
    const end = new Date(Date.UTC(ey, em - 1, ed));
    if (cur > end) return 0;
    let count = 0;
    while (cur <= end) {
      const day = cur.getUTCDay();
      if (day !== 0 && day !== 6) count += 1;
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    return count;
  }

  function statusBadge(status) {
    const s = String(status || 'pending').toLowerCase();
    const cls = s === 'approved' ? 'badge-approved' : s === 'rejected' ? 'badge-rejected' : 'badge-pending';
    return `<span class="badge ${cls}">${escapeHtml(s)}</span>`;
  }

  function initials(name) {
    return String(name || 'U')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] || '')
      .join('')
      .toUpperCase() || 'U';
  }

  function renderShell(config) {
    const user = config.user || getUser();
    const isAdmin = user && user.role === 'admin';
    const active = config.active || 'dashboard';

    const coreLinks = [
      { id: 'dashboard', href: '/leave/dashboard.html', label: 'Dashboard', icon: 'dashboard' },
      { id: 'requests', href: '/leave/requests.html', label: isAdmin ? 'All Leave Requests' : 'My Leave Requests', icon: 'fileText' },
      { id: 'leave-types', href: '/leave/leave-types.html', label: 'Leave Types', icon: 'layers' },
      { id: 'profile', href: '/leave/profile.html', label: 'My Profile', icon: 'user' }
    ];

    const adminLinks = [
      { id: 'approvals', href: '/leave/approvals.html', label: 'Approval Queue', icon: 'checkCircle', badgeId: 'nav-pending-badge' },
      { id: 'employees', href: '/leave/employees.html', label: 'Employees', icon: 'users' },
      { id: 'reports', href: '/leave/reports.html', label: 'Reports & Analytics', icon: 'chart' }
    ];

    const renderNavItems = (items) =>
      items
        .map(
          (item) => `
          <a class="nav-link ${active === item.id ? 'active' : ''}" href="${item.href}">
            ${icon(item.icon, 18)}
            <span>${escapeHtml(item.label)}</span>
            ${item.badgeId ? `<span class="nav-pill hidden" id="${item.badgeId}">0</span>` : ''}
          </a>`
        )
        .join('');

    const sidebarEl = document.getElementById('app-sidebar');
    if (sidebarEl) {
      sidebarEl.innerHTML = `
        <div class="sidebar-header">
          <a href="/leave/dashboard.html" class="brand">
            <span class="brand-mark">${icon('calendar', 18)}</span>
            <span>LeaveFlow</span>
          </a>
          <button class="btn btn-ghost btn-icon mobile-menu-btn" id="close-sidebar-btn" aria-label="Close menu">${icon('close', 18)}</button>
        </div>
        <nav class="sidebar-nav">
          <div class="nav-section-label">Workspace</div>
          ${renderNavItems(coreLinks)}
          ${
            isAdmin
              ? `<div class="nav-section-label">Administration</div>${renderNavItems(adminLinks)}`
              : ''
          }
          <div class="nav-section-label">Ecosystem</div>
          <a class="nav-link" href="/leave/index.html">${icon('home', 18)}<span>Leave Portal Home</span></a>
          <a class="nav-link" href="/">${icon('layers', 18)}<span>MedicPOS</span></a>
          <a class="nav-link" href="/saasify/">${icon('chart', 18)}<span>SaaSify</span></a>
        </nav>
        <div class="sidebar-footer">
          ${
            user
              ? `<div class="user-chip">
                  <div class="avatar">${escapeHtml(initials(user.name))}</div>
                  <div class="user-chip-info">
                    <div class="user-chip-name">${escapeHtml(user.name)}</div>
                    <div class="user-chip-role">${escapeHtml(user.role)}${user.department ? ' · ' + escapeHtml(user.department) : ''}</div>
                  </div>
                </div>`
              : ''
          }
          <button class="btn btn-outline btn-sm" id="sidebar-logout-btn" style="width:100%;">
            ${icon('logout', 15)}<span>Sign Out</span>
          </button>
        </div>
      `;
    }

    const topbarEl = document.getElementById('app-topbar');
    if (topbarEl) {
      topbarEl.innerHTML = `
        <div class="topbar-left">
          <button class="btn btn-outline btn-icon mobile-menu-btn" id="open-sidebar-btn" aria-label="Open menu">${icon('menu', 18)}</button>
          <div>
            <div class="topbar-title">${escapeHtml(config.title || 'LeaveFlow')}</div>
            ${config.subtitle ? `<div class="topbar-sub">${escapeHtml(config.subtitle)}</div>` : ''}
          </div>
        </div>
        <div class="topbar-actions">
          <div id="topbar-extra-actions"></div>
          <button class="btn btn-outline btn-icon" id="theme-toggle-btn" title="Toggle theme" aria-label="Toggle theme">${icon('theme', 17)}</button>
        </div>
      `;
    }

    const overlay = document.getElementById('sidebar-overlay');
    const openBtn = document.getElementById('open-sidebar-btn');
    const closeBtn = document.getElementById('close-sidebar-btn');
    const closeMenu = () => {
      sidebarEl?.classList.remove('open');
      overlay?.classList.remove('open');
    };
    openBtn?.addEventListener('click', () => {
      sidebarEl?.classList.add('open');
      overlay?.classList.add('open');
    });
    closeBtn?.addEventListener('click', closeMenu);
    overlay?.addEventListener('click', closeMenu);
    document.getElementById('theme-toggle-btn')?.addEventListener('click', toggleTheme);
    document.getElementById('sidebar-logout-btn')?.addEventListener('click', logout);

    if (isAdmin) {
      api('GET', '/admin/leave-requests/pending', null, { skipAuthRedirect: true })
        .then((res) => {
          const count = res?.data?.total || 0;
          const badge = document.getElementById('nav-pending-badge');
          if (badge && count > 0) {
            badge.textContent = String(count);
            badge.classList.remove('hidden');
          }
        })
        .catch(() => {});
    }
  }

  return {
    icon,
    escapeHtml,
    getToken,
    getUser,
    saveSession,
    clearSession,
    toggleTheme,
    toast,
    api,
    extractErrorText,
    requireAuth,
    logout,
    formatDate,
    toIsoDate,
    todayIso,
    calculateWorkingDays,
    statusBadge,
    initials,
    renderShell
  };
})();
