// ============================================================
//  BlogSpace — Create / Edit Post (Supabase-powered)
// ============================================================

let _editPostId   = null;
let _tags         = [];
let _autosaveTimer = null;
let _dashUser     = null;

const CATEGORIES = {
  Technology:'💻', Design:'🎨', Programming:'⌨️', Business:'💼',
  Lifestyle:'✨', Science:'🔬', Health:'💪', Travel:'✈️',
  Food:'🍜', Gaming:'🎮', Education:'📚', Finance:'💰'
};

const CATEGORY_TAGS = {
  Technology:  ['ai', 'cloud', 'web'],
  Design:      ['ui', 'ux', 'figma'],
  Programming: ['javascript', 'python', 'tutorial'],
  Business:    ['startup', 'marketing', 'growth'],
  Lifestyle:   ['wellness', 'productivity', 'mindset'],
  Science:     ['research', 'nature', 'space'],
  Health:      ['fitness', 'nutrition', 'mental-health'],
  Travel:      ['adventure', 'culture', 'budget'],
  Food:        ['recipe', 'cooking', 'restaurants'],
  Gaming:      ['review', 'indie', 'esports'],
  Education:   ['learning', 'skills', 'courses'],
  Finance:     ['investing', 'savings', 'crypto'],
};

/* ── DOMContentLoaded ───────────────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  showLoader();

  // auth-guard.js already verified the session before this ran.
  let user;
  try { user = await window.AUTH_GUARD_READY; } catch (_) { return; }
  if (!user) { window.location.href = 'login.html'; return; }

  // Load profile for author info
  try {
    const { data: profile } = await DB.getProfile(user.id);
    if (profile) {
      _dashUser = { ...user, ...profile };
    } else {
      _dashUser = { ...user };
    }
  } catch (_) {
    _dashUser = { ...user };
  }

  updateNavAuth();
  hideLoader();

  // Check for edit mode
  const editId = localStorage.getItem('bv_edit_post_id');
  if (editId) {
    localStorage.removeItem('bv_edit_post_id');
    _editPostId = editId;
    await loadForEdit(editId);
  } else {
    // Try to restore autosave
    restoreAutosave();
  }

  initEditor();
  initTagInput();
  initCoverUrl();
  initKeyboardShortcuts();
  startAutosave();
  updateWordCount();
  updateSEOPreview();

  // Preview button
  document.getElementById('previewBtn')?.addEventListener('click', showPreview);
  document.getElementById('closePreview')?.addEventListener('click', () => {
    document.getElementById('previewOverlay').style.display = 'none';
  });

  // Publish button
  document.getElementById('publishBtn')?.addEventListener('click', publishPost);
});

/* ── Restore autosave ───────────────────────────────────── */
const restoreAutosave = () => {
  try {
    const saved = localStorage.getItem('bv_autosave');
    if (!saved) return;
    const data = JSON.parse(saved);
    if (data.title) document.getElementById('postTitle').value = data.title;
    if (data.content) document.getElementById('postContent').innerHTML = data.content;
    if (data.excerpt) document.getElementById('postExcerpt').value = data.excerpt;
    if (data.tags) { _tags = data.tags; renderTags(); }
    if (data.category) document.getElementById('postCategory').value = data.category;
    if (data.title || data.content) {
      const ind = document.getElementById('autosaveIndicator');
      if (ind) { ind.style.display = ''; ind.textContent = '📂 Draft restored from autosave'; }
    }
  } catch (_) {}
};

/* ── Load post for editing ──────────────────────────────── */
const loadForEdit = async (id) => {
  showLoader();
  const { data: post, error } = await DB.getPostById(id);
  hideLoader();
  if (error || !post) { showToast('Could not load post for editing', 'error'); return; }

  document.getElementById('postTitle').value       = post.title   || '';
  document.getElementById('postExcerpt').value     = post.excerpt || '';
  document.getElementById('postCategory').value    = post.category || '';
  document.getElementById('postStatus').value      = post.status  || 'published';
  document.getElementById('postContent').innerHTML = renderEditContent(post.content);
  document.getElementById('formTitle').textContent = '✏️ Edit Post';
  document.getElementById('publishBtn').textContent = '💾 Update Post';

  // Fill cover image URL if present
  if (post.image || post.cover_image) {
    const url = post.image || post.cover_image;
    const urlInput = document.getElementById('coverUrlInput');
    if (urlInput) urlInput.value = url;
    const preview = document.getElementById('coverPreview');
    if (preview) {
      preview.src = url;
      preview.style.display = 'block';
      document.getElementById('coverPlaceholder').style.display = 'none';
      const removeBtn = document.getElementById('removeCoverBtn');
      if (removeBtn) removeBtn.style.display = '';
    }
  }

  _tags = post.tags || [];
  renderTags();
  updateWordCount();
  updateSEOPreview();
  updateSuggestedTags();
};

