// ============================================================
//  BlogSpace — Login Page (Supabase Auth)
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  // If already logged in → redirect immediately
  DB.onAuthChange((event, session) => {
    if (session?.user) {
      _redirectAfterLogin();
    }
  });

  // Pre-fill email if "Remember me" was set
  const remembered = localStorage.getItem('bv_remember_email');
  if (remembered) {
    const emailEl = document.getElementById('loginEmail');
    const rememberEl = document.getElementById('rememberMe');
    if (emailEl) emailEl.value = remembered;
    if (rememberEl) rememberEl.checked = true;
  }
});

/** Redirect to ?next= param or default to dashboard */
function _redirectAfterLogin() {
  const params = new URLSearchParams(location.search);
  const next = params.get('next');
  if (next) {
    try { window.location.href = decodeURIComponent(next); return; } catch (_) {}
  }
  window.location.href = 'dashboard.html';
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email    = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const remember = document.getElementById('rememberMe')?.checked || false;
    const btn      = document.getElementById('loginBtn');
    const errEl    = document.getElementById('loginError');

    // Client-side validation
    if (!email) { showFieldError(errEl, 'Please enter your email address.'); return; }
    if (!password) { showFieldError(errEl, 'Please enter your password.'); return; }

    errEl.textContent   = '';
    errEl.style.display = 'none';
    btn.disabled        = true;
    btn.innerHTML       = '<span class="spinner-sm"></span> Signing in…';

    const { data, error } = await Auth.login({ email, password });

    btn.disabled  = false;
    btn.innerHTML = '🚀 Sign In';

    if (error) {
      showFieldError(errEl, '❌ ' + (error.message || 'Invalid email or password.'));
      // Shake the form
      loginForm.classList.add('shake');
      setTimeout(() => loginForm.classList.remove('shake'), 500);
      return;
    }

    // Handle "Remember me"
    if (remember) {
      localStorage.setItem('bv_remember_email', email);
    } else {
      localStorage.removeItem('bv_remember_email');
    }

    showToast(`Welcome back! 👋`, 'success');
    setTimeout(_redirectAfterLogin, 500);
  });
}

function showFieldError(el, msg) {
  if (!el) return;
  el.textContent   = msg;
  el.style.display = 'block';
}

// Demo login — fills credentials and submits
window.demoLogin = async () => {
  const emailEl = document.getElementById('loginEmail');
  const passEl  = document.getElementById('loginPassword');
  if (emailEl) emailEl.value = 'demo@blogspace.io';
  if (passEl)  passEl.value  = 'demo1234';

  const btn   = document.getElementById('loginBtn');
  const errEl = document.getElementById('loginError');
  if (errEl) { errEl.textContent = ''; errEl.style.display = 'none'; }
  if (btn)   { btn.disabled = true; btn.innerHTML = '<span class="spinner-sm"></span> Signing in…'; }

  let { data, error } = await Auth.login({ email: 'demo@blogspace.io', password: 'demo1234' });

  if (error) {
    // Demo user doesn't exist yet — register then log in
    await Auth.register({
      firstName: 'Demo', lastName: 'User', username: 'demouser',
      email: 'demo@blogspace.io', password: 'demo1234'
    });
    ({ data, error } = await Auth.login({ email: 'demo@blogspace.io', password: 'demo1234' }));
  }

  if (btn) { btn.disabled = false; btn.innerHTML = '🚀 Sign In'; }

  if (error) {
    if (errEl) showFieldError(errEl, '❌ Demo login failed. Please try manually.');
    return;
  }

  showToast('Logged in as Demo User 🧪', 'success');
  setTimeout(_redirectAfterLogin, 600);
};

// Password visibility toggle
document.querySelectorAll('[data-toggle-pw]').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.togglePw);
    if (!target) return;
    target.type    = target.type === 'password' ? 'text' : 'password';
    btn.textContent = target.type === 'password' ? '👁️' : '🙈';
  });
});

// ── Forgot Password ─────────────────────────────────────────
window.handleForgotPassword = async () => {
  const email = document.getElementById('loginEmail')?.value.trim();
  if (!email) {
    showToast('Enter your email address first, then click Forgot password.', 'info');
    document.getElementById('loginEmail')?.focus();
    return;
  }

  if (window.isSupabaseConfigured) {
    // Real Supabase — sends a password reset email
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/pages/login.html',
    });
    if (error) {
      showToast('Reset failed: ' + error.message, 'error');
    } else {
      showToast('📧 Password reset link sent to ' + email, 'success', 5000);
    }
  } else {
    // Demo Mode — look up the account and show the password in a toast
    // (acceptable for a local-only demo; never do this in production)
    const users = JSON.parse(localStorage.getItem('bv_users') || '[]');
    const user  = users.find(u => u.email === email);
    if (!user) {
      showToast('No account found for ' + email, 'error');
      return;
    }
    showToast(
      `🧪 Demo Mode — your password is: ${user._password}`,
      'info',
      7000
    );
  }
};
