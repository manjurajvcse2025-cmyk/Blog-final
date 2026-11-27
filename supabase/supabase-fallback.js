// =============================================================================
// supabase-fallback.js — localStorage-based Supabase API shim
//
// Provides `window.SupabaseFallback`, a drop-in replacement for the Supabase
// client that stores all data in the browser's localStorage.  This is used
// automatically when Supabase is not configured (window.isSupabaseConfigured
// is false).
//
// ⚠️  DATA IS LOCAL ONLY — nothing is synced to a server.
// =============================================================================

(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  /** Generate a simple UUID-like id string. */
  function _uuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  /** Current ISO timestamp string. */
  function _now() {
    return new Date().toISOString();
  }

  /**
   * Read a JSON array from localStorage, defaulting to [].
   * @param {string} key
   * @returns {Array}
   */
  function _load(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  /**
   * Persist a value as JSON to localStorage.
   * @param {string} key
   * @param {*} value
   */
  function _save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  /** localStorage key where the active session object is kept. */
  const SESSION_KEY = 'bv_session';

  /** Read the active session (or null). */
  function _getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  /** Persist a session object (pass null to clear). */
  function _setSession(session) {
    if (session === null) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      _save(SESSION_KEY, session);
    }
  }

  // ---------------------------------------------------------------------------
  // Pre-seed sample blog posts if the bv_posts store is empty
  // ---------------------------------------------------------------------------
  (function _seedPosts() {
    const existing = _load('bv_posts');
    if (existing.length > 0) return; // already seeded

    const samplePosts = [
      {
        id: _uuid(), title: 'Getting Started with Supabase',
        content: '## Introduction\n\nSupabase is an open-source Firebase alternative built on PostgreSQL. It provides auth, a real-time database, storage, and auto-generated APIs.\n\n## Setting Up\n\nCreate your first project at app.supabase.com and connect it to your web app in minutes.\n\n## Conclusion\n\nSupabase makes backend development fast and enjoyable for all developers.',
        excerpt: 'A beginner-friendly introduction to Supabase and its core features.',
        image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800',
        cover_image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800',
        author_id: 'seed-author-1', author_name: 'Alex Johnson', author_initial: 'A',
        status: 'published', published: true, category: 'Technology', emoji: 'ðŸ—„ï¸', read_time: 5,
        tags: ['supabase', 'database', 'tutorial'],
        created_at: new Date(Date.now() - 6*86400000).toISOString(),
        updated_at: new Date(Date.now() - 6*86400000).toISOString(),
        likes_count: 42, comments_count: 7, views: 1240,
      },
      {
        id: _uuid(), title: 'Building a Blog with Vanilla JavaScript',
        content: '## Zero-Dependency Architecture\n\nModern browsers ship with everything you need to build a fully functional, interactive single-page application.\n\n## Routing and Components\n\nThis tutorial demonstrates components, routing, and async data fetching while keeping the bundle size at zero.\n\n## Takeaways\n\nLearn JavaScript fundamentals deeply before reaching for a framework.',
        excerpt: 'Zero-dependency blog app architecture using plain HTML, CSS, and JS.',
        image: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=800',
        cover_image: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=800',
        author_id: 'seed-author-1', author_name: 'Alex Johnson', author_initial: 'A',
        status: 'published', published: true, category: 'Programming', emoji: 'âŒ¨ï¸', read_time: 7,
        tags: ['javascript', 'vanilla', 'web'],
        created_at: new Date(Date.now() - 5*86400000).toISOString(),
        updated_at: new Date(Date.now() - 5*86400000).toISOString(),
        likes_count: 31, comments_count: 4, views: 876,
      },
      {
        id: _uuid(), title: 'CSS Grid vs Flexbox: When to Use Each',
        content: '## Two Layout Paradigms\n\nBoth CSS Grid and Flexbox solve layout problems, but excel in different scenarios.\n\n## Grid\n\nGrid is ideal for two-dimensional layouts (rows AND columns).\n\n## Flexbox\n\nFlexbox shines for one-dimensional arrangements like nav bars and card rows.\n\n## Combining Both\n\nUse Grid for the page shell, Flexbox for the components inside it.',
        excerpt: 'A practical guide to choosing between CSS Grid and Flexbox.',
        image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800',
        cover_image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800',
        author_id: 'seed-author-2', author_name: 'Sara Chen', author_initial: 'S',
        status: 'published', published: true, category: 'Design', emoji: 'ðŸŽ¨', read_time: 6,
        tags: ['css', 'layout', 'design'],
        created_at: new Date(Date.now() - 4*86400000).toISOString(),
        updated_at: new Date(Date.now() - 4*86400000).toISOString(),
        likes_count: 58, comments_count: 12, views: 2103,
      },
      {
        id: _uuid(), title: 'Authentication Best Practices for Web Apps',
        content: '## Why Auth Matters\n\nSecuring user accounts is non-trivial.\n\n## Key Patterns\n\nThis post covers: password hashing, JWT vs session cookies, refresh-token rotation, PKCE for OAuth, and account enumeration attacks.\n\n## Third-Party Providers\n\nConsider Supabase Auth, Auth0, or Clerk before rolling your own to save months of work.',
        excerpt: 'Essential security patterns every web developer should know.',
        image: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800',
        cover_image: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800',
        author_id: 'seed-author-2', author_name: 'Sara Chen', author_initial: 'S',
        status: 'published', published: true, category: 'Technology', emoji: 'ðŸ”', read_time: 9,
        tags: ['security', 'auth', 'backend'],
        created_at: new Date(Date.now() - 3*86400000).toISOString(),
        updated_at: new Date(Date.now() - 3*86400000).toISOString(),
        likes_count: 76, comments_count: 19, views: 3450,
      },
      {
        id: _uuid(), title: 'Optimising Web Performance: A Checklist',
        content: '## Why Performance Matters\n\nPage speed directly affects user retention and SEO rankings.\n\n## The Checklist\n\n- Image optimisation: WebP, lazy loading, srcset\n- Critical CSS inlining\n- Font subsetting\n- HTTP/2 and service-worker caching\n\n## Measuring\n\nUse Lighthouse, Web Vitals, and PageSpeed Insights to find the highest-impact fixes.',
        excerpt: 'Actionable performance wins from quick gains to deep architectural changes.',
        image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800',
        cover_image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800',
        author_id: 'seed-author-1', author_name: 'Alex Johnson', author_initial: 'A',
        status: 'published', published: true, category: 'Programming', emoji: 'âš¡', read_time: 8,
        tags: ['performance', 'web', 'optimisation'],
        created_at: new Date(Date.now() - 2*86400000).toISOString(),
        updated_at: new Date(Date.now() - 2*86400000).toISOString(),
        likes_count: 93, comments_count: 24, views: 4210,
      },
      {
        id: _uuid(), title: 'The Art of Writing Clean Code',
        content: '## What is Clean Code?\n\nClean code is about empathy for the next developer (often future-you).\n\n## Principles\n\nMeaningful names, small focused functions, no misleading comments, single-responsibility at every scale.\n\n## Recommended Reading\n\n- Clean Code by Robert C. Martin\n- A Philosophy of Software Design by John Ousterhout\n\n## Summary\n\nWrite code for humans first, computers second.',
        excerpt: 'Timeless principles for writing code that is easy to read and maintain.',
        image: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=800',
        cover_image: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=800',
        author_id: 'seed-author-3', author_name: 'Marcus Lee', author_initial: 'M',
        status: 'published', published: true, category: 'Programming', emoji: 'âœ¨', read_time: 10,
        tags: ['clean-code', 'best-practices', 'engineering'],
        created_at: new Date(Date.now() - 1*86400000).toISOString(),
        updated_at: new Date(Date.now() - 1*86400000).toISOString(),
        likes_count: 115, comments_count: 33, views: 5900,
      },
    ];
    _save('bv_posts', samplePosts);
    console.info('[SupabaseFallback] Seeded bv_posts with 6 sample posts.');
  })();

  // ---------------------------------------------------------------------------
  // Query builder
  // ---------------------------------------------------------------------------

  /**
   * Creates a chainable query builder that operates on a localStorage table.
   *
   * Supported chain:
   *   from(table).select(cols).eq(col,val).order(col,{ascending}).limit(n)
   *   from(table).insert(row)
   *   from(table).update(updates).eq(col,val)
   *   from(table).delete().eq(col,val)
   *   ...any of the above .single()
   *
   * Every terminal call returns a Promise<{ data, error }>.
   *
   * @param {string} table
   * @returns {QueryBuilder}
   */
  function _createQueryBuilder(table) {
    const storageKey = 'bv_' + table;

    // Internal state accumulated as the chain is built.
    const state = {
      operation: null,   // 'select' | 'insert' | 'update' | 'delete' | 'upsert'
      selectCols: '*',
      filters: [],       // [{ col, val }]
      orderCol: null,
      orderAsc: true,
      limitN: null,
      isSingle: false,
      insertRow: null,
      updateData: null,
      upsertConflict: 'id',
    };

    /**
     * Execute the accumulated query and return { data, error }.
     * @returns {Promise<{ data: any, error: null|Error }>}
     */
    async function _execute() {
      try {
        let rows = _load(storageKey);

        if (state.operation === 'insert') {
          const newRow = Object.assign(
            {
              id: _uuid(),
              created_at: _now(),
              updated_at: _now(),
            },
            state.insertRow
          );
          rows.push(newRow);
          _save(storageKey, rows);
          return { data: [newRow], error: null };
        }

        
        if (state.operation === 'upsert') {
          var conflictCol = state.upsertConflict || 'id';
          var conflictVal = state.insertRow[conflictCol];
          var existingIdx = -1;
          for (var _ui = 0; _ui < rows.length; _ui++) {
            if (rows[_ui][conflictCol] === conflictVal) { existingIdx = _ui; break; }
          }
          if (existingIdx !== -1) {
            rows[existingIdx] = Object.assign({}, rows[existingIdx], state.insertRow, { updated_at: _now() });
            _save(storageKey, rows);
            return { data: [rows[existingIdx]], error: null };
          } else {
            var newUpsertRow = Object.assign({ id: _uuid(), created_at: _now(), updated_at: _now() }, state.insertRow);
            rows.push(newUpsertRow);
            _save(storageKey, rows);
            return { data: [newUpsertRow], error: null };
          }
        }
if (state.operation === 'update') {
          let updated = [];
          rows = rows.map(function (row) {
            const matches = state.filters.every(function (f) {
              return row[f.col] === f.val;
            });
            if (matches) {
              const updatedRow = Object.assign({}, row, state.updateData, {
                updated_at: _now(),
              });
              updated.push(updatedRow);
              return updatedRow;
            }
            return row;
          });
          _save(storageKey, rows);
          return { data: updated, error: null };
        }

        if (state.operation === 'delete') {
          let deleted = [];
          const remaining = rows.filter(function (row) {
            const matches = state.filters.every(function (f) {
              return row[f.col] === f.val;
            });
            if (matches) {
              deleted.push(row);
              return false;
            }
            return true;
          });
          _save(storageKey, remaining);
          return { data: deleted, error: null };
        }

        // --- SELECT ---
        // Apply filters
        let results = rows.filter(function (row) {
          return state.filters.every(function (f) {
            return row[f.col] === f.val;
          });
        });

        // Apply ordering
        if (state.orderCol) {
          const col = state.orderCol;
          const asc = state.orderAsc;
          results = results.slice().sort(function (a, b) {
            if (a[col] < b[col]) return asc ? -1 : 1;
            if (a[col] > b[col]) return asc ? 1 : -1;
            return 0;
          });
        }

        // Apply limit
        if (state.limitN !== null) {
          results = results.slice(0, state.limitN);
        }

        // Apply column projection (simple: either '*' or comma-separated cols)
        if (state.selectCols !== '*') {
          const cols = state.selectCols.split(',').map(function (c) { return c.trim(); });
          results = results.map(function (row) {
            const projected = {};
            cols.forEach(function (c) {
              if (Object.prototype.hasOwnProperty.call(row, c)) {
                projected[c] = row[c];
              }
            });
            return projected;
          });
        }

        if (state.isSingle) {
          if (results.length === 0) {
            return { data: null, error: { message: 'No rows found', code: 'PGRST116' } };
          }
          return { data: results[0], error: null };
        }

        return { data: results, error: null };
      } catch (err) {
        return { data: null, error: err };
      }
    }

    // The builder object — every method returns `this` for chaining, except
    // the terminal methods that return a Promise.
    const builder = {
      // ---- operation starters ----

      select: function (cols) {
        state.operation = 'select';
        state.selectCols = cols || '*';
        return this;
      },

      insert: function (row) {
        state.operation = 'insert';
        state.insertRow = row;
        // insert is immediately executable but still chainable via .select()
        return this;
      },

      update: function (updates) {
        state.operation = 'update';
        state.updateData = updates;
        return this;
      },

      delete: function () {
        state.operation = 'delete';
        return this;
      },

      /**
       * upsert(row, { onConflict: 'col' }) — insert or update if the conflict
       * column already exists in the store. Mirrors the Supabase upsert API.
       */
      upsert: function (row, opts) {
        state.operation = 'upsert';
        state.insertRow = row;
        state.upsertConflict = (opts && opts.onConflict) || 'id';
        return this;
      },

      // ---- chain modifiers ----

      eq: function (col, val) {
        state.filters.push({ col: col, val: val });
        return this;
      },

      order: function (col, opts) {
        state.orderCol = col;
        state.orderAsc = opts && opts.ascending === false ? false : true;
        return this;
      },

      limit: function (n) {
        state.limitN = n;
        return this;
      },

      single: function () {
        state.isSingle = true;
        // single() is a terminal — execute and return the Promise
        return _execute();
      },

      // ---- Promise interface ----
      // Calling .then() / .catch() / .finally() makes the builder thenable,
      // so callers can `await from('table').select()...` without calling an
      // explicit execute() method.
      then: function (resolve, reject) {
        return _execute().then(resolve, reject);
      },
      catch: function (reject) {
        return _execute().catch(reject);
      },
      finally: function (fn) {
        return _execute().finally(fn);
      },
    };

    return builder;
  }

  // ---------------------------------------------------------------------------
  // Auth module
  // ---------------------------------------------------------------------------

  const _auth = {
    /**
     * Register a new user.
     * @param {{ email: string, password: string, options?: { data?: object } }} params
     * @returns {Promise<{ data: { user: object }, error: null|object }>}
     */
    signUp: async function ({ email, password, options }) {
      if (!email || !password) {
        return { data: null, error: { message: 'Email and password are required.' } };
      }

      const users = _load('bv_users');
      const existing = users.find(function (u) { return u.email === email; });
      if (existing) {
        return { data: null, error: { message: 'User already registered.' } };
      }

      const meta = (options && options.data) ? options.data : {};

      const user = {
        id: _uuid(),
        email: email,
        // ⚠️ Storing password in plain text is for demo/offline use ONLY.
        // Never do this in production.
        _password: password,
        created_at: _now(),
        user_metadata: meta,
        app_metadata: {},
        role: 'authenticated',
      };

      users.push(user);
      _save('bv_users', users);

      // Also create a matching profile row with first_name / last_name support
      const profiles = _load('bv_profiles');
      // Remove any stale profile for this id (shouldn't exist, but be safe)
      const cleanProfiles = profiles.filter(function (p) { return p.id !== user.id; });
      cleanProfiles.push({
        id:         user.id,
        username:   meta.username   || email.split('@')[0],
        first_name: meta.first_name || '',
        last_name:  meta.last_name  || '',
        full_name:  (meta.first_name || '') + ' ' + (meta.last_name || ''),
        avatar_url: '',
        bio:        '',
        website:    '',
        twitter:    '',
        created_at: _now(),
        updated_at: _now(),
      });
      _save('bv_profiles', cleanProfiles);

      // Auto sign-in after registration
      const session = { user: user, access_token: _uuid(), created_at: _now() };
      _setSession(session);

      // Notify listeners
      _notifyAuthListeners('SIGNED_IN', user);

      const publicUser = _stripPassword(user);
      return { data: { user: publicUser }, error: null };
    },

    /**
     * Sign in an existing user with email + password.
     * @param {{ email: string, password: string }} params
     * @returns {Promise<{ data: { user: object, session: object }, error: null|object }>}
     */
    signInWithPassword: async function ({ email, password }) {
      const users = _load('bv_users');
      const user = users.find(function (u) {
        return u.email === email && u._password === password;
      });

      if (!user) {
        return { data: null, error: { message: 'Invalid login credentials.' } };
      }

      const session = { user: user, access_token: _uuid(), created_at: _now() };
      _setSession(session);

      _notifyAuthListeners('SIGNED_IN', user);

      const publicUser = _stripPassword(user);
      return { data: { user: publicUser, session: { access_token: session.access_token } }, error: null };
    },

    /**
     * Sign the current user out and clear the session.
     * @returns {Promise<{ error: null }>}
     */
    signOut: async function () {
      _setSession(null);
      _notifyAuthListeners('SIGNED_OUT', null);
      return { error: null };
    },

    /**
     * Return the currently authenticated user (or null).
     * @returns {Promise<{ data: { user: object|null } }>}
     */
    getUser: async function () {
      const session = _getSession();
      if (!session) return { data: { user: null } };
      return { data: { user: _stripPassword(session.user) } };
    },

    /**
     * Register an auth-state change listener.
     * The callback is invoked immediately with the current state, and again
     * on every subsequent sign-in / sign-out.
     *
     * @param {function(string, object|null): void} callback
     * @returns {{ data: { subscription: { unsubscribe: function } } }}
     */
    onAuthStateChange: function (callback) {
      // Fire immediately with the current state
      const session = _getSession();
      const event = session ? 'SIGNED_IN' : 'SIGNED_OUT';
      // Mimic real Supabase: second arg is a session object { user } or null
      const sessionArg = session ? { user: _stripPassword(session.user), access_token: session.access_token } : null;
      try { callback(event, sessionArg); } catch (_) {}

      // Register for future changes
      _authListeners.push(callback);

      return {
        data: {
          subscription: {
            unsubscribe: function () {
              const idx = _authListeners.indexOf(callback);
              if (idx !== -1) _authListeners.splice(idx, 1);
            },
          },
        },
      };
    },

    /**
     * Update the current user's attributes (password / email).
     * Demo Mode: updates _password in bv_users storage.
     */
    updateUser: async function (updates) {
      const session = _getSession();
      if (!session || !session.user) {
        return { data: null, error: { message: 'Not authenticated.' } };
      }
      const users = _load('bv_users');
      const idx = users.findIndex(function (u) { return u.id === session.user.id; });
      if (idx === -1) return { data: null, error: { message: 'User not found.' } };
      if (updates.password) users[idx]._password = updates.password;
      if (updates.email)    { users[idx].email = updates.email; session.user.email = updates.email; }
      users[idx].updated_at = _now();
      _save('bv_users', users);
      session.user = users[idx];
      _setSession(session);
      return { data: { user: _stripPassword(users[idx]) }, error: null };
    },
  };

  /** Active auth-state listeners. */
  const _authListeners = [];

  /** Notify all registered auth listeners of a state change. */
  function _notifyAuthListeners(event, user) {
    // Build a session-shaped object so callers can do session?.user
    const sessionArg = user ? { user: user, access_token: 'local' } : null;
    _authListeners.forEach(function (cb) {
      try { cb(event, sessionArg); } catch (_) {}
    });
  }

  /** Return a copy of a user object without the internal _password field. */
  function _stripPassword(user) {
    if (!user) return null;
    const copy = Object.assign({}, user);
    delete copy._password;
    return copy;
  }

  // ---------------------------------------------------------------------------
  // Public API — window.SupabaseFallback
  // ---------------------------------------------------------------------------

  /**
   * localStorage-based Supabase client shim.
   *
   * Usage:
   *   const client = window.isSupabaseConfigured
   *     ? window.supabaseClient
   *     : window.SupabaseFallback;
   *
   *   await client.from('posts').select('*').order('created_at', { ascending: false });
   *   await client.auth.signUp({ email, password });
   */
  window.SupabaseFallback = {
    /**
     * Returns a chainable query builder for the given table.
     * Tables are stored in localStorage as `bv_<table>`.
     *
     * Supported tables: posts, profiles, likes, comments
     * (any table name works; storage key is always bv_<table>)
     *
     * @param {string} table
     * @returns {QueryBuilder}
     */
    from: function (table) {
      return _createQueryBuilder(table);
    },

    /**
     * Simulate Supabase RPC calls in localStorage mode.
     * Supported functions: toggle_like, increment_post_views
     */
    rpc: function (fn, params) {
      return {
        then: function (resolve, reject) {
          return _rpc(fn, params).then(resolve, reject);
        },
        catch: function (reject) {
          return _rpc(fn, params).catch(reject);
        },
      };
    },

    /** Auth helpers. */
    auth: _auth,
  };

  async function _rpc(fn, params) {
    if (fn === 'increment_post_views') {
      const posts = _load('bv_posts');
      const idx = posts.findIndex(function (p) { return p.id === params.pid; });
      if (idx !== -1) {
        posts[idx].views = (posts[idx].views || 0) + 1;
        _save('bv_posts', posts);
      }
      return { data: null, error: null };
    }

    if (fn === 'toggle_like') {
      const likes = _load('bv_likes');
      const existing = likes.findIndex(function (l) {
        return l.post_id === params.pid && l.user_id === params.uid;
      });
      let liked;
      if (existing !== -1) {
        likes.splice(existing, 1);
        liked = false;
      } else {
        likes.push({ id: _uuid(), post_id: params.pid, user_id: params.uid, created_at: _now() });
        liked = true;
      }
      _save('bv_likes', likes);
      // Sync likes_count on the post
      const posts = _load('bv_posts');
      const pidx = posts.findIndex(function (p) { return p.id === params.pid; });
      if (pidx !== -1) {
        const count = likes.filter(function (l) { return l.post_id === params.pid; }).length;
        posts[pidx].likes_count = count;
        _save('bv_posts', posts);
      }
      return { data: liked, error: null };
    }

    return { data: null, error: { message: 'Unknown RPC: ' + fn } };
  }

  console.info('[SupabaseFallback] Offline localStorage shim loaded.');

  // If Supabase is not configured, automatically wire up this shim as the
  // global supabaseClient so the rest of the app works without any changes.
  if (!window.supabaseClient) {
    window.supabaseClient = window.SupabaseFallback;
    console.info('[SupabaseFallback] Running in Demo Mode (localStorage). Configure supabase/supabase.js to use a real database.');
  }
})();
