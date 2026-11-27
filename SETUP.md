# BlogSpace × Supabase — Setup Guide

> **TL;DR for demos:** Skip straight to [Demo Mode](#demo-mode-no-setup-needed). The app works out-of-the-box with localStorage.

---

## Demo Mode (No Setup Needed)

Open `index.html` in any browser. Everything works immediately using **localStorage** as the backend.

A yellow banner at the top confirms demo mode is active. All features are available:
- Register & Login  
- Create, edit, delete posts  
- Like posts  
- Comment on posts  
- Dashboard with analytics  
- Individual blog detail pages  

Data persists across page reloads but is **browser-local only**.

---

## Connect to Supabase (Persistent Cloud Database)

### Step 1 — Create a Supabase Project

1. Go to **[supabase.com](https://supabase.com)** → Click **"Start your project"**
2. Sign in with GitHub
3. Click **"New Project"**
4. Fill in:
   - **Name:** `blogspace` (or anything)
   - **Database Password:** save this securely
   - **Region:** choose the closest to you
5. Click **"Create new project"** and wait ~2 minutes

---

### Step 2 — Run the Schema SQL

1. In your Supabase dashboard, click **"SQL Editor"** in the left sidebar
2. Click **"New Query"**
3. Open `supabase/schema.sql` from this project folder
4. Copy the entire contents and paste into the SQL editor
5. Click **"Run"** (or press `Ctrl+Enter`)

You should see: *"Success. No rows returned."*

This creates:
| Table | Purpose |
|-------|---------|
| `profiles` | Extended user info (username, bio, etc.) |
| `posts` | Blog posts with metadata |
| `likes` | Per-user like tracking |
| `comments` | Post comments |

---

### Step 3 — Get Your API Keys

1. In Supabase dashboard → **"Project Settings"** (gear icon, bottom left)
2. Click **"API"** in the left menu
3. Copy:
   - **Project URL** → looks like `https://abcdefgh.supabase.co`
   - **Anon / Public Key** → long `eyJ...` string

---

### Step 4 — Configure the App

Open `supabase/supabase.js` in a text editor and replace the placeholders:

```js
// BEFORE
const SUPABASE_URL      = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

// AFTER (use your actual values)
const SUPABASE_URL      = 'https://abcdefgh.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
```

Save the file. Reload the browser — the yellow demo banner disappears and a green "✅ Supabase connected" message appears in the browser console.

---

### Step 5 — Enable Email Auth (Optional but Recommended)

1. Supabase dashboard → **"Authentication"** → **"Providers"**
2. Make sure **Email** is enabled (it is by default)
3. For local development, disable **"Confirm email"** under  
   **Authentication → Settings → Email** so you can register without an email server

> **Production tip:** Re-enable email confirmation and configure a custom SMTP provider before going live.

---

## Project Structure

```
blog-app/
│
├── index.html                  ← Home page
├── pages/
│   ├── login.html              ← Login page
│   ├── register.html           ← Register page
│   ├── dashboard.html          ← User dashboard
│   ├── create.html             ← Create / edit blog post
│   └── blog.html               ← Individual blog detail page ← NEW
│
├── css/
│   ├── style.css               ← Global styles + variables
│   ├── home.css                ← Home page styles
│   ├── auth.css                ← Login / Register styles
│   ├── dashboard.css           ← Dashboard styles
│   ├── create.css              ← Editor styles
│   └── blog-detail.css         ← Blog detail page styles ← NEW
│
├── js/
│   ├── app.js                  ← Core: auth state, navbar, theme
│   ├── db.js                   ← Database service layer (Supabase wrapper) ← NEW
│   ├── home.js                 ← Home page: load & filter posts
│   ├── blog.js                 ← Blog detail: comments, likes, TOC ← NEW
│   ├── dashboard.js            ← Dashboard: stats, my posts, settings
│   ├── create.js               ← Editor: publish / update posts
│   ├── login.js                ← Login form + Supabase auth ← NEW
│   └── register.js             ← Register form + Supabase auth ← NEW
│
└── supabase/
    ├── schema.sql              ← Run this in Supabase SQL Editor ← NEW
    ├── supabase.js             ← Your API keys go here ← NEW
    └── supabase-fallback.js    ← localStorage fallback client ← NEW
```

---

## Database Schema Overview

```sql
profiles     ← 1:1 with auth.users (auto-created on signup)
posts        ← blog posts (author_id FK → auth.users)
likes        ← UNIQUE(post_id, user_id) prevents double-liking
comments     ← threaded comments per post
```

### Row Level Security Rules

| Table | Read | Write |
|-------|------|-------|
| profiles | Anyone | Own row only |
| posts | Published = anyone; Drafts = author only | Author only |
| likes | Anyone | Authenticated users (own likes) |
| comments | Anyone | Authenticated users (delete own) |

---

## How the Data Flow Works

```
Browser                 supabase.js / supabase-fallback.js
   │                              │
   │   DB.getPosts()              │
   ├─────────────────────────────►│
   │                              │  supabaseClient.from('posts').select()
   │                              ├──────────────────────────────► Supabase DB
   │                              │◄────────────── data / error ──┤
   │◄── { data: [...], error } ──┤
   │
   │   DB.createPost(postData)
   ├─────────────────────────────►│
   │                              │  supabaseClient.from('posts').insert(...)
   │                              ├──────────────────────────────► Supabase DB
```

If `window.isSupabaseConfigured === false`, the fallback client intercepts
every call and reads/writes from `localStorage` instead.

---

## Features Added in This Update

| Feature | Where |
|---------|-------|
| ✅ Supabase Auth (register / login / logout) | `js/login.js`, `js/register.js` |
| ✅ Secure RLS policies on all tables | `supabase/schema.sql` |
| ✅ Posts stored & retrieved from DB | `js/db.js` → `js/home.js` |
| ✅ Individual blog detail page | `pages/blog.html` + `js/blog.js` |
| ✅ Reading progress bar | `css/blog-detail.css` |
| ✅ Auto Table of Contents | `js/blog.js` |
| ✅ Like / Unlike with DB sync | `js/blog.js` + RPC function |
| ✅ Comments (add / delete) | `js/blog.js` |
| ✅ Related posts sidebar | `js/blog.js` |
| ✅ Share buttons (Twitter + copy link) | `js/blog.js` |
| ✅ Dashboard stats from real DB | `js/dashboard.js` |
| ✅ Edit & delete own posts | `js/dashboard.js` |
| ✅ Profile settings saved to DB | `js/dashboard.js` |
| ✅ SEO preview in editor | `js/create.js` |
| ✅ localStorage fallback (zero config) | `supabase/supabase-fallback.js` |

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Posts not loading | Check browser console for Supabase errors. Verify URL & key in `supabase.js` |
| "row not found" on login | Ensure schema.sql was run. Check RLS policies are enabled |
| Email confirmation loop | Disable "Confirm email" in Supabase Auth settings for dev |
| CORS errors | Your Supabase URL might be wrong — it must start with `https://` |
| Data not persisting after refresh | You're in demo mode — configure `supabase.js` with real keys |

---

*Built with HTML, CSS, JavaScript + Supabase*
