/* ============================================
   SAASIFY - SHARED FRONTEND RUNTIME
   Theme, CSRF + Cookie API Client, Shell, State
   ============================================ */

(function () {
  const saved = localStorage.getItem('saasify_theme') || 'system';
  const dark =
    saved === 'dark' ||
    (saved === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
})();

const SaaSify = (function () {
  const SUBS_KEY = 'saasify_subscriptions_v1';
  const USER_CACHE_KEY = 'saasify_user_cache';

  const DEFAULT_SUBSCRIPTIONS = [
    { id: '1', name: 'Netflix', price: 15.99, renewalDate: new Date().toISOString().slice(0, 10), status: 'active', category: 'Entertainment', description: 'Streaming service' },
    { id: '2', name: 'Spotify', price: 9.99, renewalDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10), status: 'paused', category: 'Entertainment', description: 'Music streaming' },
    { id: '3', name: 'Adobe CC', price: 52.99, renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10), status: 'active', category: 'Work', description: 'Creative Cloud' },
    { id: '4', name: 'GitHub', price: 4.00, renewalDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10), status: 'active', category: 'Work', description: 'Code hosting' },
    { id: '5', name: 'Dropbox', price: 11.99, renewalDate: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10), status: 'active', category: 'Tools', description: 'Cloud storage' }
  ];

  const ICONS = {
    sparkles: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>`,
    dashboard: `<rect x="3" y="3" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="3" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="14" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3" y="14" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="2"/>`,
    analytics: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M18 20V10M12 20V4M6 20v-6"/>`,
    bell: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>`,
    billing: `<rect x="2" y="5" width="20" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path stroke="currentColor" stroke-width="2" d="M2 10h20"/>`,
    user: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="2"/>`,
    settings: `<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>`,
    home: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>`,
    logout: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>`,
    theme: `<path fill="currentColor" d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 0 1-4.4 2.26a5.4 5.4 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1"/>`,
    check: `<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M20 6L9 17l-5-5"/>`,
    arrow: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M12 5l7 7-7 7"/>`,
    plus: `<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M12 5v14M5 12h14"/>`,
    shield: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>`,
    zap: `<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`,
    trend: `<polyline points="23 6 13.5 15.5 8.5 10.5 1 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    eye: `<path fill="none" stroke="currentColor" stroke-width="2" d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/>`,
    close: `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M18 6L6 18M6 6l12 12"/>`
  };

  function icon(name, size = 18) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.sparkles}</svg>`;
  }

  function escapeHtml(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getApiOrigin() {
    const custom = localStorage.getItem('saasify_api_url');
    if (custom) return custom.replace(/\/+$/, '');
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      return window.location.origin;
    }
    return 'http://localhost:3000';
  }

  async function fetchCsrfToken() {
    const res = await fetch(`${getApiOrigin()}/api/csrf/token`, {
      method: 'GET',
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to get CSRF token');
    const data = await res.json();
    return data.csrfToken;
  }

  async function request(method, path, body, csrfToken) {
    const headers = { 'Content-Type': 'application/json' };
    if (csrfToken) headers['x-csrf-token'] = csrfToken;

    const res = await fetch(`${getApiOrigin()}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined
    });

    if (res.status === 204) return null;
    const text = await res.text();
    let parsed = null;
    try { parsed = text ? JSON.parse(text) : null; } catch { parsed = { message: text }; }
    if (!res.ok) {
      throw new Error((parsed && parsed.message) || `Request failed (${res.status})`);
    }
    return parsed;
  }

  function toggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('saasify_theme', isDark ? 'dark' : 'light');
  }

  function toast(msg, type = 'info') {
    let stack = document.getElementById('saasify-toasts');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'saasify-toasts';
      stack.className = 'toast-stack';
      document.body.appendChild(stack);
    }
    const el = document.createElement('div');
    el.className = `toast-item ${type}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function getCachedUser() {
    try {
      const raw = localStorage.getItem(USER_CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function setCachedUser(user) {
    if (user) localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_CACHE_KEY);
  }

  async function loadCurrentUser() {
    try {
      const data = await request('GET', '/api/profile/me');
      if (data && data.user) {
        setCachedUser(data.user);
        return data.user;
      }
    } catch {
      // Guest / offline preview
    }
    return getCachedUser();
  }

  async function logout() {
    try {
      await request('POST', '/api/auth/logout', {});
    } catch {
      // Ignore network errors on logout
    }
    setCachedUser(null);
    window.location.href = 'login.html';
  }

  function getSubscriptions() {
    try {
      const raw = localStorage.getItem(SUBS_KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* fallback */ }
    localStorage.setItem(SUBS_KEY, JSON.stringify(DEFAULT_SUBSCRIPTIONS));
    return [...DEFAULT_SUBSCRIPTIONS];
  }

  function saveSubscriptions(list) {
    localStorage.setItem(SUBS_KEY, JSON.stringify(list));
  }

  function renderPublicNavbar(mountId = 'public-navbar') {
    const el = document.getElementById(mountId);
    if (!el) return;
    el.innerHTML = `
      <header class="public-header">
        <nav class="public-nav">
          <a href="index.html" class="brand">
            <span class="brand-badge">${icon('sparkles', 20)}</span>
            <span>SaaSify</span>
          </a>
          <div class="nav-links">
            <a href="index.html#features" class="nav-link">Features</a>
            <a href="index.html#pricing" class="nav-link">Pricing</a>
            <a href="dashboard.html" class="nav-link">Dashboard</a>
            <a href="login.html" class="nav-link">Sign In</a>
            <a href="signup.html" class="btn btn-primary btn-sm">Get Started</a>
            <button type="button" class="btn btn-secondary btn-sm" id="pub-theme-btn" title="Toggle Theme">${icon('theme', 16)}</button>
          </div>
        </nav>
      </header>
    `;
    document.getElementById('pub-theme-btn')?.addEventListener('click', toggleTheme);
  }

  function renderDashboardShell(activeId) {
    const sidebar = document.getElementById('dash-sidebar');
    const topbar = document.getElementById('dash-topbar');
    const user = getCachedUser();

    const sections = [
      {
        title: 'Main',
        items: [
          { id: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: 'dashboard' },
          { id: 'analytics', label: 'Analytics', href: 'analytics.html', icon: 'analytics' }
        ]
      },
      {
        title: 'Management',
        items: [
          { id: 'notifications', label: 'Notifications', href: 'notifications.html', icon: 'bell', badge: '2' },
          { id: 'billing', label: 'Billing & Payments', href: 'billing.html', icon: 'billing' }
        ]
      },
      {
        title: 'Account',
        items: [
          { id: 'profile', label: 'Profile', href: 'profile.html', icon: 'user' },
          { id: 'settings', label: 'Settings', href: 'settings.html', icon: 'settings' }
        ]
      }
    ];

    if (sidebar) {
      sidebar.innerHTML = `
        <div class="dash-sidebar-head">
          <a href="dashboard.html" class="brand">
            <span class="brand-badge">${icon('sparkles', 18)}</span>
            <div class="hide-collapsed">
              <div style="font-size:1.1rem; line-height:1.1;">SaaSify</div>
              <div style="font-size:0.74rem; color:var(--fg-muted); font-weight:500;">Dashboard</div>
            </div>
          </a>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-collapse-sidebar" title="Toggle sidebar">⇄</button>
        </div>
        <div class="dash-nav">
          ${sections.map((s) => `
            <div class="dash-nav-section">
              <div class="dash-nav-title hide-collapsed">${s.title}</div>
              ${s.items.map((it) => `
                <a href="${it.href}" class="dash-nav-link ${it.id === activeId ? 'active' : ''}" title="${it.label}">
                  <span class="dash-nav-left">${icon(it.icon, 18)}<span class="hide-collapsed">${it.label}</span></span>
                  ${it.badge ? `<span class="badge badge-danger hide-collapsed">${it.badge}</span>` : ''}
                </a>
              `).join('')}
            </div>
          `).join('')}
        </div>
        <div class="dash-sidebar-foot">
          <a href="index.html" class="dash-nav-link">
            <span class="dash-nav-left">${icon('home', 18)}<span class="hide-collapsed">Back to Home</span></span>
          </a>
          <button type="button" class="dash-nav-link" id="btn-dash-logout" style="border:none; background:transparent; color:var(--danger); cursor:pointer; width:100%;">
            <span class="dash-nav-left">${icon('logout', 18)}<span class="hide-collapsed">Logout</span></span>
          </button>
        </div>
      `;

      document.getElementById('btn-collapse-sidebar')?.addEventListener('click', () => {
        sidebar.classList.toggle('collapsed');
      });
      document.getElementById('btn-dash-logout')?.addEventListener('click', logout);
    }

    if (topbar) {
      topbar.innerHTML = `
        <div style="font-weight:700; font-size:1.05rem;">SaaSify Subscription Manager</div>
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <span id="topbar-user-name" style="font-size:0.86rem; color:var(--fg-muted);">
            ${escapeHtml(user ? `${user.name} (${user.role})` : 'Guest Preview')}
          </span>
          <button type="button" class="btn btn-secondary btn-sm" id="dash-theme-btn" title="Toggle Theme">${icon('theme', 16)}</button>
          <a href="profile.html" class="btn btn-secondary btn-sm">${icon('user', 16)}</a>
        </div>
      `;
      document.getElementById('dash-theme-btn')?.addEventListener('click', toggleTheme);

      loadCurrentUser().then((u) => {
        const nameEl = document.getElementById('topbar-user-name');
        if (nameEl && u) nameEl.textContent = `${u.name} (${u.role})`;
      });
    }
  }

  return {
    icon,
    escapeHtml,
    getApiOrigin,
    fetchCsrfToken,
    get: (p) => request('GET', p),
    post: (p, b, csrf) => request('POST', p, b, csrf),
    put: (p, b, csrf) => request('PUT', p, b, csrf),
    del: (p, b, csrf) => request('DELETE', p, b, csrf),
    toggleTheme,
    toast,
    getCachedUser,
    setCachedUser,
    loadCurrentUser,
    logout,
    getSubscriptions,
    saveSubscriptions,
    renderPublicNavbar,
    renderDashboardShell
  };
})();
