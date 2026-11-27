// ============================================================
//  BlogSpace — Dashboard Page (Supabase-powered)
// ============================================================

let _dashUser  = null;
let _myPosts   = [];
let _activeTab = 'overview';

/* ── Init ───────────────────────────────────────────────── */
// auth-guard.js has already verified the session and redirected if needed.
// AUTH_GUARD_READY resolves to the user object — no extra getUser() call needed.
document.addEventListener('DOMContentLoaded', async () => {
  showLoader();

  let user;
  try {
    // Use the guard's cached, verified user (zero extra network round-trip)
    user = await window.AUTH_GUARD_READY;
  } catch (_) {
    // Guard already redirected; this branch should never be reached
    return;
  }

  _dashUser = { ...user };

  // Merge profile fields (username, bio, website, etc.)
  try {
    const { data: profile } = await DB.getProfile(user.id);
    if (profile) {
      _dashUser.first_name = profile.first_name || user.user_metadata?.first_name || '';
      _dashUser.last_name  = profile.last_name  || user.user_metadata?.last_name  || '';
      _dashUser.username   = profile.username   || user.user_metadata?.username   || '';
      _dashUser.bio        = profile.bio        || '';
      _dashUser.website    = profile.website    || '';
      _dashUser.twitter    = profile.twitter    || '';
    } else {
      // No profile row yet — seed from user_metadata (set during registration)
      _dashUser.first_name = user.user_metadata?.first_name || '';
      _dashUser.last_name  = user.user_metadata?.last_name  || '';
      _dashUser.username   = user.user_metadata?.username   || '';
    }
  } catch (_) {}

  updateNavAuth();
  renderProfileHeader();
  await loadMyPosts();
  renderOverview();
  initTabs();
  initSettingsForm();
  hideLoader();
});  if (error) { showToast('Update failed: ' + error.message, 'error'); return; }
  const post = _myPosts.find(p => p.id === id);
  if (post) post.status = newStatus;
  renderMyBlogs(
    document.getElementById('statusFilter')?.value || 'all',
    document.getElementById('blogSearch')?.value   || ''
  );
  showToast(newStatus === 'published' ? '✅ Post published!' : '🟡 Moved to draft', 'success');
};

window.confirmDelete = (id, title) => {
  const modal = document.getElementById('confirmModal');
  document.getElementById('confirmMsg').textContent = `Delete "${title}"? This cannot be undone.`;
  modal.style.display = 'flex';
  document.getElementById('confirmYes').onclick = async () => {
    modal.style.display = 'none';
    const { error } = await DB.deletePost(id);
    if (error) { showToast('Delete failed: ' + error.message, 'error'); return; }
    _myPosts = _myPosts.filter(p => p.id !== id);
    renderMyBlogs();
    renderOverview();
    showToast('Post deleted.', 'success');
  };
};
document.getElementById('confirmNo')?.addEventListener('click', () => {
  document.getElementById('confirmModal').style.display = 'none';
});

});

/* ── SETTINGS TAB ───────────────────────────────────────── */
const initSettingsForm = () => {
  const form = document.getElementById('settingsForm');
  if (!form || !_dashUser) return;

  document.getElementById('settFirstName').value = _dashUser.first_name || '';
  document.getElementById('settLastName').value  = _dashUser.last_name  || '';
  document.getElementById('settUsername').value  = _dashUser.username   || '';
  document.getElementById('settBio').value       = _dashUser.bio        || '';
  document.getElementById('settWebsite').value   = _dashUser.website    || '';
  document.getElementById('settTwitter').value   = _dashUser.twitter    || '';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('[type="submit"]');
    btn.disabled = true; btn.textContent = 'Saving…';

    const updates = {
      first_name: document.getElementById('settFirstName').value.trim(),
      last_name:  document.getElementById('settLastName').value.trim(),
      username:   document.getElementById('settUsername').value.trim(),
      bio:        document.getElementById('settBio').value.trim(),
      website:    document.getElementById('settWebsite').value.trim(),
      twitter:    document.getElementById('settTwitter').value.trim(),
    };

    const { error } = await DB.upsertProfile(_dashUser.id, updates);
    btn.disabled = false; btn.textContent = 'Save Changes';

    if (error) { showToast('Save failed: ' + error.message, 'error'); return; }
    Object.assign(_dashUser, updates);
    renderProfileHeader();
    showToast('✅ Profile updated!', 'success');
  });
};

/* ── Tabs ───────────────────────────────────────────────── */
const initTabs = () => {
  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // "View All →" button in overview panel
  document.querySelectorAll('[data-panel-switch]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.panelSwitch));
  });

  // Filter + search in my-blogs tab
  document.getElementById('statusFilter')?.addEventListener('change', (e) => {
    renderMyBlogs(e.target.value, document.getElementById('blogSearch')?.value || '');
  });
  document.getElementById('blogSearch')?.addEventListener('input', (e) => {
    renderMyBlogs(document.getElementById('statusFilter')?.value || 'all', e.target.value);
  });
};

const switchTab = (tab) => {
  _activeTab = tab;
  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === `tab-${tab}`);
  });
  if (tab === 'myblogs') renderMyBlogs();
  if (tab === 'overview') renderChart(
    _myPosts.reduce((s,p)=>s+(p.views||0),0),
    _myPosts.reduce((s,p)=>s+(p.likes_count||0),0),
    _myPosts.reduce((s,p)=>s+(p.comments_count||0),0)
  );
};


