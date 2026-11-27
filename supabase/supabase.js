// =============================================================================
// supabase.js — Supabase client initialization
// Loaded via <script> tag AFTER the Supabase CDN script, so the global
// `supabase` object (from @supabase/supabase-js) is already available.
// =============================================================================

// ---------------------------------------------------------------------------
// CONFIGURATION — REPLACE THESE VALUES WITH YOUR OWN PROJECT CREDENTIALS
// Get them from: https://supabase.com/dashboard → Project Settings → API
// ---------------------------------------------------------------------------

/** @type {string} Your Supabase project URL — REPLACE WITH YOUR VALUE */
const SUPABASE_URL = 'https://your-project-id.supabase.co'; // REPLACE WITH YOUR VALUE

/** @type {string} Your Supabase anon/public API key — REPLACE WITH YOUR VALUE */
const SUPABASE_ANON_KEY = 'your-anon-key-here'; // REPLACE WITH YOUR VALUE

// ---------------------------------------------------------------------------
// Detect whether the developer has supplied real credentials.
// We consider the config unconfigured if either value still matches the
// placeholder strings above.
// ---------------------------------------------------------------------------
const _PLACEHOLDER_URL  = 'https://your-project-id.supabase.co';
const _PLACEHOLDER_KEY  = 'your-anon-key-here';

/**
 * `true` only when both SUPABASE_URL and SUPABASE_ANON_KEY have been
 * replaced with real project credentials.
 * @type {boolean}
 */
window.isSupabaseConfigured =
  SUPABASE_URL  !== _PLACEHOLDER_URL &&
  SUPABASE_ANON_KEY !== _PLACEHOLDER_KEY &&
  SUPABASE_URL.startsWith('https://') &&
  SUPABASE_ANON_KEY.length > 20;

// ---------------------------------------------------------------------------
// Create and expose the Supabase client (or warn if not configured).
// ---------------------------------------------------------------------------
if (window.isSupabaseConfigured) {
  /**
   * The initialised Supabase client.
   * Available globally as `window.supabaseClient`.
   * @type {import('@supabase/supabase-js').SupabaseClient}
   */
  window.supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      // Persist the session in localStorage so the user stays logged in
      // across page refreshes.
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  console.info('[Supabase] Client initialised successfully.');
} else {
  // ---------------------------------------------------------------------------
  // WARN: The app will fall back to the localStorage-based SupabaseFallback
  // shim (supabase-fallback.js).  Data stored there is local only and is NOT
  // synced to any server.
  // ---------------------------------------------------------------------------
  console.warn(
    '[Supabase] ⚠️  Supabase is NOT configured.\n' +
    'Open supabase/supabase.js and replace SUPABASE_URL and SUPABASE_ANON_KEY\n' +
    'with your real project credentials from https://supabase.com/dashboard.\n' +
    'The app will run in offline/localStorage-fallback mode until then.'
  );

  // Set to null so other modules can safely check `window.supabaseClient`.
  window.supabaseClient = null;
}
