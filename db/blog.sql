-- Blog + social posting (see BLOG-SOCIAL-AUTOMATION.md). Additive only.
-- One blog_posts row per article; one blog_translations row per language (always es + en).
create table if not exists blog_posts (
  id serial primary key,
  status text not null default 'draft',        -- draft | approved | published | rejected
  topic text,                                   -- content-calendar topic, e.g. "vendimia"
  experience text,                              -- service slug the article promotes (wine-tour, full-experience, club-house)
  hero_image text,                              -- public URL of the main photo
  images jsonb not null default '[]',           -- [{url, alt_es, alt_en}] extra photos
  publish_at timestamptz,                       -- when it should go live (DR Thursday 12:30 by default)
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists blog_translations (
  post_id int not null references blog_posts(id) on delete cascade,
  lang text not null check (lang in ('es', 'en')),
  slug text not null,
  title text not null,
  excerpt text,                                 -- 1–2 sentence summary (list cards, meta description fallback)
  body_html text not null,                      -- article body (h2/p/ul/blockquote only)
  meta_title text,
  meta_description text,
  primary key (post_id, lang),
  unique (lang, slug)
);

-- Each Instagram/Facebook post (Thursday article teaser, Saturday invite). post_id is null for posts
-- that are not tied to an article.
create table if not exists social_posts (
  id serial primary key,
  post_id int references blog_posts(id) on delete set null,
  kind text not null default 'article',         -- article | weekend_invite
  status text not null default 'draft',         -- draft | approved | published | failed | rejected
  scheduled_at timestamptz,
  caption text,                                 -- Instagram caption (ES first, short EN paragraph)
  fb_text text,                                 -- Facebook text (may include the article link)
  photo_url text,                               -- slide 1 (real photo)
  slides jsonb not null default '[]',           -- text cards 2–4: [{type, eyebrow, title, ...}]
  ig_media_id text, ig_permalink text, fb_post_id text, fb_permalink text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists social_posts_due_idx on social_posts (status, scheduled_at);
