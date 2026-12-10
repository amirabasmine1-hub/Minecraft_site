# Craftoria — Minecraft community website

A responsive Persian RTL community front-end with Supabase-backed news and marketplace foundations.

## Included
- 5-second animated loading screen, responsive navigation and mobile menu
- News list, category filters, search and mandatory source links
- Support modal with copy buttons
- Marketplace listing creation and owner-only deletion, backed by Supabase
- Server IP configurable from `config.js`
- Developer section and responsive styling
- Supabase SQL schema with RLS policies and storage bucket

## Run locally
1. Create a Supabase project on the free tier.
2. In Supabase SQL Editor, run `supabase/schema.sql`.
3. Copy `config.example.js` to `config.js`; add the Project URL and anon/public key.
4. Open with a local static server (for example `python -m http.server 8000`) and visit `http://localhost:8000`.
5. Configure Supabase Authentication email OTP and the allowed redirect URLs for your deployed domain.

Do not commit `config.js` if you prefer not to publish your project URL/key, though the anon key is intended for browser use and protected by RLS. Never put the `service_role` key in frontend code.

## Secure administrator setup
The password supplied in the project brief is deliberately **not embedded** in JavaScript or SQL. A password in client code is public to every visitor. Instead:
1. Create a dedicated admin user using Supabase Auth.
2. Assign `app_metadata.role = "admin"` to that user using the Supabase Dashboard's trusted admin tooling or a private server-side script using the service-role key.
3. Never expose the service-role key or allow users to edit `app_metadata`.
4. Admin news operations are protected by RLS via `public.is_admin()`.

The admin CRUD UI (editing, publishing, deletion, image upload management) is not yet included in this starter. The database permissions are ready for a trusted admin UI/API to be added; do not treat the public website as a complete admin dashboard.

## News integrity
News is intentionally empty until an administrator enters a real article and its original `source_url`. No fictional stories are seeded or labelled as real. The source link is shown on every published news card.

## Important implementation notes
- Product payments are not implemented. Listings are advertisements only; no fake payment status or checkout flow exists.
- Marketplace image URL field is available. The SQL storage bucket is provisioned for a future upload UI.
- Server address remains `play.example.net` until configured.
- The support-message table is provisioned; the support modal currently shows the supplied Bale IDs rather than submitting a ticket.
- Before public launch, add rate limiting/anti-spam (for example via Edge Functions), image upload validation, moderation, terms/privacy pages, and run tests against a staging Supabase project.
- RLS is the security boundary. Do not remove policies to make client errors disappear.
