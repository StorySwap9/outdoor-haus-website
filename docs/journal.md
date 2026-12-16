# Outdoor Haus Journal

The public journal uses the site's existing typography, navigation, enquiry flow and WhatsApp destination. Article pages render on the server and include canonical metadata, social previews, BlogPosting data and breadcrumbs. The sitemap includes only visible articles. Private preview URLs require an administrator session and carry noindex metadata.

## Setup

1. Use a separate persistent Upstash Redis database for review. In Vercel select **Preview** and the custom staging environment, and add its Redis REST URL as `JOURNAL_PREVIEW_REDIS_URL` and its standard read/write token as `JOURNAL_PREVIEW_REDIS_TOKEN`. On ordinary Vercel Preview, the Journal and the enquiry limiter use these two keys without falling back to production. On the custom staging environment, Journal storage still uses this pair, while rate limiting uses only `RATELIMIT_KV_REST_API_URL` and `RATELIMIT_KV_REST_API_TOKEN`. A missing or non-HTTPS staging rate-limit pair fails closed and does not use the Journal or production credentials. Production and local development use `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for both Journal storage and rate limiting. The Journal database must permit reading, writing, evaluating Lua and deleting keys. Keep it backed up and avoid eviction for Journal keys.
2. Connect a **private** Vercel Blob store dedicated to the review environment. Production and ordinary Preview use its server-only `BLOB_READ_WRITE_TOKEN`. The custom staging environment uses `JOURNAL_BLOB_READ_WRITE_TOKEN_STORE_ID` with the OIDC token Vercel injects. Staging requires both before a Journal upload, read, or delete, and does not fall back to `BLOB_READ_WRITE_TOKEN`. Do not set `BLOB_STORE_ID` in any environment.
3. Create a GitHub OAuth App for the chosen environment with callback URL `<origin>/api/auth/callback/github`. For a hosted preview, use a stable HTTPS preview origin registered in GitHub. Put its client ID and secret in `JOURNAL_GITHUB_CLIENT_ID` and `JOURNAL_GITHUB_CLIENT_SECRET`. Set `NEXTAUTH_URL` to the matching origin.
4. Set `JOURNAL_ADMIN_GITHUB_IDS` to the comma-separated numeric GitHub IDs of the approved editors. The app checks the ID at sign-in and on every protected operation. Set `NEXTAUTH_SECRET` to a unique randomly generated secret, for example using `openssl rand -hex 32`.
5. To enable agent ingestion, generate a different random secret for `JOURNAL_INGEST_TOKEN`. Leave it unset if editors will use JSON import only. Keep service tokens, OAuth credentials and session secrets in server environment variables.
6. Install with `npm ci`. For local review, run `npm run dev`. For a deployment, use the existing Next.js build and runtime.
7. In Search Console, verify site ownership through DNS and submit `https://outdoorhaus.ae/sitemap.xml` after approved deployment. Search Console requires no application credential.

Storage initializes when the first article or category is saved. The journal uses one versioned Redis metadata document and stores new image bytes in private Vercel Blob. Updates use atomic compare-and-set to protect concurrent changes. The first release supports up to 500 articles, 50 categories, and 1.5 MB of serialized metadata, whichever limit is reached first. Unconfigured local installs show an empty public journal. Request-time publication works on serverless hosting without cron. Scheduled entries become visible as soon as their Dubai-time publication timestamp passes, and an editor can unpublish them at any time.

## Editor guide

Open `/admin/journal` and sign in with an approved GitHub account. The same session opens Kitchen Enquiries and General Consultations. Signing out of any admin section ends that session.

