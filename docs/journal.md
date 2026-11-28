# Outdoor Haus Journal

The public journal uses the site's existing typography, navigation, enquiry flow and WhatsApp destination. Article pages render on the server and include canonical metadata, social previews, BlogPosting data and breadcrumbs. The sitemap includes only visible articles. Private preview URLs require an administrator session and carry noindex metadata.

## Setup

1. Use a separate persistent Upstash Redis database for local or review environments. The Journal uses the existing `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` and requires permission to read, write, evaluate Lua and delete keys. With a shared database the Journal and enquiry limiter use different key prefixes, but all deployments pointed at that database see the same articles. Keep the database backed up and avoid eviction for Journal keys.
2. Create a GitHub OAuth App for the chosen environment with callback URL `<origin>/api/auth/callback/github`. For a hosted preview, use a stable HTTPS preview origin registered in GitHub. Put its client ID and secret in `JOURNAL_GITHUB_CLIENT_ID` and `JOURNAL_GITHUB_CLIENT_SECRET`. Set `NEXTAUTH_URL` to the matching origin.
3. Set `JOURNAL_ADMIN_GITHUB_IDS` to the comma-separated numeric GitHub IDs of the approved editors. The app checks the ID at sign-in and on every protected operation. Set `NEXTAUTH_SECRET` to a unique randomly generated secret, for example using `openssl rand -hex 32`.
4. To enable agent ingestion, generate a different random secret for `JOURNAL_INGEST_TOKEN`. Leave it unset if editors will use JSON import only. Keep service tokens, OAuth credentials and session secrets in server environment variables.
5. Install with `npm ci`. For local review, run `npm run dev`. For a deployment, use the existing Next.js build and runtime.
6. In Search Console, verify site ownership through DNS and submit `https://outdoorhaus.ae/sitemap.xml` after approved deployment. Search Console requires no application credential.

Storage initializes when the first article or category is saved. The journal uses one versioned Redis metadata document and separate optimized cover keys. Updates use atomic compare-and-set to protect concurrent changes. The first release supports up to 500 articles, 50 categories, and 1.5 MB of serialized metadata, whichever limit is reached first. Unconfigured local installs show an empty public journal. Request-time publication works on serverless hosting without cron. Scheduled entries become visible as soon as their Dubai-time publication timestamp passes, and an editor can unpublish them at any time.

## Editor guide

Open `/admin/journal` and sign in with an approved GitHub account.

- Create an article or select one to edit. Enter a lowercase hyphenated slug, a short excerpt, a category and an author. Set the optional service link and SEO fields. Use the featured checkbox to show the article in the Journal's featured section after publication.
- Enter text with blank lines between paragraphs. Prefix section headings with `## `. The renderer supports paragraphs and second-level headings and escapes the text. Keep unpublished details and verification notes in **Private editorial notes**.
- Upload a static JPEG, PNG or WebP of up to 2 MB and 25 megapixels with descriptive alt text. Uploading again replaces the cover. Use **Remove current cover** to delete it. The server re-encodes the image to mobile and desktop WebP variants, strips metadata, and requires the combined output to fit under 750 KB. The cover route checks the article's current visibility.
- Save a draft to keep it private, then use **Preview saved article** to review it. Select **Approve and publish** to make it public now or enter a future Dubai time and select **Approve and schedule**. Saving a currently public article with **Approve and publish** keeps its original publication date. Select **Unpublish to draft** to hide it.
- Published slug changes retain permanent redirects while the article is visible. Deleting an article also removes its cover and slug redirects. Articles must be moved out of a category before it can be deleted.
- To import the five initial drafts, paste the full contents of [journal-drafts.json](journal-drafts.json) into **Import JSON drafts**. Import supports one object or up to ten objects in a transaction. Check all editorial notes before approving. No project photographs were verified for The Springs draft, so it ships without a cover. The repository's concept imagery is unsuitable as evidence of a completed project.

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

Required fields are `title`, `slug`, `excerpt`, `body` and `category`. The category must already exist. Optional fields are `author`, `service`, `coverAlt`, `seoTitle`, `metaDescription`, `canonical`, `primaryKeyword`, `secondaryKeywords`, `featured` and `editorialNotes`. The ingestion API accepts one article per request. Cover upload, status changes and publication dates are admin operations.

- `201` — accepted, with the slug and status `draft`.
- `400`, `413`, `415`, `422` — invalid JSON, body over 48,000 bytes, wrong media type or schema validation failure.
- `401` — missing or invalid bearer token.
- `409` — duplicate or reserved slug, duplicate normalized body, unknown category, storage cap, or conflicting edit.
- `429` — more than ten authenticated attempts in a one-minute UTC bucket.
- `503` — ingestion or storage unavailable.

The duplicate body check matches normalized content and leaves editorial similarity review to the editor. AI drafts stay private until an editor approves them.

## Measurement

Consent-gated GA4 uses the existing event names `page_view`, `whatsapp_click`, `consultation_click` and `generate_lead`. On a public article they carry `article_slug` and `article_category`. Register those two parameters as GA4 event-scoped custom dimensions to use them in reports. The article's embedded enquiry form uses the existing enquiry endpoint and emits the existing lead event after a successful delivery response.