/* ── Convert stored content to editable HTML ─────────────── */
const renderEditContent = (text) => {
  return (text || '').split('\n').map(line => `<p>${line || '<br>'}</p>`).join('');
};

/* ── Editor: toolbar ─────────────────────────────────────── */
const initEditor = () => {
  document.querySelectorAll('[data-cmd]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const cmd = btn.dataset.cmd;
      const val = btn.dataset.val || btn.dataset.value || null;
      const area = document.getElementById('postContent');
      area.focus();
      if (cmd === 'formatBlock') {
        document.execCommand('formatBlock', false, val);
      } else {
        document.execCommand(cmd, false, val);
      }
      updateWordCount();
    });
  });

  // Link button
  const linkBtn = document.getElementById('linkBtn');
  if (linkBtn) {
    linkBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const url = prompt('Enter URL (https://...):');
      if (url) {
        document.getElementById('postContent').focus();
        document.execCommand('createLink', false, url);
      }
    });
  }

  // Track title input
  document.getElementById('postTitle')?.addEventListener('input', () => {
    updateWordCount();
    updateSEOPreview();
  });
  document.getElementById('postContent')?.addEventListener('input', () => {
    updateWordCount();
    updateSEOPreview();
  });
  document.getElementById('postExcerpt')?.addEventListener('input', updateSEOPreview);

  // Category change → update suggested tags
  document.getElementById('postCategory')?.addEventListener('change', updateSuggestedTags);
};

/* ── Tags ────────────────────────────────────────────────── */
const initTagInput = () => {
  const input = document.getElementById('tagInput');
  if (!input) return;
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ',') return;
    e.preventDefault();
    const val = input.value.trim().replace(/,$/, '');
    if (!val) return;
    if (_tags.includes(val)) { input.value = ''; return; }
    if (_tags.length >= 5) { showToast('Max 5 tags allowed.', 'info'); return; }
    _tags.push(val);
    input.value = '';
    renderTags();
    updateSuggestedTags();
  });
};

const renderTags = () => {
  const container = document.getElementById('tagsList');
  if (!container) return;
  container.innerHTML = _tags.map((t, i) => `
    <span class="tag tag-removable" style="display:inline-flex;align-items:center;gap:4px;background:var(--primary-soft,#ede9ff);color:var(--primary);padding:3px 10px;border-radius:20px;font-size:0.82rem;">
      ${t}
      <button type="button" onclick="removeTag(${i})" aria-label="Remove tag" style="background:none;border:none;cursor:pointer;font-size:0.95rem;line-height:1;padding:0;color:inherit;">×</button>
    </span>`).join('');
};

window.removeTag = (i) => {
  _tags.splice(i, 1);
  renderTags();
  updateSuggestedTags();
};

const updateSuggestedTags = () => {
  const container = document.getElementById('suggestedTags');
  if (!container) return;
  const category = document.getElementById('postCategory')?.value;
  if (!category || !CATEGORY_TAGS[category]) { container.innerHTML = ''; return; }
  const suggestions = (CATEGORY_TAGS[category] || []).filter(t => !_tags.includes(t)).slice(0, 3);
  if (!suggestions.length) { container.innerHTML = ''; return; }
  container.innerHTML = '<span style="font-size:0.78rem;color:var(--text-muted);margin-right:4px;">Suggested:</span>' +
    suggestions.map(t => `
      <button type="button"
        onclick="addSuggestedTag('${t}')"
        style="background:var(--surface-alt,#f4f4f8);border:1px solid var(--border);border-radius:20px;padding:2px 10px;font-size:0.8rem;cursor:pointer;"
      >${t}</button>`
    ).join('');
};

window.addSuggestedTag = (t) => {
  if (_tags.includes(t) || _tags.length >= 5) return;
  _tags.push(t);
  renderTags();
  updateSuggestedTags();
};

/* ── Word Count + Read Time ──────────────────────────────── */
const updateWordCount = () => {
  const content = document.getElementById('postContent')?.innerText || '';
  const words   = content.trim().split(/\s+/).filter(Boolean).length;
  const mins    = Math.max(1, Math.round(words / 200));

  const wc = document.getElementById('wordCount');
  const rt = document.getElementById('readTimeEst');
  if (wc) wc.textContent = `${words.toLocaleString()} words`;
  if (rt) rt.textContent = `~${mins} min read`;

  // Title char count
  const title  = document.getElementById('postTitle')?.value || '';
  const tCount = document.getElementById('titleCount');
  if (tCount) {
    tCount.textContent = `${title.length}/100`;
    tCount.style.color = title.length > 90 ? 'var(--warning,#f59e0b)' : '';
  }
};

