// ============================================================
//  BlogSpace — Auth Guard
//  Include this script on every PROTECTED page (dashboard,
//  create).  It runs before DOMContentLoaded so the page never
//  flashes its content to unauthenticated visitors.
//
//  How it works:
//   1. Synchronously checks the localStorage session (instant).
//   2. If no session → redirect immediately (zero flash).
//   3. After DOM loads → verify the session is still valid via
//      supabaseClient.auth.getUser() (async, server-side for
//      Supabase JWT; local check for Demo Mode).
//   4. If validation fails → redirect to login.
//
//  window.AUTH_GUARD_READY resolves to the verified user object
//  so page scripts can `await window.AUTH_GUARD_READY` instead
//  of repeating their own getUser() call.
// ============================================================

(function () {
  'use strict';

  /* ── 1. Instant synchronous check ─────────────────────── */
  // We read the raw session from localStorage before any JS framework
  // loads. If nothing is there, we redirect immediately — no flash.
  const SESSION_KEY = 'bv_session';
  let _rawSession = null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    _rawSession = raw ? JSON.parse(raw) : null;
  } catch (_) {}

  // For Supabase JWT mode: the client stores its session under a key
  // like `sb-<project>-auth-token`. We detect it heuristically.
  const _hasSupabaseSession = (() => {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('sb-') && k.endsWith('-auth-token'))) return true;
    }
    return false;
  })();

  const _hasAnySession = !!_rawSession || _hasSupabaseSession;

  if (!_hasAnySession) {
    // Redirect instantly — before the page paints.
    const isSubpage = window.location.pathname.includes('/pages/');
    window.location.replace(isSubpage ? 'login.html' : 'pages/login.html');
    // Stop all further script execution on this page.
    throw new Error('[AuthGuard] No session — redirecting to login.');
  }

  /* ── 2. Async deep verification (after scripts load) ───── */
  // This Promise is awaited by page scripts to get the verified user.
  let _resolve, _reject;
  window.AUTH_GUARD_READY = new Promise(function (res, rej) {
    _resolve = res;
    _reject  = rej;
  });

  document.addEventListener('DOMContentLoaded', async function () {
    try {
      // getUser() verifies the JWT server-side (Supabase) or checks the
      // localStorage session integrity (Demo Mode).
      const { data: { user }, error } = await supabaseClient.auth.getUser();

      if (error || !user) {
        // Session is invalid / expired
        _redirectToLogin();
        _reject(new Error('Session invalid'));
        return;
      }

      // Check session expiry for Demo Mode (fallback has no real JWT TTL)
      if (!window.isSupabaseConfigured && _rawSession) {
        if (_isSessionExpired(_rawSession)) {
          supabaseClient.auth.signOut();
          _redirectToLogin();
          _reject(new Error('Session expired'));
          return;
        }
        // Slide the expiry forward on each page load (rolling session)
        _extendSession(_rawSession);
      }

      _resolve(user);
    } catch (err) {
      _redirectToLogin();
      _reject(err);
    }
  });

  /* ── Helpers ────────────────────────────────────────────── */
  function _redirectToLogin() {
    const isSubpage = window.location.pathname.includes('/pages/');
    // Preserve the current URL as a redirect-back param
    const returnTo = encodeURIComponent(window.location.href);
    window.location.replace(
      (isSubpage ? 'login.html' : 'pages/login.html') + '?next=' + returnTo
    );
  }

  // Demo Mode sessions expire after 7 days (rolling)
  const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

  function _isSessionExpired(session) {
    if (!session.created_at && !session.expires_at) return false; // legacy — allow
    const created = session.created_at ? new Date(session.created_at).getTime() : 0;
    return Date.now() - created > SESSION_TTL_MS;
  }

  function _extendSession(session) {
    try {
      session.created_at = new Date().toISOString();
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (_) {}
  }
})();