- Create an article or select one to edit. Enter a lowercase hyphenated slug, a short excerpt, a category and an author. Set the optional service link and SEO fields. Use the featured checkbox to show the article in the Journal's featured section after publication.
- Enter text with blank lines between paragraphs. Prefix section headings with `## `. The renderer supports paragraphs, second-level headings and Markdown links to the four existing service pages and escapes the text. Keep unpublished details and verification notes in **Private editorial notes**.
- Save the article as a draft before editing its gallery. Add up to 12 images, one upload at a time. Set alt text, an optional caption, position and a Gallery, Before or After label for each image. For a Gallery image, use **Place after section** to put it next to the relevant text. If you rename the heading, choose its new name in the image editor. An article with an image labelled Before or After needs at least one of each label before approval. Return a scheduled or published article to draft before changing the gallery.
- Upload a static JPEG, PNG or WebP of up to 15 MB and 25 megapixels. The browser prepares files over 2 MB before sending them. Include descriptive alt text. Uploading again replaces the cover. Use **Remove current cover** to delete it. The server re-encodes the image to mobile and desktop WebP variants, strips metadata, and requires the combined output to fit under 750 KB. The cover route checks the article's current visibility.
- Save a draft to keep it private, then use **Preview saved article** to review it. Select **Approve and publish** to make it public now or enter a future Dubai time and select **Approve and schedule**. Saving a currently public article with **Approve and publish** keeps its original publication date. Select **Unpublish to draft** to hide it.
- Published slug changes retain permanent redirects while the article is visible. Deleting an article removes its gallery and cover, returns 404 at its old URLs, and reserves previously public slugs. A redirect slug cannot be reused as a current slug. Articles must be moved out of a category before it can be deleted.
- To import the five initial drafts, select **Import 5 starter drafts** under **Articles**. Running it again preserves existing articles. The source is available in [journal-drafts.json](journal-drafts.json). Import supports one object or up to ten objects in a transaction. Check all editorial notes before approving. No project photographs were verified for The Springs draft, so it ships without a cover. The repository's concept imagery is unsuitable as evidence of a completed project.

## Agent ingestion API

Send `POST /api/journal/drafts` with `Content-Type: application/json` and the server-provisioned token in `Authorization: Bearer <token>`.

```json
{
  "title": "Planning Shade for a Dubai Terrace",
  "slug": "planning-shade-dubai-terrace",
  "excerpt": "What to record about afternoon sun before specifying a pergola.",
  "body": "## Record when the terrace gets sun\nNote where your family sits and when those areas become exposed.",
  "category": "Pergolas & Shade Structures",
  "author": "Outdoor Haus",
  "service": "pergolas",
  "seoTitle": "Planning Shade for a Dubai Terrace",
  "metaDescription": "A short guide to assessing afternoon sun before choosing a pergola.",
  "primaryKeyword": "Dubai terrace shade",
  "secondaryKeywords": ["pergola planning"],
  "editorialNotes": "Review the design advice with the studio."
}
```

Required fields are `title`, `slug`, `excerpt`, `body` and `category`. The category must already exist. Optional fields are `author`, `service`, `coverAlt`, `coverCaption`, `seoTitle`, `metaDescription`, `canonical`, `primaryKeyword`, `secondaryKeywords`, `featured` and `editorialNotes`. The ingestion API accepts one article per request. Cover upload, status changes and publication dates are admin operations.

- `201` — accepted, with the slug and status `draft`.
- `400`, `413`, `415`, `422` — invalid JSON, body over 48,000 bytes, wrong media type or schema validation failure.
- `401` — missing or invalid bearer token.
- `409` — duplicate or reserved slug, duplicate normalized body, unknown category, storage cap, or conflicting edit.
- `429` — more than ten authenticated attempts in a one-minute UTC bucket.
- `503` — ingestion or storage unavailable.

The duplicate body check matches normalized content and leaves editorial similarity review to the editor. AI drafts stay private until an editor approves them.

## Measurement

Consent-gated GA4 uses the existing event names `page_view`, `whatsapp_click`, `consultation_click` and `generate_lead`. On a public article they carry `article_slug` and `article_category`. Register those two parameters as GA4 event-scoped custom dimensions to use them in reports. The article's embedded enquiry form uses the existing enquiry endpoint and emits the existing lead event after a successful delivery response.