/* ── SEO Preview ─────────────────────────────────────────── */
const updateSEOPreview = () => {
  const title   = document.getElementById('postTitle')?.value || 'Your Post Title';
  const excerpt = document.getElementById('postExcerpt')?.value ||
                  document.getElementById('postContent')?.innerText?.slice(0, 160) ||
                  'Your post description will appear here…';
  const slug    = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const seoTitle = document.getElementById('seoTitle');
  const seoDesc  = document.getElementById('seoDesc');
  const seoSlug  = document.getElementById('seoSlug');
  if (seoTitle) seoTitle.textContent = title;
  if (seoDesc)  seoDesc.textContent  = excerpt.slice(0, 160);
  if (seoSlug)  seoSlug.textContent  = `blogspace.io/post/${slug || 'your-title'}`;
};

/* ── Cover Image ─────────────────────────────────────────── */
const initCoverUrl = () => {
  const urlInput = document.getElementById('coverUrlInput');
  if (!urlInput) return;
  urlInput.addEventListener('input', () => {
    const url = urlInput.value.trim();
    if (!url) return;
    // Validate it looks like an image URL
    if (/^https?:\/\/.+\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i.test(url) || /^https?:\/\/.+/i.test(url)) {
      const preview = document.getElementById('coverPreview');
      const ph      = document.getElementById('coverPlaceholder');
      const removeBtn = document.getElementById('removeCoverBtn');
      if (preview) {
        preview.src = url;
        preview.onerror = () => { preview.style.display = 'none'; ph.style.display = ''; };
        preview.onload  = () => {
          preview.style.display = 'block';
          if (ph) ph.style.display = 'none';
          if (removeBtn) removeBtn.style.display = '';
        };
      }
    }
  });
};

window.triggerCoverUpload = () => document.getElementById('coverInput')?.click();

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('coverInput')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const preview  = document.getElementById('coverPreview');
      const ph       = document.getElementById('coverPlaceholder');
      const removeBtn = document.getElementById('removeCoverBtn');
      if (preview) {
        preview.src = ev.target.result;
        preview.style.display = 'block';
      }
      if (ph)        ph.style.display = 'none';
      if (removeBtn) removeBtn.style.display = '';
      // Clear URL input since file takes priority
      const urlInput = document.getElementById('coverUrlInput');
      if (urlInput) urlInput.value = '';
    };
    reader.readAsDataURL(file);
  });
});

window.removeCover = () => {
  const coverInput = document.getElementById('coverInput');
  if (coverInput) coverInput.value = '';
  const preview = document.getElementById('coverPreview');
  if (preview) { preview.src = ''; preview.style.display = 'none'; }
  const ph = document.getElementById('coverPlaceholder');
  if (ph) ph.style.display = '';
  const removeBtn = document.getElementById('removeCoverBtn');
  if (removeBtn) removeBtn.style.display = 'none';
  const urlInput = document.getElementById('coverUrlInput');
  if (urlInput) urlInput.value = '';
};

/* ── Save Draft ──────────────────────────────────────────── */
window.saveDraft = () => {
  const statusEl = document.getElementById('postStatus');
  if (statusEl) statusEl.value = 'draft';
  publishPost();
};

