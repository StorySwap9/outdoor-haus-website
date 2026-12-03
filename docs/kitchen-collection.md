# Outdoor Haus Kitchen Collection

## Review and enablement

The collection defaults to off. Set `OUTDOOR_KITCHEN_COLLECTION_ENABLED=true` in an isolated preview and rebuild to review it. Use the existing Preview Redis and GitHub OAuth configuration for preview testing. After approval, set the same flag for production and rebuild through the normal release process. Set it to `false` and rebuild to hide collection navigation and internal links, remove the collection from the sitemap, and close public collection routes and submission. Authorized staff can still review existing collection enquiries.

The existing bespoke kitchen service remains at `/services/outdoor-kitchens`. The collection starts at `/outdoor-kitchens`, with model pages at `/essential`, `/signature` and `/entertainer` under that path. The configuration and quotation flow is at `/outdoor-kitchens/configure`. The operator queue is at `/admin/enquiries`. Consultation emails continue through the existing JSON enquiry API, while collection enquiries use multipart submissions to the same endpoint.

## Approved assets

Supply the collection hero and exact perspective, front elevation, and plan for each model in the default olive, limestone-effect, Standard BBQ and Standard orientation combination. Supply separately authored images for mirrored orientations with readable logos and text. Add the approved countertop, cabinet and equipment variants as they become available. Gallery detail photography can be supplied independently.

Place approved assets in `public/images/kitchens/` and add their paths, pixel dimensions and descriptive alt text to `src/lib/kitchens/images.ts`. Use an image key in the form `model/cabinet/countertop/equipment/orientation/view`, for example `essential/olive/limestone/standard/standard/perspective`. Add gallery images to `approvedGallery` and the collection hero to `approvedCollectionHero`. Export wide hero crops and use WebP or optimized JPEG for photographs. Use legible, engineering-reviewed raster exports for schematics. Keep assets out of the manifest until approved.

The configurator falls back to the closest approved image of the same model and view and identifies the differing selections. If that view has no approved asset, the preview explains that it is unavailable. Image zoom is available once there is an image to display. The initial manifest is empty. Prices remain hidden and checkout is outside the collection workflow.

## Storage and service configuration

No migration is required. The collection creates an independent versioned Redis index and one hash per enquiry under `outdoor-haus:{kitchen-enquiries}:v1:`. A single atomic operation writes the new record, its normalized photo data and the index entry, and recognizes repeated requests with identical payloads. Existing consultation enquiries are email-only and are unaffected. Collection records retain a snapshot of displayed options at submission time. Status and internal notes are stored alongside the original submission.

Site photographs are optional. The handler accepts up to three JPEG, PNG or WebP images of up to 1.2 MB each. Images are decoded, resized to a maximum 1,400 px edge, and re-encoded as WebP without source metadata. Stored photo data is capped at 400 KB per image before base64 encoding. Photo storage shares Redis capacity with the existing services. The public site has no photo URLs. Authorized admin responses are private and bypass shared caches.

Reuse the following environment variables in addition to the new visibility flag.

| Purpose | Variables |
| --- | --- |
| Production Redis / rate limiting | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |
| Isolated Vercel Preview Redis / rate limiting | `JOURNAL_PREVIEW_REDIS_URL`, `JOURNAL_PREVIEW_REDIS_TOKEN` |
| Admin authentication | `JOURNAL_GITHUB_CLIENT_ID`, `JOURNAL_GITHUB_CLIENT_SECRET`, `JOURNAL_ADMIN_GITHUB_IDS`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL` |
| Optional notification emails | `RESEND_API_KEY`, `ENQUIRY_TO_EMAIL`, `ENQUIRY_FROM_EMAIL` |
| Optional consent-aware analytics | `NEXT_PUBLIC_GA_MEASUREMENT_ID` |

The dashboard is the source of record. A configured Resend account sends a notification after the first successful save, with no photograph attachments. A notification failure leaves the saved enquiry available in the queue. Check admin sign-in, upload retrieval and notification delivery against isolated review services before approving production enablement.
