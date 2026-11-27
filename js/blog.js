// ============================================================
//  BlogSpace — Blog Detail Page Logic
// ============================================================

let _post    = null;
let _user    = null;
let _liked   = false;
let _comments = [];

/* ── Load Post ──────────────────────────────────────────── */
const loadPost = async () => {
  const postId = sessionStorage.getItem('bv_detail_id');
  if (!postId) { showNotFound(); return; }

  document.getElementById('detailSkeleton').style.display = '';
  document.getElementById('detailContent').style.display  = 'none';

  const { data: post, error } = await DB.getPostById(postId);
  document.getElementById('detailSkeleton').style.display = 'none';

  if (error || !post) { showNotFound(); return; }

  _post = post;
  _user = Auth.current();

  renderPost(post);
  await loadComments(post.id);
  await checkLiked(post.id);
  loadRelatedPosts(post.category, post.id);
  initReadingProgress();
  initTOC();
  updateSideStats(post);
  document.getElementById('detailContent').style.display = '';
};

/* ── Render Post ────────────────────────────────────────── */
const renderPost = (post) => {
  document.title = `${post.title} — BlogSpace`;

  // Breadcrumb
  document.getElementById('bcCategory').textContent = post.category;
  document.getElementById('bcTitle').textContent    = post.title.slice(0, 40) + (post.title.length > 40 ? '…' : '');

  // Meta
  document.getElementById('detailCategory').textContent = post.category;
  document.getElementById('detailReadTime').textContent  = `⏱ ${post.read_time || 1} min read`;
  document.getElementById('detailTitle').textContent     = post.title;
  document.getElementById('detailAvatar').textContent    = post.author_initial || (post.author_name?.[0] || 'A');
  document.getElementById('detailAuthorName').textContent = post.author_name || 'Anonymous';
  document.getElementById('detailDate').textContent      = `Published ${formatDate(post.created_at)}`;
  document.getElementById('likeCount').textContent       = post.likes_count || 0;
  document.getElementById('likeCountBig').textContent    = post.likes_count || 0;

  // Cover
  const cover = document.getElementById('detailCover');
  if (post.image) {
    cover.innerHTML = `<img src="${post.image}" alt="${post.title}" />`;
  } else {
    cover.innerHTML = `<div class="cover-emoji-large">${post.emoji || '📝'}</div>`;
  }

  // Tags
  const tags = (post.tags || []);
  document.getElementById('detailTags').innerHTML = tags
    .map(t => `<span class="tag">${t}</span>`).join('');

  // Body: convert plain text with **bold** and newlines to HTML
  document.getElementById('detailBody').innerHTML = renderContent(post.content);

  // Author card
  document.getElementById('acAvatar').textContent = post.author_initial || (post.author_name?.[0] || 'A');
  document.getElementById('acName').textContent    = post.author_name || 'Anonymous';
};

/* ── Render Content (Markdown-lite) ─────────────────────── */
const renderContent = (text) => {
  if (!text) return '';
  return text
    .split('\n')
    .map(line => {
      if (!line.trim()) return '<br/>';
      // Headings
      if (line.startsWith('### ')) return `<h3>${esc(line.slice(4))}</h3>`;
      if (line.startsWith('## '))  return `<h2>${esc(line.slice(3))}</h2>`;
      if (line.startsWith('# '))   return `<h1>${esc(line.slice(2))}</h1>`;
      // Blockquote
      if (line.startsWith('> '))   return `<blockquote>${esc(line.slice(2))}</blockquote>`;
      // HR
      if (/^---+$/.test(line.trim())) return '<hr/>';
      // Bullet list
      if (/^[-*] /.test(line))    return `<li>${inlineMd(line.slice(2))}</li>`;
      // Numbered list
      if (/^\d+\. /.test(line))   return `<li>${inlineMd(line.replace(/^\d+\.\s/, ''))}</li>`;
      // Code block marker
      if (line.startsWith('```')) return '';
      return `<p>${inlineMd(line)}</p>`;
    })
    .join('');
};

const inlineMd = (text) => {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g,  '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,      '<em>$1</em>')
    .replace(/`(.+?)`/g,        '<code>$1</code>')
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
};

