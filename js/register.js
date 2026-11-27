// ============================================================
//  BlogSpace — Register Page (Supabase Auth)
// ============================================================

/* ── Password Strength ───────────────────────────────────── */
const checkStrength = (pw) => {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const bar   = document.getElementById('strengthBar');
  const label = document.getElementById('strengthLabel');
  const levels = [
    { pct: 0,   color: '',         text: '' },
    { pct: 25,  color: '#ef4444',  text: '🔴 Weak' },
    { pct: 50,  color: '#f59e0b',  text: '🟡 Fair' },
    { pct: 75,  color: '#3b82f6',  text: '🔵 Good' },
    { pct: 100, color: '#22c55e',  text: '🟢 Strong' },
  ];
  const lvl = levels[score];
  if (bar) {
    bar.style.width = lvl.pct + '%';
    bar.style.background = lvl.color;
  }
  if (label) label.textContent = lvl.text;
};

/* ── Username availability hint ─────────────────────────── */
const checkUsername = (val) => {
  const hint = document.getElementById('usernameHint');
  if (!hint) return;
  if (!val) { hint.textContent = ''; return; }
  if (val.length < 3) {
    hint.textContent = 'Too short (min 3 chars)';
    hint.style.color = 'var(--error)';
    return;
  }
  if (/[^a-z0-9_.]/i.test(val)) {
    hint.textContent = 'Only letters, numbers, . and _';
    hint.style.color = 'var(--error)';
    return;
  }
  hint.textContent = '✓ Looks good!';
  hint.style.color = 'var(--success)';
};

/* ── Wire up inputs ─────────────────────────────────────── */
document.getElementById('regPassword')?.addEventListener('input', (e) => checkStrength(e.target.value));
document.getElementById('regUsername')?.addEventListener('input', (e) => checkUsername(e.target.value));

document.querySelectorAll('[data-toggle-pw]').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.togglePw);
    if (!target) return;
    target.type = target.type === 'password' ? 'text' : 'password';
    btn.textContent = target.type === 'password' ? '👁' : '🙈';
  });
});

/* ── Form Submit ─────────────────────────────────────────── */
document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();

  const firstName = document.getElementById('regFirstName').value.trim();
  const lastName  = document.getElementById('regLastName').value.trim();
  const username  = document.getElementById('regUsername').value.trim();
  const email     = document.getElementById('regEmail').value.trim();
  const password  = document.getElementById('regPassword').value;
  const confirm   = document.getElementById('regConfirm').value;
  const terms     = document.getElementById('termsCheck')?.checked;
  const errEl     = document.getElementById('registerError');
  const btn       = document.getElementById('registerBtn');

  errEl.textContent = '';

  // Validation
  if (!firstName || !lastName) { errEl.textContent = 'Please enter your full name.'; return; }
  if (!username || username.length < 3) { errEl.textContent = 'Username must be at least 3 characters.'; return; }
  if (password.length < 8) { errEl.textContent = 'Password must be at least 8 characters.'; return; }
  if (password !== confirm) { errEl.textContent = 'Passwords do not match.'; return; }
  if (!terms) { errEl.textContent = 'Please accept the Terms of Service.'; return; }

  btn.disabled    = true;
  btn.innerHTML   = '<span class="spinner-sm"></span> Creating Account…';

  const { data, error } = await Auth.register({ firstName, lastName, username, email, password });

  btn.disabled    = false;
  btn.textContent = 'Create Account';

  if (error) {
    errEl.textContent = error.message || 'Registration failed. Please try again.';
    return;
  }

  showToast(`🎉 Welcome, ${firstName}! Your account is ready.`, 'success');

  // Supabase may require email confirmation in production
  if (window.isSupabaseConfigured) {
    showToast('📧 Check your email to confirm your account.', 'info', 5000);
    setTimeout(() => window.location.href = 'login.html', 2000);
  } else {
    setTimeout(() => window.location.href = 'dashboard.html', 800);
  }
});
