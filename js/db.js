// ============================================================
//  BlogSpace — Database Service Layer
//  Wraps supabaseClient calls so the rest of the app only
//  imports from here (easy to swap backend later).
// ============================================================

const DB = {

  /* ── AUTH ──────────────────────────────────────────────── */
  async register({ firstName, lastName, username, email, password }) {
    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: { first_name: firstName, last_name: lastName, username }
      }
    });
    return { data, error };
  },

  async login({ email, password }) {
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    return { data, error };
  },

  async logout() {
    return supabaseClient.auth.signOut();
  },

  async getCurrentUser() {
    const { data: { user } } = await supabaseClient.auth.getUser();
    return user;
  },

  onAuthChange(callback) {
    return supabaseClient.auth.onAuthStateChange(callback);
  },

  /* ── PROFILE ───────────────────────────────────────────── */
  async getProfile(userId) {
    const { data, error } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    return { data, error };
  },

  async upsertProfile(userId, updates) {
    // Use upsert so the row is created if it doesn't exist yet
    const { data, error } = await supabaseClient
      .from('profiles')
      .upsert({ id: userId, ...updates }, { onConflict: 'id' });
    return { data, error };
  },

  /* ── ACCOUNT MANAGEMENT ─────────────────────────────────── */

  /**
   * Change the authenticated user's password.
   * Works for both Supabase JWT and Demo Mode.
   */
  async changePassword(newPassword) {
    if (window.isSupabaseConfigured) {
      const { data, error } = await supabaseClient.auth.updateUser({ password: newPassword });
      return { data, error };
    } else {
      // Demo Mode: update the _password field in bv_users
      try {
        const session = JSON.parse(localStorage.getItem('bv_session') || 'null');
        if (!session?.user?.id) return { data: null, error: { message: 'Not authenticated.' } };
        const users = JSON.parse(localStorage.getItem('bv_users') || '[]');
        const idx = users.findIndex(u => u.id === session.user.id);
        if (idx === -1) return { data: null, error: { message: 'User not found.' } };
        users[idx]._password = newPassword;
        users[idx].updated_at = new Date().toISOString();
        localStorage.setItem('bv_users', JSON.stringify(users));
        return { data: { message: 'Password updated.' }, error: null };
      } catch (e) {
        return { data: null, error: { message: e.message } };
      }
    }
  },

  /**
   * Permanently delete the current user's account and all their posts.
   * In Demo Mode, clears all relevant localStorage data.
   */
  async deleteAccount(userId) {
    if (window.isSupabaseConfigured) {
      // In real Supabase you'd call an Edge Function for this.
      // For now we sign out and advise the user.
      await supabaseClient.auth.signOut();
      return { data: null, error: { message: 'Contact support to fully delete your account.' } };
    } else {
      try {
        // Remove all posts by user
        const posts = JSON.parse(localStorage.getItem('bv_posts') || '[]')
          .filter(p => p.author_id !== userId);
        localStorage.setItem('bv_posts', JSON.stringify(posts));
        // Remove profile
        const profiles = JSON.parse(localStorage.getItem('bv_profiles') || '[]')
          .filter(p => p.id !== userId);
        localStorage.setItem('bv_profiles', JSON.stringify(profiles));
        // Remove user record
        const users = JSON.parse(localStorage.getItem('bv_users') || '[]')
          .filter(u => u.id !== userId);
        localStorage.setItem('bv_users', JSON.stringify(users));
        // Clear session
        localStorage.removeItem('bv_session');
        return { data: { message: 'Account deleted.' }, error: null };
      } catch (e) {
        return { data: null, error: { message: e.message } };
      }
    }
  },

  /* ── POSTS ─────────────────────────────────────────────── */

  /**
   * Get all published posts, ordered by date descending.
   * Supports optional category filter.
   */
  async getPosts({ category = null, search = null, limit = 50 } = {}) {
    let query = supabaseClient
      .from('posts')
      .select('*')
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (category && category !== 'all') {
      query = query.eq('category', category);
    }

    const { data, error } = await query;
    if (error) return { data: [], error };

    // Client-side search filter (Supabase free tier lacks full-text search by default)
    let result = data || [];
    if (search && search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(p =>
        p.title?.toLowerCase().includes(q) ||
        p.excerpt?.toLowerCase().includes(q) ||
        p.author_name?.toLowerCase().includes(q) ||
        (p.tags || []).some(t => t.toLowerCase().includes(q))
      );
    }

    return { data: result, error: null };
  },

  /**
   * Get a single post by ID and increment its view count.
   */
  async getPostById(id) {
    const { data, error } = await supabaseClient
      .from('posts')
      .select('*')
      .eq('id', id)
      .single();

    if (data && !error) {
      // Fire-and-forget view increment
      supabaseClient.rpc('increment_post_views', { pid: id }).catch(() => {});
    }

    return { data, error };
  },

  /**
   * Get posts authored by a specific user.
   */
  async getPostsByUser(userId, { status = null } = {}) {
    let query = supabaseClient
      .from('posts')
      .select('*')
      .eq('author_id', userId)
      .order('created_at', { ascending: false });

    if (status) query = query.eq('status', status);

    const { data, error } = await query;
    return { data: data || [], error };
  },

  /**
   * Create a new post.
   */
  async createPost(postData) {
    const { data, error } = await supabaseClient
      .from('posts')
      .insert(postData);
    return { data, error };
  },

  /**
   * Update an existing post.
   */
  async updatePost(id, updates) {
    const { data, error } = await supabaseClient
      .from('posts')
      .update(updates)
      .eq('id', id);
    return { data, error };
  },

  /**
   * Delete a post.
   */
  async deletePost(id) {
    const { data, error } = await supabaseClient
      .from('posts')
      .delete()
      .eq('id', id);
    return { data, error };
  },

  /* ── LIKES ─────────────────────────────────────────────── */

  /**
   * Toggle a like. Returns { liked: bool }.
   */
  async toggleLike(postId, userId) {
    if (window.isSupabaseConfigured) {
      // Real Supabase: use RPC function
      const { data, error } = await supabaseClient.rpc('toggle_like', { pid: postId, uid: userId });
      return { liked: data, error };
    } else {
      // Fallback: use the simulated rpc
      const { data, error } = await supabaseClient.rpc('toggle_like', { pid: postId, uid: userId });
      return { liked: data, error };
    }
  },

  /**
   * Check if a user has liked a post.
   */
  async hasLiked(postId, userId) {
    const { data } = await supabaseClient
      .from('likes')
      .select('id')
      .eq('post_id', postId)
      .eq('user_id', userId)
      .single();
    return !!data;
  },

  /* ── COMMENTS ──────────────────────────────────────────── */

  async getComments(postId) {
    const { data, error } = await supabaseClient
      .from('comments')
      .select('*')
      .eq('post_id', postId)
      .order('created_at', { ascending: true });
    return { data: data || [], error };
  },

  async addComment(postId, userId, authorName, content) {
    const { data, error } = await supabaseClient
      .from('comments')
      .insert({ post_id: postId, user_id: userId, author_name: authorName, content });
    return { data, error };
  },

  async deleteComment(commentId) {
    const { data, error } = await supabaseClient
      .from('comments')
      .delete()
      .eq('id', commentId);
    return { data, error };
  },
};

// Make DB globally available
window.DB = DB;
