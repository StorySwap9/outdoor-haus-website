# Outdoor Haus: receive-only WhatsApp Cloud webhook
This integration does not send messages, change ad settings, register a phone number, or use a third-party WhatsApp provider. It receives future Meta webhook events and relays them to a private Project Desk inbox. The production route remains inactive until secrets are configured.

## Preflight
- Confirm Meta has approved the existing WhatsApp Business app number for Coexistence. Do not delete the app account or migrate its number using a conventional API registration flow.
- Enable the inbox from the signed-in owner's Project Desk, and configure its server-only META_WHATSAPP_APP_SECRET and META_WHATSAPP_PHONE_NUMBER_ID.
- In Vercel production environment variables (sensitive; never in Git or chat), configure:
  - META_WHATSAPP_VERIFY_TOKEN: generate a random long value, also used in Meta's webhook verification dialog.
  - META_WHATSAPP_APP_SECRET: the Meta developer app's secret.
  - PROJECT_DESK_WHATSAPP_RECEIVER_URL: the private Project Desk HTTPS origin plus /api/whatsapp/receive.
  - PROJECT_DESK_SERVICE_TOKEN: the Site's service-access bearer credential, used only with its own HTTPS receiver.
- Deploy the route, then use https://outdoorhaus.ae/api/whatsapp/webhook as the Meta webhook callback URL. Subscribe to the messages field.
- Start with a test number if provided by Meta. Do not enable the production number until coexistence is confirmed and the test succeeds.
- Check GET verification, invalid signatures, a signed test event, repeated message ID deduplication, and ad referral markers. Do not store customer payloads in logs.
- The inbox stores incoming text/captions, sender profile, number, timestamp and ad identifier when present. Attachments require viewing in WhatsApp for now. It does not backfill old chats or sync outgoing replies.
- No access token or paid service is required merely for receiving verified events. Sending and downloading media are intentionally outside this release.