/* ── CHANGE PASSWORD ─────────────────────────────────────── */
const initChangePasswordForm = () => {
  // Password strength meter
  document.getElementById('newPassword')?.addEventListener('input', (e) => {
    const pw = e.target.value;
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    const bar   = document.getElementById('pwStrengthBar');
    const label = document.getElementById('pwStrengthLabel');
    const levels = [
      { pct: 0,   color: '',         text: '' },
      { pct: 25,  color: '#ef4444',  text: '🔴 Weak' },
      { pct: 50,  color: '#f59e0b',  text: '🟡 Fair' },
      { pct: 75,  color: '#3b82f6',  text: '🔵 Good' },
      { pct: 100, color: '#22c55e',  text: '🟢 Strong' },
    ];
    const lvl = levels[score];
    if (bar)   { bar.style.width = lvl.pct + '%'; bar.style.background = lvl.color; }
    if (label) label.textContent = lvl.text;
  });

  // Show/hide password toggles
  document.querySelectorAll('[data-toggle-pw]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.togglePw);
      if (!target) return;
      target.type    = target.type === 'password' ? 'text' : 'password';
      btn.textContent = target.type === 'password' ? '👁️' : '🙈';
    });
  });

  const form = document.getElementById('changePasswordForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('pwChangeError');
    const btn   = document.getElementById('changePwBtn');

    const current = document.getElementById('currentPassword')?.value || '';
    const newPw   = document.getElementById('newPassword')?.value || '';
    const confirm = document.getElementById('confirmNewPassword')?.value || '';

    // Reset error
    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }

    // Validation
    if (!current)       { showPwError(errEl, 'Please enter your current password.'); return; }
    if (newPw.length < 8) { showPwError(errEl, 'New password must be at least 8 characters.'); return; }
    if (newPw !== confirm) { showPwError(errEl, 'Passwords do not match.'); return; }
    if (current === newPw) { showPwError(errEl, 'New password must be different from current.'); return; }

    // For Demo Mode — verify current password
    if (!window.isSupabaseConfigured) {
      const session = JSON.parse(localStorage.getItem('bv_session') || 'null');
      const users   = JSON.parse(localStorage.getItem('bv_users') || '[]');
      const user    = users.find(u => u.id === session?.user?.id);
      if (!user || user._password !== current) {
        showPwError(errEl, 'Current password is incorrect.');
        return;
      }
    }

    btn.disabled = true; btn.textContent = 'Updating…';
    const { error } = await DB.changePassword(newPw);
    btn.disabled = false; btn.textContent = '🔒 Update Password';

    if (error) { showPwError(errEl, error.message); return; }

    form.reset();
    document.getElementById('pwStrengthBar').style.width = '0';
    document.getElementById('pwStrengthLabel').textContent = '';
    showToast('✅ Password updated successfully!', 'success');
  });
};

function showPwError(el, msg) {
  if (!el) return;
  el.textContent   = msg;
  el.style.display = 'block';
}

/* ── EXPORT USER DATA ───────────────────────────────────── */
window.exportUserData = () => {
  const exportData = {
    profile: {
      id:         _dashUser.id,
      email:      _dashUser.email,
      first_name: _dashUser.first_name,
      last_name:  _dashUser.last_name,
      username:   _dashUser.username,
      bio:        _dashUser.bio,
      website:    _dashUser.website,
      twitter:    _dashUser.twitter,
    },
    posts: _myPosts.map(p => ({
      id:         p.id,
      title:      p.title,
      excerpt:    p.excerpt,
      content:    p.content,
      category:   p.category,
      status:     p.status,
      tags:       p.tags,
      created_at: p.created_at,
      updated_at: p.updated_at,
    })),
    exported_at: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `blogspace-export-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('📥 Export downloaded!', 'success');
};

/* ── DELETE ACCOUNT MODAL ───────────────────────────────── */
window.showDeleteAccountModal = () => {
  const modal = document.getElementById('deleteAccountModal');
  if (!modal) return;
  modal.style.display = 'flex';
  document.getElementById('deleteConfirmInput').value = '';
};

window.closeDeleteAccountModal = () => {
  const modal = document.getElementById('deleteAccountModal');
  if (modal) modal.style.display = 'none';
};

window.confirmDeleteAccount = async () => {
  const input = document.getElementById('deleteConfirmInput')?.value.trim();
  if (input !== 'DELETE') {
    showToast('Type DELETE exactly to confirm.', 'warning');
    return;
  }
  const btn = document.getElementById('confirmDeleteAccountBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Deleting…'; }

  const { error } = await DB.deleteAccount(_dashUser.id);

  if (error && window.isSupabaseConfigured) {
    showToast(error.message, 'info');
    window.closeDeleteAccountModal();
    Auth.logout();
    return;
  }
  if (error) {
    showToast('Delete failed: ' + error.message, 'error');
    if (btn) { btn.disabled = false; btn.textContent = '🗑️ Delete Forever'; }
    return;
  }

  showToast('Account deleted. Goodbye! 👋', 'success');
  setTimeout(() => {
    window.location.href = '../index.html';
  }, 1500);
};

/* ── Wire up new settings forms on DOMContentLoaded ─────── */
document.addEventListener('DOMContentLoaded', () => {
  initChangePasswordForm();
});
