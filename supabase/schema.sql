-- ============================================================
--  BlogSpace — Supabase Schema
--  Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ══════════════════════════════════════════════════
-- TABLES
-- ══════════════════════════════════════════════════

-- Profiles (extends auth.users 1:1)
CREATE TABLE IF NOT EXISTS public.profiles (
  id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username     TEXT UNIQUE,
  first_name   TEXT,
  last_name    TEXT,
  bio          TEXT,
  website      TEXT,
  twitter      TEXT,
  avatar_url   TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Posts
CREATE TABLE IF NOT EXISTS public.posts (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title          TEXT NOT NULL,
  content        TEXT NOT NULL,
  excerpt        TEXT,
  category       TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  emoji          TEXT DEFAULT '📝',
  tags           TEXT[] DEFAULT '{}',
  author_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name    TEXT,
  author_initial TEXT,
  views          INTEGER DEFAULT 0,
  likes_count    INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  read_time      INTEGER DEFAULT 1,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

-- Likes (each user can like a post once)
CREATE TABLE IF NOT EXISTS public.likes (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id    UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

-- Comments
CREATE TABLE IF NOT EXISTS public.comments (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id     UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name TEXT,
  content     TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ══════════════════════════════════════════════════
-- ROW LEVEL SECURITY
-- ══════════════════════════════════════════════════

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments  ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Profiles are public"           ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users manage own profile"       ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own profile"       ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Posts
CREATE POLICY "Published posts are public"     ON public.posts FOR SELECT
  USING (status = 'published' OR auth.uid() = author_id);
CREATE POLICY "Auth users create posts"        ON public.posts FOR INSERT
  WITH CHECK (auth.uid() = author_id);
CREATE POLICY "Authors update own posts"       ON public.posts FOR UPDATE
  USING (auth.uid() = author_id);
CREATE POLICY "Authors delete own posts"       ON public.posts FOR DELETE
  USING (auth.uid() = author_id);

-- Likes
CREATE POLICY "Likes are public"              ON public.likes FOR SELECT USING (true);
CREATE POLICY "Auth users like posts"         ON public.likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own likes"        ON public.likes FOR DELETE
  USING (auth.uid() = user_id);

-- Comments
CREATE POLICY "Comments are public"           ON public.comments FOR SELECT USING (true);
CREATE POLICY "Auth users post comments"      ON public.comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own comments"     ON public.comments FOR DELETE
  USING (auth.uid() = user_id);

-- ══════════════════════════════════════════════════
-- FUNCTIONS & TRIGGERS
-- ══════════════════════════════════════════════════

-- Auto-create profile on new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, first_name, last_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', SPLIT_PART(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-update updated_at on post change
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS posts_updated_at ON public.posts;
CREATE TRIGGER posts_updated_at
  BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Keep likes_count in sync
CREATE OR REPLACE FUNCTION public.sync_likes_count()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts SET likes_count = GREATEST(0, likes_count - 1) WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS sync_likes ON public.likes;
CREATE TRIGGER sync_likes
  AFTER INSERT OR DELETE ON public.likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_likes_count();

-- Keep comments_count in sync
CREATE OR REPLACE FUNCTION public.sync_comments_count()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts SET comments_count = GREATEST(0, comments_count - 1) WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS sync_comments ON public.comments;
CREATE TRIGGER sync_comments
  AFTER INSERT OR DELETE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.sync_comments_count();

-- Increment post views (callable via rpc)
CREATE OR REPLACE FUNCTION public.increment_post_views(pid UUID)
RETURNS VOID LANGUAGE sql AS $$
  UPDATE public.posts SET views = views + 1 WHERE id = pid;
$$;

-- Toggle like: returns true if now liked, false if unliked
CREATE OR REPLACE FUNCTION public.toggle_like(pid UUID, uid UUID)
RETURNS BOOLEAN LANGUAGE plpgsql AS $$
DECLARE liked BOOLEAN;
BEGIN
  IF EXISTS (SELECT 1 FROM public.likes WHERE post_id = pid AND user_id = uid) THEN
    DELETE FROM public.likes WHERE post_id = pid AND user_id = uid;
    liked := FALSE;
  ELSE
    INSERT INTO public.likes (post_id, user_id) VALUES (pid, uid);
    liked := TRUE;
  END IF;
  RETURN liked;
END;
$$;

-- ══════════════════════════════════════════════════
-- INDEXES (for query performance)
-- ══════════════════════════════════════════════════

CREATE INDEX IF NOT EXISTS idx_posts_author    ON public.posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_status    ON public.posts(status);
CREATE INDEX IF NOT EXISTS idx_posts_category  ON public.posts(category);
CREATE INDEX IF NOT EXISTS idx_posts_created   ON public.posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_likes_post      ON public.likes(post_id);
CREATE INDEX IF NOT EXISTS idx_likes_user      ON public.likes(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_post   ON public.comments(post_id);

-- ══════════════════════════════════════════════════
-- SEED DATA  (optional — 6 sample posts)
-- Remove this section in production.
-- ══════════════════════════════════════════════════

-- Insert a demo author into auth.users (Supabase won't allow direct insert)
-- Instead, sign up once via the app then update your post author_id.
-- For now we skip seeding since posts need a real auth.users FK.
-- After your first signup, you can run:
--
-- INSERT INTO public.posts (title, content, excerpt, category, emoji, tags,
--   author_id, author_name, author_initial, views, likes_count, read_time, status)
-- VALUES (
--   'Your first blog title',
--   'Full content here...',
--   'Short excerpt here...',
--   'Technology', '💻', ARRAY['JavaScript', 'Web'],
--   auth.uid(), 'Your Name', 'Y', 0, 0, 5, 'published'
-- );
