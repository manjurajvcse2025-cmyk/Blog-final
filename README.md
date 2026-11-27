# ✍️ BlogSpace — Full Stack Blog Application

<div align="center">

![BlogSpace Banner](https://img.shields.io/badge/BlogSpace-Full%20Stack%20Blog-6c63ff?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0xOSAzSDVjLTEuMSAwLTIgLjktMiAydjE0YzAgMS4xLjkgMiAyIDJoMTRjMS4xIDAgMi0uOSAyLTJWNWMwLTEuMS0uOS0yLTItMnptLTUgMTRIN3YtMmg3djJ6bTMtNEg3di0yaDEwdjJ6bTAtNEg3VjdoMTB2MnoiLz48L3N2Zz4=)
![HTML](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=flat-square&logo=netlify&logoColor=white)

**A modern, fully-featured blog platform built with pure HTML, CSS & JavaScript.**  
Works instantly out of the box — no build tools, no npm, no frameworks required.

[🚀 Live Demo](#deployment) · [📖 Features](#features) · [⚡ Quick Start](#getting-started) · [🗄️ Supabase Setup](#option-b-connect-supabase-production)

</div>

---

## 📸 Overview

BlogSpace is a production-ready blog application supporting:
- **Full CRUD** — Create, Read, Update and Delete blog posts with a rich in-browser editor
- **User Authentication** — JWT session management (Supabase) with a localStorage fallback for instant demo use
- **Dashboard** — Personal analytics, post management, profile settings, and account controls
- **Search & Filters** — Full-text search with category filtering and sort options
- **Dark Mode** — System-aware theme with manual toggle
- **Mobile Responsive** — Fully responsive across phones, tablets, and desktops

---

## ✨ Features

### 📝 Blog Management (CRUD)
| Feature | Description |
|---------|-------------|
| Create Post | Rich text editor with formatting toolbar, cover image, tags, category, SEO meta, and publish/draft toggle |
| Read Posts | Home feed with pagination, blog detail page with estimated read time and view counter |
| Update Post | Edit any of your posts; changes update live |
| Delete Post | Soft confirmation modal before permanent deletion |
| Quick Status Toggle | Switch posts between Published ↔ Draft from the dashboard |
| Export Data | Download all your posts and profile as a JSON file |

### 🔍 Search & Discovery
| Feature | Description |
|---------|-------------|
| Full-text Search | Search by title, content, author, or tags |
| Category Filter | Filter posts by category pill (Technology, Lifestyle, etc.) |
| Sort Options | Sort by newest, oldest, most liked, most viewed, most commented |
| Load More | Paginated results with a "Load More" button |
| URL-based State | Search query persists in the URL (`?q=...&category=...`) |

### 🔐 Authentication & Security
| Feature | Description |
|---------|-------------|
| Register | Email + password with first/last name |
| Login | Remember Me (7-day session), Forgot Password flow |
| Route Protection | `auth-guard.js` instantly redirects unauthenticated users, with zero flash |
| `?next=` Redirect | After login, users land back on the page they were trying to reach |
| Dashboard Isolation | Each user sees only their own posts |
| Change Password | Password strength meter + confirmation |
| Delete Account | Requires typing `DELETE` to confirm; wipes all user data |
| Logout | Single click; clears session and redirects to login |

### 👤 Profile
| Feature | Description |
|---------|-------------|
| Edit Profile | Update name, username/handle, bio, website, location, Twitter |
| Avatar | Displays user initials with gradient; supports custom photo URL |
| Settings Tabs | Profile, Change Password, Danger Zone |

### 🎨 UI / UX
| Feature | Description |
|---------|-------------|
| Dark Mode | Toggle or auto-detect from system preference |
| Responsive | Mobile-first design across all pages |
| Animations | Smooth transitions, card hover lifts, toast notifications |
| Toast System | Success/error/info feedback for all user actions |
| Page Loader | Spinner overlay during async operations |
| Empty States | Illustrated empty-state prompts when no data exists |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Markup | HTML5 (semantic) |
| Styling | CSS3 (custom properties, Grid, Flexbox, `clamp()`) |
| Logic | Vanilla JavaScript (ES6+ modules pattern) |
| Database | [Supabase](https://supabase.com) (PostgreSQL + Auth) via CDN |
| Offline Fallback | localStorage (Demo Mode — no backend required) |
| Hosting | Netlify / Vercel / GitHub Pages (static) |

> **Zero build step.** Open `index.html` directly in a browser or deploy the folder as-is.

---

## 📁 Project Structure

```
blog-app/
├── index.html                  # Home / feed
├── pages/
│   ├── login.html              # Login page
│   ├── register.html           # Registration page
│   ├── dashboard.html          # User dashboard (protected)
│   ├── create.html             # Create / Edit post (protected)
│   ├── blog.html               # Blog detail / reader view
│   └── search.html             # Search & filter results
├── css/
│   ├── style.css               # Global styles, navbar, buttons, utilities
│   ├── home.css                # Home page hero + post cards
│   ├── auth.css                # Login / Register forms
│   ├── dashboard.css           # Dashboard layout, sidebar, panels
│   ├── create.css              # Post editor, toolbar, preview
│   ├── blog-detail.css         # Blog reader view
│   └── search.css              # Search page styles
├── js/
│   ├── app.js                  # Navbar, theme, toast, shared utilities
│   ├── auth-guard.js           # Route protection (runs before DOM)
│   ├── db.js                   # Supabase/localStorage DB abstraction layer
│   ├── home.js                 # Home feed, search redirect
│   ├── login.js                # Login, remember-me, ?next= redirect
│   ├── register.js             # Registration + auto-login
│   ├── dashboard.js            # Dashboard CRUD, tabs, profile, settings
│   ├── create.js               # Post editor with autosave
│   ├── blog.js                 # Blog reader, comments, likes, views
│   └── search.js               # Search + filter + sort + pagination
├── supabase/
│   ├── supabase.js             # 🔑 Your Supabase credentials go here
│   └── supabase-fallback.js    # localStorage mock (Demo Mode)
├── netlify.toml                # Netlify deployment config
├── vercel.json                 # Vercel deployment config
├── _redirects                  # Netlify SPA fallback
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Option A: Open Directly (Demo Mode — Instant, No Setup)

1. **Download or clone** this repository
2. **Open `index.html`** in your browser — that's it!

The app runs entirely in Demo Mode using `localStorage`. All data is saved locally in your browser. Great for development and testing.

> **Demo Mode credentials:**  
> Register any email/password on the Register page — it will work instantly.

---

### Option B: Connect Supabase (Production)

#### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) → **New Project**
2. Note your **Project URL** and **Anon Public API Key** from **Settings → API**

#### 2. Run the Database Schema

Open **SQL Editor** in your Supabase dashboard and run:

```sql
-- ============================================================
-- BlogSpace Database Schema
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── PROFILES ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name  TEXT,
  last_name   TEXT,
  username    TEXT UNIQUE,
  bio         TEXT,
  avatar_url  TEXT,
  website     TEXT,
  location    TEXT,
  twitter     TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── POSTS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.posts (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  slug         TEXT UNIQUE,
  content      TEXT,
  excerpt      TEXT,
  cover_image  TEXT,
  category     TEXT DEFAULT 'General',
  tags         TEXT[],
  status       TEXT DEFAULT 'draft' CHECK (status IN ('published','draft')),
  views        INTEGER DEFAULT 0,
  likes        INTEGER DEFAULT 0,
  emoji        TEXT DEFAULT '📝',
  meta_title       TEXT,
  meta_description TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ── COMMENTS ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.comments (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id    UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id    UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── LIKES ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.likes (
  id      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  UNIQUE(post_id, user_id)
);

-- ── ROW LEVEL SECURITY ──────────────────────────────────────

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes     ENABLE ROW LEVEL SECURITY;

-- Profiles: users manage their own
CREATE POLICY "Users can view all profiles"
  ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can delete own profile"
  ON public.profiles FOR DELETE USING (auth.uid() = id);

-- Posts: anyone can read published; owner manages own
CREATE POLICY "Anyone can view published posts"
  ON public.posts FOR SELECT
  USING (status = 'published' OR auth.uid() = user_id);
CREATE POLICY "Authenticated users can insert posts"
  ON public.posts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own posts"
  ON public.posts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own posts"
  ON public.posts FOR DELETE USING (auth.uid() = user_id);

-- Comments: anyone can read; authenticated to insert; own to delete
CREATE POLICY "Anyone can view comments"
  ON public.comments FOR SELECT USING (true);
CREATE POLICY "Authenticated users can comment"
  ON public.comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own comments"
  ON public.comments FOR DELETE USING (auth.uid() = user_id);

-- Likes: authenticated to manage
CREATE POLICY "Anyone can view likes"
  ON public.likes FOR SELECT USING (true);
CREATE POLICY "Authenticated users can like"
  ON public.likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unlike"
  ON public.likes FOR DELETE USING (auth.uid() = user_id);

-- ── AUTO-PROFILE ON SIGNUP ──────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name, last_name)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'last_name'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

#### 3. Set Your Credentials

Open `supabase/supabase.js` and replace the placeholder values:

```js
// supabase/supabase.js
const SUPABASE_URL  = 'https://YOUR_PROJECT_REF.supabase.co';
const SUPABASE_ANON = 'YOUR_ANON_PUBLIC_KEY';
```

> Save the file — the app will now use Supabase instead of localStorage.

---

## 📄 Pages & Routes

| Page | File | Auth Required |
|------|------|:---:|
| Home / Feed | `index.html` | ❌ |
| Blog Detail | `pages/blog.html?id=...` | ❌ |
| Search | `pages/search.html?q=...` | ❌ |
| Login | `pages/login.html` | ❌ |
| Register | `pages/register.html` | ❌ |
| Dashboard | `pages/dashboard.html` | ✅ |
| Create / Edit Post | `pages/create.html` | ✅ |

---

## 🔐 Authentication

### How Sessions Work

**Supabase Mode:** Uses Supabase JWT tokens stored in `localStorage` under the key `sb-<project>-auth-token`. Tokens are refreshed automatically.

**Demo Mode:** A custom session object is stored under `bv_session` in `localStorage` with a 7-day rolling TTL.

### Route Protection — `auth-guard.js`

The guard runs as an **IIFE before DOM load**:

1. Body gets `class="auth-pending"` → page is **invisible** (no flash of content)
2. Guard reads the session from storage
3. If unauthenticated → immediate redirect to `login.html?next=<current-url>`
4. If authenticated → body becomes visible; `window.AUTH_GUARD_READY` resolves with the user object
5. Page scripts `await window.AUTH_GUARD_READY` to get the verified user without a second auth call

```
Page loads
    │
    ▼
auth-guard.js (IIFE)
    │── no session? ──► redirect to /login?next=<this-url>
    │
    └── session valid? ──► resolve AUTH_GUARD_READY
              │
              ▼
        dashboard.js / create.js
        await AUTH_GUARD_READY → user object
```

---

## 🌐 Deployment

### Netlify (Recommended — Drag & Drop)

1. Go to [netlify.com](https://netlify.com) → **Add new site** → **Deploy manually**
2. Drag and drop the **entire `blog-app/` folder** into the upload zone
3. ✅ Your site is live instantly with a Netlify URL

**Or via Netlify CLI:**
```bash
npm install -g netlify-cli
cd blog-app
netlify deploy --prod --dir .
```

### Vercel

**Option 1 — Vercel Dashboard:**
1. Go to [vercel.com](https://vercel.com) → **New Project** → **Import** your GitHub repo
2. Set **Root Directory** to `blog-app`
3. No build command needed — click **Deploy**

**Option 2 — Vercel CLI:**
```bash
npm install -g vercel
cd blog-app
vercel deploy --prod
```

### GitHub Pages

1. Push the `blog-app/` folder contents to a GitHub repository (or as a subfolder)
2. Go to **Settings → Pages**
3. Set **Source:** `main` branch, folder `/` (root)
4. GitHub generates a `https://username.github.io/repo-name` URL

> **Note:** GitHub Pages does not support server-side redirects. All page links use relative paths so deep links to `pages/*.html` work fine. The `_redirects` and `netlify.toml` files are ignored by Pages.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `/` or `Ctrl+K` | Focus search bar (home page) |
| `Enter` on home search | Go to full search page |
| `Escape` | Close modals |
| `Ctrl+S` (create page) | Trigger autosave |

---

## 🔧 Configuration

### Supabase Credentials

Edit `supabase/supabase.js`:
```js
const SUPABASE_URL  = 'https://xxxx.supabase.co';
const SUPABASE_ANON = 'eyJ...your-anon-key...';
```

### Demo Mode

The app automatically uses Demo Mode (localStorage) when `SUPABASE_URL` is empty or set to the placeholder value. No configuration needed.

### Categories

Default categories are defined in `js/create.js` and `js/search.js`. Edit the `CATEGORIES` array in either file to customise them.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'Add my feature'`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

Please keep the **zero-dependency** philosophy — no npm packages, no build step.

---

## 📋 Browser Support

| Browser | Support |
|---------|---------|
| Chrome 90+ | ✅ Full |
| Firefox 88+ | ✅ Full |
| Safari 14+ | ✅ Full |
| Edge 90+ | ✅ Full |
| Mobile Chrome | ✅ Full |
| Mobile Safari | ✅ Full |

---

## 📄 License

MIT License — feel free to use this project for personal or commercial purposes.

```
MIT License

Copyright (c) 2026 BlogSpace

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

<div align="center">
  Built with ❤️ using HTML, CSS & JavaScript · No frameworks · No build step
</div>
