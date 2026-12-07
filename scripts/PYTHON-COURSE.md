# RankCore Python course release

The course portal is at `/python-course` in preview. The root of `python.rankcore.ai` rewrites there on the existing RankCore Blog Vercel project. Checkout stays on the blog. Course lessons, completion and files use the existing Academy tables, policies and private bucket. The preview sample uses independent content.

## Import and verify

1. Extract the owner-supplied starter ZIP outside the repository. Render or extract the PDF on macOS with `swift scripts/read-python-course-pdf.swift BOOK.pdf public/python-portfolio-cover.jpg > book.txt`.
2. Review `python3 scripts/import-python-course.py LABS.zip book.txt` and rerun with `--write` when updating curriculum. Only the book cover goes in `public/`. Generated paid content lives in the Git-ignored `.python-course-private/` directory until it can be imported into the enrollment-gated Academy table. The book and lab ZIP go to private storage. Never commit it to the public repository.
3. Once the owner sets the one-time course price, run `node scripts/seed-python-course.mjs PRICE_CENTS BOOK.pdf LABS.zip` for a dry run. For an approved environment, re-run with `--apply` as the first argument and use its Academy server credentials. Apply the Python materials migration before importing. The importer creates a draft and preserves existing lesson video assignments. It does not publish a product.
4. Use the Academy Stripe test environment to verify paid fulfillment, duplicate delivery, and that unrelated or unpaid sessions do not open this course. Check the public sample, an unenrolled account, a paid learner and an administrator. Test progress and signed files with separate learner accounts.
5. Use the Academy admin course editor to attach authorized videos to imported lessons with the existing signed Cloudflare Stream uploader. A purchased third-party course requires separate publishing rights.

## Production cutover

Verify the expected project record in Vercel and add the custom hostname to RankCore Blog. At Cloudflare, add only the DNS-only CNAME that Vercel shows for the new hostname. Confirm HTTPS and the sample before setting `PYTHON_COURSE_PORTAL_LIVE=1` and deploying. Sign in on the portal with the Academy credentials. Signup and password recovery use the established callbacks on the canonical blog. Both sessions remain host-scoped.

Publish the reviewed and priced course from Academy admin after the purchase and enrollment checks pass. Confirm the blog navigation, sales button, paid student progress, signed downloads and course video playback with approved assets.

For rollback, turn off subdomain links, mark the course as draft to pause sales, and restore the preceding Vercel deployment if needed. Leave payment and enrollment history in place. Restore the Python CNAME only if DNS rollback is necessary.
