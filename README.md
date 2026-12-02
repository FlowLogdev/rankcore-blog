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

### Linux handbook and reader lab

Apply `supabase/migrations/20261202_linux_handbook.sql` to the blog's Supabase project. This adds service-only book records and a private Storage bucket named `linux-handbook`. In the blog, sign in as a publisher admin and open `/admin/linux-lab`. Upload the publisher master PDF to the private object `linux-handbook/edition-2026-12-back-cover.pdf` with a blank field for the access code on page 5 at (62, 399) US Letter points. Signed-in buyers download a personalized copy from `/linux-lab`.

The blog offers the PDF and practice lab for a one-time USD $14.99 through the existing Stripe configuration. The existing signed Checkout webhook fulfills completed and asynchronously paid sessions. The return page can also finish a paid order belonging to the signed-in buyer. An order always resolves to the same book code. For an external or print purchase, an admin enters a unique order/copy reference on `/admin/linux-lab` and includes the returned code with the book.

Redeeming a code at `/linux-lab` binds it to the reader's Supabase account for 720 hours. Redeeming it again does not extend access. Direct-purchase copies are bound to the purchasing account. The PDF remains available to direct buyers after lab expiry. Manual-code copies can be distributed separately.

The terminal boots a Buildroot Linux guest using v86 0.5.494 and a serial console connected to xterm.js. The server permits assets only during a valid period, checks pinned SHA-256 digests for the upstream firmware, emulator, and kernel, and splits the kernel response into two pieces. The browser rechecks the entitlement as the lab runs. Guest files and practice scores last for the page session. The image includes BusyBox; systemd, package managers and Kubernetes require separate environments. Upstream project and image references are linked on the lab page.
