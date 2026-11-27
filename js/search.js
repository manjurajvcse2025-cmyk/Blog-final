// ============================================================
//  BlogSpace — Search Page
// ============================================================

const CATEGORIES_SEARCH = ['All','Technology','Design','Programming','Business',
  'Lifestyle','Science','Health','Travel','Food','Gaming','Education','Finance'];

let _allSearchPosts = [];
let _searchQuery    = '';
let _searchCat      = 'All';
let _searchSort     = 'newest';
let _searchCount    = 9;

/* ── Render card (same structure as home.js) ── */
const renderSearchCard = (post) => {
  const imgEl = post.image || post.cover_image
    ? `<img src="${post.image || post.cover_image}" alt="${post.title}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"/>`
    : '';
  const emojiCover = `<div class="card-emoji-cover" style="display:${(post.image||post.cover_image)?'none':'flex'}">${post.emoji||'📝'}</div>`;
  const tags = (post.tags||[]).slice(0,3).map(t=>`<span class="tag">${t}</span>`).join('');
  return `
  <article class="post-card" onclick="openBlogDetail('${post.id}')">
    <div class="post-card-image">
      ${imgEl}${emojiCover}
      <span class="post-category-badge">${post.category||''}</span>
    </div>
    <div class="post-card-body">
      <h3 class="post-title">${post.title}</h3>
      <p class="post-excerpt">${post.excerpt||''}</p>
      <div class="post-tags">${tags}</div>
      <div class="post-meta">
        <div class="post-author">
          <div class="avatar avatar-sm">${post.author_initial||(post.author_name?.[0]||'A')}</div>
          <span>${post.author_name||'Anonymous'}</span>
        </div>
        <div class="post-stats">
          <span>⏱ ${post.read_time||1} min</span>
          <span>❤️ ${(post.likes_count||0).toLocaleString()}</span>
          <span>👁 ${(post.views||0).toLocaleString()}</span>
        </div>
      </div>
      <div class="post-date">${timeAgo(post.created_at)}</div>
    </div>
  </article>`;
};

/* ── Filter + sort ── */
const getFilteredSearchPosts = () => {
  let posts = [..._allSearchPosts];
  if (_searchCat && _searchCat !== 'All') {
    posts = posts.filter(p => p.category === _searchCat);
  }
  if (_searchQuery.trim()) {
    const q = _searchQuery.toLowerCase();
    posts = posts.filter(p =>
      p.title?.toLowerCase().includes(q) ||
      p.excerpt?.toLowerCase().includes(q) ||
      p.author_name?.toLowerCase().includes(q) ||
      (p.tags||[]).some(t => t.toLowerCase().includes(q))
    );
  }
  // Sort
  if (_searchSort === 'newest') posts.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
  if (_searchSort === 'oldest') posts.sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
  if (_searchSort === 'liked')  posts.sort((a,b)=>(b.likes_count||0)-(a.likes_count||0));
  if (_searchSort === 'viewed') posts.sort((a,b)=>(b.views||0)-(a.views||0));
  if (_searchSort === 'commented') posts.sort((a,b)=>(b.comments_count||0)-(a.comments_count||0));
  return posts;
};

const renderSearchResults = () => {
  const grid    = document.getElementById('searchGrid');
  const empty   = document.getElementById('searchEmpty');
  const count   = document.getElementById('resultsCount');
  const loadBtn = document.getElementById('loadMoreSearch');
  if (!grid) return;

  const all     = getFilteredSearchPosts();
  const visible = all.slice(0, _searchCount);

  const qLabel = _searchQuery ? ` for "${_searchQuery}"` : '';
  const catLabel = _searchCat !== 'All' ? ` in ${_searchCat}` : '';
  if (count) count.textContent = `${all.length} article${all.length !== 1 ? 's' : ''}${qLabel}${catLabel}`;

  if (!all.length) {
    grid.innerHTML = '';
    if (empty) empty.style.display = '';
    if (loadBtn) loadBtn.style.display = 'none';
    return;
  }
  if (empty) empty.style.display = 'none';
  grid.innerHTML = visible.map(renderSearchCard).join('');
  if (loadBtn) loadBtn.style.display = all.length > _searchCount ? '' : 'none';

  // Animate
  grid.querySelectorAll('.post-card').forEach((card, i) => {
    card.style.animationDelay = `${i * 50}ms`;
    card.classList.add('card-appear');
  });

  // Update URL
  const params = new URLSearchParams();
  if (_searchQuery) params.set('q', _searchQuery);
  if (_searchCat !== 'All') params.set('cat', _searchCat);
  if (_searchSort !== 'newest') params.set('sort', _searchSort);
  history.replaceState(null, '', `?${params.toString()}`);
};

/* ── Category pills ── */
const renderCatPills = () => {
  const container = document.getElementById('catFilter');
  if (!container) return;
  container.innerHTML = CATEGORIES_SEARCH.map(cat => `
    <button class="cat-pill ${cat === _searchCat ? 'active' : ''}" data-cat="${cat}">${cat}</button>
  `).join('');
  container.querySelectorAll('.cat-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      _searchCat = btn.dataset.cat;
      _searchCount = 9;
      renderCatPills();
      renderSearchResults();
    });
  });
};

/* ── Open blog detail ── */
window.openBlogDetail = (id) => {
  sessionStorage.setItem('bv_detail_id', id);
  window.location.href = 'blog.html';
};

/* ── Init ── */
document.addEventListener('DOMContentLoaded', async () => {
  showLoader();

  // Read URL params
  const params = new URLSearchParams(location.search);
  _searchQuery = params.get('q') || '';
  _searchCat   = params.get('cat') || 'All';
  _searchSort  = params.get('sort') || 'newest';

  if (_searchQuery && document.getElementById('mainSearch')) {
    document.getElementById('mainSearch').value = _searchQuery;
  }
  if (_searchSort && document.getElementById('sortBy')) {
    document.getElementById('sortBy').value = _searchSort;
  }

  // Load posts
  const { data, error } = await DB.getPosts({ limit: 500 });
  hideLoader();
  if (error) { showToast('Failed to load posts', 'error'); return; }
  _allSearchPosts = (data || []).filter(p => p.status === 'published' || !p.status);

  renderCatPills();
  renderSearchResults();

  // Search input
  let debounce;
  const searchEl = document.getElementById('mainSearch');
  if (searchEl) {
    searchEl.addEventListener('input', () => {
      clearTimeout(debounce);
      const clearBtn = document.getElementById('clearSearch');
      if (clearBtn) clearBtn.style.display = searchEl.value ? '' : 'none';
      debounce = setTimeout(() => {
        _searchQuery = searchEl.value;
        _searchCount = 9;
        renderSearchResults();
      }, 300);
    });
    searchEl.addEventListener('keydown', e => {
      if (e.key === 'Escape') { searchEl.value = ''; _searchQuery = ''; renderSearchResults(); }
    });
  }

  // Clear button
  document.getElementById('clearSearch')?.addEventListener('click', () => {
    if (searchEl) searchEl.value = '';
    _searchQuery = '';
    _searchCount = 9;
    document.getElementById('clearSearch').style.display = 'none';
    renderSearchResults();
  });

  // Sort
  document.getElementById('sortBy')?.addEventListener('change', e => {
    _searchSort = e.target.value;
    _searchCount = 9;
    renderSearchResults();
  });

  // Load more
  document.getElementById('loadMoreSearch')?.addEventListener('click', () => {
    _searchCount += 9;
    renderSearchResults();
  });
});
