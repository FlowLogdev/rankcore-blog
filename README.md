# RankCore.AI Blog & Academy

Source for **https://blog.rankcore.ai** — a free blog (articles, YouTube/video embeds, downloads, comments) and a paid video-course academy.

## Stack
- **Next.js 16** (App Router, server actions) on **Vercel** (`flowlogdev-s-projects/rankcore-blog`)
- **Supabase** (`rankcore-blog`): Auth, Postgres with RLS, Storage (`media`, `files` public; `course-files` private)
- **Stripe Checkout** — one-time course purchases, fulfilled by webhook
- **Cloudflare Stream** — video hosting with signed, expiring playback URLs
- **Claude (Anthropic API)** — comment moderation bot, plus a multilingual word filter

## Features
- `/admin` — WordPress-style editor (formatting toolbar, image/video/file uploads, YouTube embeds, unlimited length), courses & lessons, students & sales, comment moderation
- Blog posts with a Downloads box; threaded comments (authors delete their own, admins delete threads)
- Courses: sales page, Stripe checkout, gated lesson player, progress tracking, private lesson resources

### Embeds
Put any of these on its own line in a post:
- a YouTube link → embedded player
- `[stream:VIDEO_UID]` → Cloudflare Stream video
- a link to an `.mp4`/`.webm`/`.mov` file → inline video with download link

## Setup
1. `cp .env.example .env.local` and fill in values (see comments in the file).
2. Apply `supabase/migrations/*.sql` in order to a new Supabase project.
3. Supabase Auth → URL Configuration: Site URL `https://blog.rankcore.ai`, redirect `https://blog.rankcore.ai/auth/callback`.
4. Stripe webhook → `https://blog.rankcore.ai/api/stripe/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`.
5. `npm install && npm run dev`

Admins are granted automatically when `support@rankcore.ai` or `support@flowlog.dev` confirms their email (see `grant_owner_admin` in the migrations).

## Environment variables
| Name | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://blog.rankcore.ai` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase public client |
| `SUPABASE_SECRET_KEY` | Server-only: enrollments, comments, signed downloads |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Payments |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_STREAM_API_TOKEN`, `CLOUDFLARE_STREAM_CUSTOMER_CODE` | Video |
| `ANTHROPIC_API_KEY` | AI comment moderation (optional; word filter always on) |
