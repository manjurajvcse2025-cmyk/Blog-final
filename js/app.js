// ============================================================
//  BlogSpace — Core App Logic (Supabase-powered)
// ============================================================

/* ── Theme ─────────────────────────────────────────────── */
const initTheme = () => {
  const saved = localStorage.getItem('blogAppTheme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcons(saved);
};

const toggleTheme = () => {
  const cur  = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('blogAppTheme', next);
  updateThemeIcons(next);
};

const updateThemeIcons = (theme) => {
  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.innerHTML = theme === 'dark' ? '☀️' : '🌙';
    btn.title = `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`;
  });
};

/* ── Mobile Menu ───────────────────────────────────────── */
const initMobileMenu = () => {
  const btn  = document.getElementById('hamburger');
  const menu = document.getElementById('mobileMenu');
  if (!btn || !menu) return;
  btn.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    const spans = btn.querySelectorAll('span');
    spans[0].style.transform = open ? 'rotate(45deg) translate(5px,5px)' : '';
    spans[1].style.opacity   = open ? '0' : '1';
    spans[2].style.transform = open ? 'rotate(-45deg) translate(5px,-5px)' : '';
  });
  // Close on outside click
  document.addEventListener('click', e => {
    if (!btn.contains(e.target) && !menu.contains(e.target)) {
      menu.classList.remove('open');
    }
  });
};

/* ── Toast ─────────────────────────────────────────────── */
const showToast = (message, type = 'info', duration = 3500) => {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'slideInRight 0.3s ease reverse';
    setTimeout(() => toast.remove(), 280);
  }, duration);
};
window.showToast = showToast;

/* ── Loader ─────────────────────────────────────────────── */
const showLoader = () => {
  const el = document.getElementById('loaderOverlay');
  if (el) el.classList.remove('hidden');
};
const hideLoader = () => {
  const el = document.getElementById('loaderOverlay');
  if (el) setTimeout(() => el.classList.add('hidden'), 300);
};
window.showLoader = showLoader;
window.hideLoader = hideLoader;

/* ── Relative Time ─────────────────────────────────────── */
const timeAgo = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7)  return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};
window.timeAgo = timeAgo;

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
};
window.formatDate = formatDate;

/* ── Auth State ────────────────────────────────────────── */
let _currentUser = null;

const Auth = {
  async register({ firstName, lastName, username, email, password }) {
    const { data, error } = await DB.register({ firstName, lastName, username, email, password });
    if (!error && data?.user) {
      _currentUser = data.user;
      _currentUser.first_name = firstName;
      _currentUser.last_name  = lastName;
      _currentUser.username   = username;
    }
    return { data, error };
  },

  async login({ email, password }) {
    const { data, error } = await DB.login({ email, password });
    if (!error && data?.user) _currentUser = data.user;
    return { data, error };
  },

  async logout() {
    await DB.logout();
    _currentUser = null;
    updateNavAuth();
    window.location.href = window.location.pathname.includes('/pages/') ? '../index.html' : 'index.html';
  },

  current() { return _currentUser; },
  isLoggedIn() { return !!_currentUser; },
};
window.Auth = Auth;

/* ── Update Navbar ─────────────────────────────────────── */
const updateNavAuth = () => {
  const user       = Auth.current();
  const guestEls   = document.querySelectorAll('.nav-guest');
  const authEls    = document.querySelectorAll('.nav-auth');
  const nameEls    = document.querySelectorAll('.nav-user-name');
  const avatarEls  = document.querySelectorAll('.nav-user-avatar');

  if (user) {
    guestEls.forEach(el => el.classList.add('hidden'));
    authEls.forEach(el  => el.classList.remove('hidden'));
    const displayName = user.first_name || user.email?.split('@')[0] || 'User';
    const initial     = displayName[0].toUpperCase();
    nameEls.forEach(el   => el.textContent = displayName);
    avatarEls.forEach(el => el.textContent = initial);
  } else {
    guestEls.forEach(el => el.classList.remove('hidden'));
    authEls.forEach(el  => el.classList.add('hidden'));
  }
};
window.updateNavAuth = updateNavAuth;

/* ── Guard ─────────────────────────────────────────────── */
const requireAuth = (redirectTo) => {
  if (!Auth.isLoggedIn()) {
    const isSubpage = window.location.pathname.includes('/pages/');
    window.location.href = redirectTo || (isSubpage ? '../pages/login.html' : 'pages/login.html');
    return false;
  }
  return true;
};
window.requireAuth = requireAuth;

/* ── Active Nav ─────────────────────────────────────────── */
const highlightNav = () => {
  const current = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-link').forEach(link => {
    const href = link.getAttribute('href').split('/').pop();
    link.classList.toggle('active', href === current || (current === '' && href === 'index.html'));
  });
};

/* ── Supabase setup notice ──────────────────────────────── */
const showSetupBanner = () => {
  if (window.isSupabaseConfigured) return;
  const banner = document.createElement('div');
  banner.className = 'setup-banner';
  banner.innerHTML = `
    <div class="setup-banner-inner">
      <span>📦</span>
      <span><strong>Demo Mode</strong> — Running with localStorage. 
        <a href="SETUP.md" target="_blank">Configure Supabase</a> for persistent data.</span>
      <button onclick="this.parentElement.parentElement.remove()">✕</button>
    </div>`;
  document.body.prepend(banner);
};

/* ── DOMContentLoaded Init ─────────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  initMobileMenu();
  highlightNav();

  // Theme toggle buttons
  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.addEventListener('click', toggleTheme);
  });

  // Logout buttons
  document.querySelectorAll('[data-logout]').forEach(btn => {
    btn.addEventListener('click', e => { e.preventDefault(); Auth.logout(); });
  });

  // Listen for Supabase auth changes
  DB.onAuthChange(async (event, session) => {
    if (session?.user) {
      _currentUser = session.user;
      // Try to merge profile data
      try {
        const { data: profile } = await DB.getProfile(session.user.id);
        if (profile) {
          _currentUser.first_name = profile.first_name;
          _currentUser.last_name  = profile.last_name;
          _currentUser.username   = profile.username;
        }
      } catch (_) {}
    } else {
      _currentUser = null;
    }
    updateNavAuth();
    hideLoader();
  });

  showSetupBanner();
});