## Import from the existing ChatGPT SEO agent

1. In the SEO agent conversation, paste this instruction with the topic and any verified sources or studio facts.

   > Return one raw JSON object, without Markdown fences or any surrounding prose. Use title, slug, excerpt, body and category. Use a lowercase hyphenated slug and one category name exactly as it appears in Outdoor Haus Journal. Write body as plain text with a blank line between paragraphs and ## for section headings. Use editorialNotes for prices, photos, project claims or regulations that need owner verification. Do not invent any of them. Do not include status, publicationDate, image URLs, credentials or identifiers.

2. Copy the raw JSON from ChatGPT. Sign in at the review or production `/admin/journal` as an approved editor, paste the JSON into **Import JSON drafts**, and select **Import as drafts**. The editor can also import an array of up to 10 articles, with a 160,000-character form limit. Import is all-or-nothing. An existing slug or matching normalized body causes a conflict. Open the existing draft to update it.
3. Open the draft, review the prose, sources and private editorial notes, choose the corresponding service, and upload cleared photographs in the editor. Check the private preview on mobile and desktop. A human editor must approve publication or scheduling.
4. For automatic submissions, the agent needs a configured server-side integration that sends the documented HTTP request, with the bearer token stored as a secret in that integration. A ChatGPT conversation alone does not send HTTP requests to the endpoint. Keep the token out of prompts and use a separate review token. The API accepts one article per request and cannot upload media, update an existing draft, schedule, publish or approve. A 409 requires editorial review. Duplicate checks catch normalized body matches, with editorial review needed for paraphrases or overlapping topics.

## Media storage and visibility

New covers and gallery images are independently versioned WebP objects in a private Blob store. Direct Blob URLs require storage authorization. The Journal endpoint checks the current Redis article record before serving a file or responding with HTTP 304. Public images retain cache validators and revalidate on each request. This avoids retransfer without permitting a shared cache to serve an unpublished image on a fresh request. An image already downloaded while public can still be retained by its recipient. Draft responses are private and uncacheable. Existing Redis covers remain readable until removed or replaced, at which point the old Redis key is removed. Re-upload them when convenient to move the bytes out of Redis.

If an image upload fails, the editor keeps the existing metadata. Objects are uploaded before the Redis write. If Redis fails or conflicts afterward, the new object stays private and unattached. If metadata is successfully removed but Blob deletion fails, the bytes can remain in the private store with no reachable Journal URL. Periodically compare private Blob object IDs with referenced cover and gallery IDs before deleting unattached objects. Use an isolated store and never point review at live customer content.

## Pre-production review checklist

- [ ] Configure isolated Preview storage and OAuth from the setup above. Confirm the exact callback is `<review-origin>/api/auth/callback/github`. Enable deployment protection where available, and verify the preview sends `X-Robots-Tag: noindex, nofollow`.
- [ ] Sign in with a real approved account and confirm that a different GitHub account cannot use the editor. Check that a signed-out visitor cannot read a preview or its images.
- [ ] Import the five drafts, verify the gallery and both comparison labels, and check property details and image permissions before approval. Supply owner-approved prices or retain the explicit pricing notices. Verify any new regulatory claims with named current sources.
- [ ] Publish a disposable review article. Confirm public image revalidation returns 304, then unpublish and repeat with the same validator. An anonymous request should now return 404. Verify scheduled articles remain hidden until due, aliases return HTTP 308 only while their destination is public, and only canonical published locations enter the sitemap.
- [ ] Use a review mailbox to send a real enquiry. With analytics denied, verify that GA4 requests remain disabled. With analytics granted, verify a single successful lead, the expected article parameters, and the right WhatsApp recipient and prefilled message. Verify Search Console ownership independently before production submission.