const esc = (str) => str
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

/* ── Table of Contents ──────────────────────────────────── */
const initTOC = () => {
  const body    = document.getElementById('detailBody');
  const tocNav  = document.getElementById('toc');
  const tocCard = document.getElementById('tocCard');
  const headings = body.querySelectorAll('h2, h3');
  if (headings.length < 2) { tocCard.style.display = 'none'; return; }

  headings.forEach((h, i) => {
    const id = `section-${i}`;
    h.id = id;
    const link = document.createElement('a');
    link.href      = `#${id}`;
    link.textContent = h.textContent;
    link.className   = `toc-link toc-${h.tagName.toLowerCase()}`;
    link.onclick = (e) => { e.preventDefault(); h.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    tocNav.appendChild(link);
  });

  // Highlight active section on scroll
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const link = tocNav.querySelector(`[href="#${entry.target.id}"]`);
      if (link) link.classList.toggle('active', entry.isIntersecting);
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  headings.forEach(h => observer.observe(h));
};

/* ── Reading Progress Bar ───────────────────────────────── */
const initReadingProgress = () => {
  const bar = document.getElementById('readingProgress');
  if (!bar) return;
  window.addEventListener('scroll', () => {
    const docH   = document.documentElement.scrollHeight - window.innerHeight;
    const scrollY = window.scrollY;
    bar.style.width = docH > 0 ? `${(scrollY / docH) * 100}%` : '0%';
  });
};

/* ── Likes ──────────────────────────────────────────────── */
const checkLiked = async (postId) => {
  if (!_user) return;
  _liked = await DB.hasLiked(postId, _user.id);
  updateLikeUI();
};

const updateLikeUI = () => {
  const icon    = document.getElementById('likeIcon');
  const iconBig = document.getElementById('likeIconBig');
  const btn     = document.getElementById('likeBtn');
  const btnBig  = document.getElementById('likeBtnBig');
  if (!icon) return;
  icon.textContent    = _liked ? '❤️' : '🤍';
  iconBig.textContent = _liked ? '❤️' : '🤍';
  btn.classList.toggle('liked', _liked);
  btnBig.classList.toggle('liked', _liked);
};

window.handleLike = async () => {
  if (!_user) {
    showToast('Please log in to like posts 🔒', 'info');
    return;
  }
  if (!_post) return;

  const { liked, error } = await DB.toggleLike(_post.id, _user.id);
  if (error) { showToast('Something went wrong', 'error'); return; }

  _liked = liked;
  if (liked) _post.likes_count++; else _post.likes_count = Math.max(0, _post.likes_count - 1);

  document.getElementById('likeCount').textContent    = _post.likes_count;
  document.getElementById('likeCountBig').textContent = _post.likes_count;
  document.getElementById('sideLikes').textContent    = _post.likes_count;
  updateLikeUI();
  showToast(liked ? '❤️ You liked this post!' : '💔 Like removed', liked ? 'success' : 'info');
};

/* ── Share ──────────────────────────────────────────────── */
window.sharePost = () => {
  if (navigator.share && _post) {
    navigator.share({ title: _post.title, text: _post.excerpt, url: window.location.href }).catch(() => {});
  } else {
    copyLink();
  }
};

window.shareTwitter = () => {
  const url  = encodeURIComponent(window.location.href);
  const text = encodeURIComponent(_post?.title || 'Check this out!');
  window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
};

window.copyLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    showToast('🔗 Link copied to clipboard!', 'success');
  } catch {
    showToast('Could not copy link', 'error');
  }
};

/* ── Comments ───────────────────────────────────────────── */
const loadComments = async (postId) => {
  const { data, error } = await DB.getComments(postId);
  _comments = error ? [] : data;
  renderComments();
  updateCommentCount(_comments.length);

  // Show comment form only if logged in
  const user = Auth.current();
  document.getElementById('commentFormWrap').style.display  = user ? '' : 'none';
  document.getElementById('loginToComment').style.display   = user ? 'none' : '';
  if (user) {
    const initial = (user.first_name?.[0] || user.email?.[0] || 'U').toUpperCase();
    document.getElementById('commentAvatar').textContent = initial;
  }
};