/* ── Publish / Update ────────────────────────────────────── */
const publishPost = async () => {
  // Reuse the guard's cached user
  const user = _dashUser || await window.AUTH_GUARD_READY.catch(() => null);
  if (!user) { showToast('Session expired. Please log in again.', 'error'); window.location.href = 'login.html'; return; }

  const title    = document.getElementById('postTitle').value.trim();
  const excerpt  = document.getElementById('postExcerpt').value.trim();
  const content  = document.getElementById('postContent').innerText.trim();
  const category = document.getElementById('postCategory').value;
  const status   = document.getElementById('postStatus').value;
  const coverUrl = document.getElementById('coverUrlInput')?.value.trim() || '';
  const coverPreviewSrc = document.getElementById('coverPreview')?.src || '';
  // Use file upload preview if it exists (data URI), else URL input
  const image = (coverPreviewSrc && coverPreviewSrc.startsWith('data:'))
    ? coverPreviewSrc
    : (coverUrl || null);

  if (!title)                            { showToast('Please add a title!',         'error'); return; }
  if (!content || content.length < 10)   { showToast('Please write some content!',  'error'); return; }
  if (!category)                         { showToast('Please select a category!',   'error'); return; }

  const words    = content.split(/\s+/).filter(Boolean).length;
  const readTime = Math.max(1, Math.round(words / 200));
  const name     = `${_dashUser?.first_name || ''} ${_dashUser?.last_name || ''}`.trim() || user.email.split('@')[0];

  const btn = document.getElementById('publishBtn');
  btn.disabled = true; btn.innerHTML = '<span class="spinner-sm"></span> Saving…';

  let result;
  if (_editPostId) {
    result = await DB.updatePost(_editPostId, {
      title, excerpt: excerpt || content.slice(0, 160), content, category, status,
      emoji: CATEGORIES[category] || '📝', tags: _tags, read_time: readTime,
      image: image, cover_image: image,
    });
  } else {
    result = await DB.createPost({
      title, excerpt: excerpt || content.slice(0, 160), content, category, status,
      emoji: CATEGORIES[category] || '📝', tags: _tags, image, cover_image: image,
      author_id: user.id,
      author_name: name,
      author_initial: (name[0] || 'U').toUpperCase(),
      views: 0, likes_count: 0, comments_count: 0, read_time: readTime,
    });
  }

  btn.disabled = false;
  btn.innerHTML = _editPostId ? '💾 Update Post' : '🚀 Publish';

  if (result.error) { showToast('Error: ' + result.error.message, 'error'); return; }

  localStorage.removeItem('bv_autosave');
  const msg = _editPostId
    ? (status === 'draft' ? '✅ Updated as draft!' : '✅ Post updated!')
    : (status === 'draft' ? '💾 Draft saved!'      : '🚀 Published!');
  showToast(msg, 'success');
  setTimeout(() => window.location.href = 'dashboard.html', 1200);
};

/* ── Keyboard Shortcuts ──────────────────────────────────── */
const initKeyboardShortcuts = () => {
  document.addEventListener('keydown', (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      publishPost();
    } else if (e.key === 's') {
      e.preventDefault();
      window.saveDraft();
    }
  });
};

/* ── Autosave ────────────────────────────────────────────── */
const startAutosave = () => {
  if (_autosaveTimer) clearInterval(_autosaveTimer);
  _autosaveTimer = setInterval(() => {
    const title    = document.getElementById('postTitle')?.value  || '';
    const content  = document.getElementById('postContent')?.innerHTML || '';
    const excerpt  = document.getElementById('postExcerpt')?.value || '';
    const category = document.getElementById('postCategory')?.value || '';
    if (!title && !content) return;
    try {
      localStorage.setItem('bv_autosave', JSON.stringify({ title, content, excerpt, tags: _tags, category, savedAt: Date.now() }));
      const ind = document.getElementById('autosaveIndicator');
      if (ind) {
        ind.style.display = '';
        const t = new Date();
        ind.textContent = `💾 Autosaved at ${t.getHours()}:${String(t.getMinutes()).padStart(2,'0')}`;
      }
    } catch (_) {}
  }, 30000);
};

/* ── Preview ─────────────────────────────────────────────── */
const showPreview = () => {
  const overlay = document.getElementById('previewOverlay');
  if (!overlay) return;

  const title    = document.getElementById('postTitle')?.value || '(No title)';
  const excerpt  = document.getElementById('postExcerpt')?.value || '';
  const body     = document.getElementById('postContent')?.innerHTML || '';
  const category = document.getElementById('postCategory')?.value || '';
  const coverSrc = document.getElementById('coverPreview')?.src || '';
  const coverUrl = document.getElementById('coverUrlInput')?.value.trim() || '';
  const imgSrc   = (coverSrc && coverSrc.startsWith('data:')) ? coverSrc : (coverUrl || '');

  const previewCover = document.getElementById('previewCoverImg');
  if (previewCover) {
    if (imgSrc) { previewCover.src = imgSrc; previewCover.style.display = 'block'; }
    else        { previewCover.style.display = 'none'; }
  }

  const previewCat = document.getElementById('previewCategory');
  if (previewCat) previewCat.textContent = category ? `${CATEGORIES[category] || ''} ${category}` : '';

  const previewTitle = document.getElementById('previewTitle');
  if (previewTitle) previewTitle.textContent = title;

  const previewExcerpt = document.getElementById('previewExcerpt');
  if (previewExcerpt) previewExcerpt.textContent = excerpt;

  const previewBody = document.getElementById('previewBody');
  if (previewBody) previewBody.innerHTML = body;

  overlay.style.display = 'block';
};

/* ── Expose globals ──────────────────────────────────────── */
window.saveDraft          = window.saveDraft;      // already set above
window.triggerCoverUpload = window.triggerCoverUpload;
window.removeCover        = window.removeCover;
window.removeTag          = window.removeTag;
window.addSuggestedTag    = window.addSuggestedTag;
