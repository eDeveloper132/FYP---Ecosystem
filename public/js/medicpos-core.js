/* ============================================
   MEDICAL STORE POS - SHARED FRONTEND RUNTIME
   Theme, SVG Icons, Shell Navigation, API & Auth
   ============================================ */

(function () {
  // Apply saved theme immediately to avoid FOUC
  const savedTheme = localStorage.getItem('theme_preference') || 'system';
  const effectiveTheme =
    savedTheme === 'system'
      ? window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : savedTheme;
  document.documentElement.classList.remove('light-theme', 'dark-theme');
  document.documentElement.classList.add(effectiveTheme + '-theme');
})();

const MedicPOS = (function () {
  const TOKEN_KEY = 'auth_token';
  const USER_KEY = 'user_data';

  const ICONS = {
    billing: {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M10 20h4c3.771 0 5.657 0 6.828-1.172S22 15.771 22 12c0-.442-.002-1.608-.004-2H2c-.002.392 0 1.558 0 2c0 3.771 0 5.657 1.171 6.828S6.23 20 10 20" opacity="0.5"/><path fill="currentColor" d="M9.995 4h4.01c3.781 0 5.672 0 6.846 1.116c.846.803 1.083 1.96 1.149 3.884v1H2V9c.066-1.925.303-3.08 1.149-3.884C4.323 4 6.214 4 9.995 4M12.5 15.25a.75.75 0 0 0 0 1.5H14a.75.75 0 0 0 0-1.5zm-6.5 0a.75.75 0 0 0 0 1.5h4a.75.75 0 0 0 0-1.5z"/>`
    },
    inventory: {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M18 2a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm-7.5 10h-2A1.5 1.5 0 0 0 7 13.5v2A1.5 1.5 0 0 0 8.5 17h2a1.5 1.5 0 0 0 1.5-1.5v-2a1.5 1.5 0 0 0-1.5-1.5m5.5 1.5h-2a1 1 0 0 0 0 2h2a1 1 0 0 0 0-2m-5.866-6.737L8.72 8.177l-.354-.354a1 1 0 1 0-1.414 1.414l.884.884a1.25 1.25 0 0 0 1.768 0l1.944-1.944a1 1 0 0 0-1.414-1.414M16 8h-2a1 1 0 0 0 0 2h2a1 1 0 0 0 0-2"/>`
    },
    medicines: {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M19 7h-3V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2m-9-2h4v2h-4zm5 10h-2v2h-2v-2H9v-2h2v-2h2v2h2z"/>`
    },
    returns: {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M19 7v4H5.83l3.58-3.59L8 6l-6 6 6 6 1.41-1.41L5.83 13H21V7z"/>`
    },
    reports: {
      viewBox: '0 0 20 20',
      content: `<path fill="currentColor" fill-rule="evenodd" d="M6 2a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7.414A2 2 0 0 0 15.414 6L12 2.586A2 2 0 0 0 10.586 2zm2 10a1 1 0 1 0-2 0v3a1 1 0 1 0 2 0zm2-3a1 1 0 0 1 1 1v5a1 1 0 1 1-2 0v-5a1 1 0 0 1 1-1m4-1a1 1 0 1 0-2 0v7a1 1 0 1 0 2 0z" clip-rule="evenodd"/>`
    },
    'purchase-history': {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" fill-rule="evenodd" d="M4.929 17.657a1 1 0 0 0 0 1.414c3.905 3.905 10.237 3.905 14.142 0s3.905-10.237 0-14.142s-10.237-3.905-14.142 0A9.96 9.96 0 0 0 2.049 11H1a1 1 0 0 0-.707 1.707l2 2a1 1 0 0 0 1.415 0l2-2A1 1 0 0 0 5 11h-.938a8 8 0 1 1 2.28 6.657a1 1 0 0 0-1.413 0M10 8a1 1 0 1 1 2 0v4h4a1 1 0 1 1 0 2h-5a1 1 0 0 1-1-1z" clip-rule="evenodd"/>`
    },
    'user-activity': {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M6.962 2.421c1.276-.171 2.908-.171 4.981-.171h.114c2.073 0 3.705 0 4.98.171c1.31.176 2.354.545 3.175 1.367c.822.821 1.19 1.866 1.367 3.174c.171 1.276.171 2.908.171 4.981v.114c0 2.073 0 3.705-.171 4.98c-.176 1.31-.545 2.354-1.367 3.175c-.821.822-1.866 1.19-3.174 1.367c-1.276.171-2.908.171-4.981.171h-.114c-2.073 0-3.705 0-4.98-.171c-1.31-.176-2.354-.545-3.175-1.367c-.822-.821-1.19-1.866-1.367-3.174c-.171-1.276-.171-2.908-.171-4.981v-.114c0-2.073 0-3.705.171-4.98c.176-1.31.545-2.354 1.367-3.175c.821-.822 1.866-1.19 3.174-1.367m4.773 4.432a.75.75 0 0 0-1.431-.132L8.492 11.25H7a.75.75 0 0 0 0 1.5h2a.75.75 0 0 0 .696-.472l1.063-2.657l1.506 7.526a.75.75 0 0 0 1.431.132l1.812-4.529H17a.75.75 0 0 0 0-1.5h-2a.75.75 0 0 0-.696.471L13.24 14.38z"/>`
    },
    'login-history': {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M7 15q-1.25 0-2.125-.875T4 12t.875-2.125T7 9t2.125.875T10 12t-.875 2.125T7 15m0 3q1.925 0 3.475-1.1T12.65 14H13l1.3 1.3q.15.15.325.212t.375.063t.375-.062t.325-.213L17 14l1.75 1.375q.15.125.338.187t.387.038t.363-.112t.287-.238l2.25-2.575q.125-.15.188-.325t.062-.375t-.075-.362t-.2-.288L21.325 10.3q-.15-.15-.337-.225T20.6 10h-7.95q-.6-1.7-2.113-2.85T7 6Q4.5 6 2.75 7.75T1 12t1.75 4.25T7 18"/>`
    },
    'user-management': {
      viewBox: '0 0 16 16',
      content: `<path fill="currentColor" d="M7 14s-1 0-1-1s1-4 5-4s5 3 5 4s-1 1-1 1zm4-6a3 3 0 1 0 0-6a3 3 0 0 0 0 6m-5.784 6A2.24 2.24 0 0 1 5 13c0-1.355.68-2.75 1.936-3.72A6.3 6.3 0 0 0 5 9c-4 0-5 3-5 4s1 1 1 1zM4.5 8a2.5 2.5 0 1 0 0-5a2.5 2.5 0 0 0 0 5"/>`
    },
    user: {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" fill-rule="evenodd" d="M8 7a4 4 0 1 1 8 0a4 4 0 0 1-8 0m0 6a5 5 0 0 0-5 5a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3a5 5 0 0 0-5-5z" clip-rule="evenodd"/>`
    },
    logout: {
      viewBox: '0 0 14 14',
      content: `<path fill="currentColor" fill-rule="evenodd" d="M0 1.5A1.5 1.5 0 0 1 1.5 0h7A1.5 1.5 0 0 1 10 1.5v1.939a2 2 0 0 0-.734 1.311H5.75a2.25 2.25 0 1 0 0 4.5h3.516A2 2 0 0 0 10 10.561V12.5A1.5 1.5 0 0 1 8.5 14h-7A1.5 1.5 0 0 1 0 12.5zm10.963 2.807A.75.75 0 0 0 10.5 5v1H5.75a1 1 0 0 0 0 2h4.75v1a.75.75 0 0 0 1.28.53l2-2a.75.75 0 0 0 0-1.06l-2-2a.75.75 0 0 0-.817-.163" clip-rule="evenodd"/>`
    },
    search: {
      viewBox: '0 0 24 24',
      content: `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="m21 21l-4.343-4.343m0 0A8 8 0 1 0 5.343 5.343a8 8 0 0 0 11.314 11.314"/>`
    },
    warning: {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>`
    },
    success: {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>`
    },
    error: {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>`
    },
    cash: {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/>`
    },
    refresh: {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/>`
    },
    barcode: {
      viewBox: '0 0 24 24',
      content: `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" d="M6 13s1.8-2 6-2s6 2 6 2m4 1c0 3.771 0 5.657-1.172 6.828S17.771 22 14 22m-4 0c-3.771 0-5.657 0-6.828-1.172S2 17.771 2 14m8-12C6.229 2 4.343 2 3.172 3.172S2 6.229 2 10m12-8c3.771 0 5.657 0 6.828 1.172S22 6.229 22 10"/>`
    },
    eye: {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5M12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5s5 2.24 5 5s-2.24 5-5 5m0-8a3 3 0 1 0 0 6a3 3 0 0 0 0-6"/>`
    },
    'eye-off': {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M12 7c2.76 0 5 2.24 5 5c0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75c-1.73-4.39-6-7.5-11-7.5c-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7M2 4.27l2.28 2.28l.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5c1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22L21 20.73L3.27 3z"/>`
    },
    theme: {
      viewBox: '0 0 24 24',
      content: `<path fill="currentColor" d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26a5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1"/>`
    }
  };

  const NAV_ITEMS = [
    { id: 'billing', label: 'Billing', href: 'billing.html', icon: 'billing' },
    { id: 'inventory', label: 'Inventory', href: 'inventory.html', icon: 'inventory' },
    { id: 'medicines', label: 'Medicines', href: 'medicines.html', icon: 'medicines' },
    { id: 'returns', label: 'Returns', href: 'returns.html', icon: 'returns' },
    { id: 'reports', label: 'Reports', href: 'reports.html', icon: 'reports' },
    { id: 'purchase-history', label: 'Purchase History', href: 'purchase-history.html', icon: 'purchase-history' },
    { id: 'user-activity', label: 'User Activity', href: 'user-activity.html', icon: 'user-activity' },
    { id: 'login-history', label: 'Login History', href: 'login-history.html', icon: 'login-history' },
    { id: 'user-management', label: 'User Management', href: 'user-management.html', icon: 'user-management' }
  ];

  function icon(name, size = 20) {
    const def = ICONS[name] || ICONS.billing;
    return `<svg width="${size}" height="${size}" viewBox="${def.viewBox}" aria-hidden="true">${def.content}</svg>`;
  }

  function getApiBase() {
    const custom = localStorage.getItem('medicpos_api_url');
    if (custom) return custom.replace(/\/+$/, '');
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      return `${window.location.origin}/api`;
    }
    return 'http://localhost:3000/api';
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setSession(authResponse) {
    localStorage.setItem(TOKEN_KEY, authResponse.token);
    const user = {
      id: authResponse.userId,
      username: authResponse.username,
      email: authResponse.email || '',
      fullName: authResponse.fullName || authResponse.username,
      role: authResponse.role,
      active: true
    };
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return user;
  }

  async function logout() {
    try {
      if (getToken()) {
        await apiRequest('POST', '/auth/logout', {});
      }
    } catch {
      // Always clear local session even if backend is offline
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    window.location.href = 'login.html';
  }

  async function apiRequest(method, endpoint, body) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${getApiBase()}${endpoint}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });

    if (res.status === 204) return null;
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }

    if (!res.ok) {
      const msg =
        (data && (data.message || data.error)) ||
        `Request failed (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  const api = {
    get: (ep) => apiRequest('GET', ep),
    post: (ep, body) => apiRequest('POST', ep, body),
    put: (ep, body) => apiRequest('PUT', ep, body),
    delete: (ep) => apiRequest('DELETE', ep)
  };

  function toggleTheme() {
    const isDark = document.documentElement.classList.contains('dark-theme');
    const next = isDark ? 'light' : 'dark';
    document.documentElement.classList.remove('light-theme', 'dark-theme');
    document.documentElement.classList.add(next + '-theme');
    localStorage.setItem('theme_preference', next);
  }

  function ensureToastContainer() {
    let el = document.getElementById('medicpos-toasts');
    if (!el) {
      el = document.createElement('div');
      el.id = 'medicpos-toasts';
      el.className = 'toast-container';
      document.body.appendChild(el);
    }
    return el;
  }

  function toast(message, type = 'info') {
    const container = ensureToastContainer();
    const div = document.createElement('div');
    div.className = `toast toast-${type}`;
    const ic = type === 'success' ? 'success' : type === 'error' ? 'error' : 'warning';
    div.innerHTML = `<span>${icon(ic, 18)}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(div);
    setTimeout(() => div.remove(), 4000);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCurrency(val) {
    const num = Number(val || 0);
    return '₹' + num.toFixed(2);
  }

  function formatDate(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString();
  }

  function formatDateTime(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? String(iso) : d.toLocaleString();
  }

  function timeAgo(iso) {
    if (!iso) return '-';
    const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (isNaN(diffSec) || diffSec < 0) return 'just now';
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  }

  function renderSidebar(activeId) {
    const mount = document.getElementById('app-sidebar');
    if (!mount) return;
    const user = getUser();
    const navHtml = NAV_ITEMS.map(
      (item) => `
      <a href="${item.href}" class="nav-item ${item.id === activeId ? 'active' : ''}" aria-label="${item.label}">
        <span class="nav-icon">${icon(item.icon, 20)}</span>
        <span class="nav-label">${item.label}</span>
      </a>`
    ).join('');

    mount.innerHTML = `
      <div class="sidebar-header">
        <a href="billing.html" class="sidebar-logo">
          <svg class="logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
          </svg>
          <span class="logo-text">Medical POS</span>
        </a>
      </div>
      <nav class="sidebar-nav">${navHtml}</nav>
      <div class="sidebar-footer">
        <div class="user-menu">
          <div class="user-avatar">${icon('user', 20)}</div>
          <div class="user-info">
            <div class="user-name">${escapeHtml(user ? user.fullName || user.username : 'Guest Mode')}</div>
            <div class="user-role">${escapeHtml(user ? user.role : 'Not Signed In')}</div>
          </div>
        </div>
        <button type="button" class="sidebar-btn" id="btn-toggle-theme" aria-label="Toggle Theme">
          <span class="nav-icon">${icon('theme', 18)}</span>
          <span class="sidebar-btn-text">Toggle Theme</span>
        </button>
        <button type="button" class="sidebar-btn btn-logout" id="btn-logout-shell" aria-label="${user ? 'Logout' : 'Sign In'}">
          <span class="nav-icon">${icon('logout', 18)}</span>
          <span class="sidebar-btn-text">${user ? 'Logout' : 'Sign In'}</span>
        </button>
      </div>
    `;

    document.getElementById('btn-toggle-theme')?.addEventListener('click', toggleTheme);
    document.getElementById('btn-logout-shell')?.addEventListener('click', () => {
      if (getUser()) logout();
      else window.location.href = 'login.html';
    });
  }

  function showApiBanner(containerId, message) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.classList.remove('hidden');
    el.innerHTML = `
      <span>${icon('warning', 16)} ${escapeHtml(message)} (API: <code>${escapeHtml(getApiBase())}</code>)</span>
      <a href="login.html" class="btn btn-sm btn-secondary">Sign In</a>
    `;
  }

  function hideApiBanner(containerId) {
    document.getElementById(containerId)?.classList.add('hidden');
  }

  return {
    icon,
    api,
    getApiBase,
    getToken,
    getUser,
    setSession,
    logout,
    toggleTheme,
    toast,
    escapeHtml,
    formatCurrency,
    formatDate,
    formatDateTime,
    timeAgo,
    renderSidebar,
    showApiBanner,
    hideApiBanner
  };
})();