const renderComments = () => {
  const list = document.getElementById('commentsList');
  if (!_comments.length) {
    list.innerHTML = `<div class="no-comments">
      <span>💬</span>
      <p>No comments yet. Be the first to share your thoughts!</p>
    </div>`;
    return;
  }
  list.innerHTML = _comments.map(c => {
    const initial  = c.author_name?.[0]?.toUpperCase() || '?';
    const isOwn    = _user && c.user_id === _user.id;
    return `
    <div class="comment-item" id="comment-${c.id}">
      <div class="avatar avatar-sm">${initial}</div>
      <div class="comment-body">
        <div class="comment-header">
          <strong>${esc(c.author_name || 'Anonymous')}</strong>
          <span class="comment-time">${timeAgo(c.created_at)}</span>
          ${isOwn ? `<button class="comment-delete" onclick="deleteComment('${c.id}')">Delete</button>` : ''}
        </div>
        <p class="comment-text">${esc(c.content)}</p>
      </div>
    </div>`;
  }).join('');
};

const updateCommentCount = (n) => {
  document.getElementById('commentCount').textContent = n;
  document.getElementById('sideCmts').textContent     = n;
};

window.submitComment = async (e) => {
  e.preventDefault();
  if (!_user || !_post) return;

  const input   = document.getElementById('commentInput');
  const content = input.value.trim();
  if (!content) return;

  const authorName = `${_user.first_name || ''} ${_user.last_name || ''}`.trim() || _user.email?.split('@')[0] || 'Anonymous';
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true; btn.textContent = 'Posting…';

  const { error } = await DB.addComment(_post.id, _user.id, authorName, content);
  btn.disabled = false; btn.textContent = 'Post Comment';

  if (error) { showToast('Failed to post comment', 'error'); return; }

  input.value = '';
  showToast('💬 Comment posted!', 'success');
  await loadComments(_post.id);
};

window.deleteComment = async (commentId) => {
  if (!confirm('Delete this comment?')) return;
  const { error } = await DB.deleteComment(commentId);
  if (error) { showToast('Failed to delete comment', 'error'); return; }
  _comments = _comments.filter(c => c.id !== commentId);
  renderComments();
  updateCommentCount(_comments.length);
  showToast('Comment deleted', 'success');
};

/* ── Related Posts ──────────────────────────────────────── */
const loadRelatedPosts = async (category, currentId) => {
  const { data } = await DB.getPosts({ category, limit: 4 });
  const related  = (data || []).filter(p => p.id !== currentId).slice(0, 3);
  const container = document.getElementById('relatedPosts');
  if (!related.length) {
    container.innerHTML = '<p style="color:var(--text-muted);font-size:.88rem">No related posts found.</p>';
    return;
  }
  container.innerHTML = related.map(p => `
    <div class="related-item" onclick="navigateTo('${p.id}')">
      <div class="related-emoji">${p.emoji || '📝'}</div>
      <div>
        <div class="related-title">${p.title}</div>
        <div class="related-meta">${p.read_time || 1} min · ${timeAgo(p.created_at)}</div>
      </div>
    </div>`).join('');
};

window.navigateTo = (id) => {
  sessionStorage.setItem('bv_detail_id', id);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  loadPost();
};

/* ── Sidebar Stats ──────────────────────────────────────── */
const updateSideStats = (post) => {
  document.getElementById('sideViews').textContent = (post.views || 0).toLocaleString();
  document.getElementById('sideLikes').textContent = (post.likes_count || 0).toLocaleString();
};

/* ── Not Found ──────────────────────────────────────────── */
const showNotFound = () => {
  document.getElementById('detailSkeleton').style.display = 'none';
  document.getElementById('detailNotFound').style.display  = '';
  document.getElementById('detailContent').style.display   = 'none';
};

/* ── Init ───────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  // Wait for auth state to resolve
  await new Promise(resolve => {
    const { data: { subscription } } = DB.onAuthChange((event, session) => {
      _user = session?.user || null;
      subscription.unsubscribe();
      resolve();
    });
    // Timeout fallback
    setTimeout(resolve, 1500);
  });
  hideLoader();
  await loadPost();
});
