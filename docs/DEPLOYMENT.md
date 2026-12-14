# AlagaPass on Vercel

## Prepare Supabase

1. Confirm the target project and backup. Check its migration history and schema. In the Supabase SQL Editor, run **only missing migrations**, once each in this order from `supabase/migrations/`.
   - `0001_init_alagapass.sql` creates the schema, policies, directory and media bucket.
   - `0002_vaccine_passport.sql` adds passport fields and encrypted sticker support.
   - `0003_radar_details.sql` adds fees and venue rules and replaces the nearby places RPC.
   - `0004_furparent_wellness.sql` adds owner-only weight and PHP expense logs. Apply before releasing the tracker and run `supabase/tests/database/wellness.test.sql` in a disposable test database with pgTAP.
   - `0005_furparent_tools.sql` adds private checklists and emergency cards. Verify `supabase/tests/database/outings.test.sql` in a disposable test database before releasing. Test offline copying and sign-out over HTTPS.
   - `0006_incident_visits.sql` enables incident and visit entries. Run `supabase/tests/database/incidents.test.sql` in a disposable test database before release.
2. Enable email/password sign-in. In Supabase Dashboard under Authentication > URL Configuration, set Site URL to the production HTTPS origin. Add the exact `/login` URL for each trusted web origin and `alagapass://login` to Redirect URLs. Save changes and request fresh links. The app accepts implicit callbacks at the web root as a fallback. Keep the implicit email links with their redirect intact. Test email confirmation, resend and password reset with a test account on web and an installed build. Check [RLS](https://supabase.com/docs/guides/database/secure-data) with two accounts and verify demo listings with the branches before public launch.

## Build and publish

- Use Node 24 and `npm ci`. For local builds, copy `.env.example` to `.env` if absent. In Vercel, import the repo at its root and set the following variables for Production and any Preview environments you use. Prefer a separate Supabase test project for previews.
  - `EXPO_PUBLIC_SUPABASE_URL` — HTTPS project origin.
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY` — publishable key or legacy anon JWT.
- [Expo embeds public variables](https://docs.expo.dev/guides/environment-variables/) in the client. Never use a secret key, service-role key or database password. Rebuild after changing either value.
- Run `npx tsc --noEmit`, `npx expo lint`, `npm test` and `npm run build:web`. The build checks the public configuration before running `npx expo export --platform web` and generates `dist/sw.js` from the exported files. Publish the entire output together. Serve `/sw.js` as JavaScript with revalidation and avoid rewriting or injecting content into the built HTML and assets.
- Keep the repository's `vercel.json` settings. Vercel serves the [single-page export](https://docs.expo.dev/guides/publishing-websites/) from `dist` and [rewrites browser routes](https://vercel.com/kb/guide/why-is-my-deployed-project-giving-404) to `/index.html`. Test a preview first, then deploy the tested commit to Production.

## Verify on HTTPS

- Visit `/` while signed out and check Get Started opens sign-up. Refresh `/login` and a signed-out `/radar` link. Both should show sign-in. Sign in and refresh `/radar`, `/pet/<owned-pet-id>` and `/record/new?petId=<owned-pet-id>`. Check that styles and scripts load.
- Visit online and wait for the service worker to activate. Confirm the `alagapass-shell-` cache has only `/`, hashed CSS, JS, fonts and images. Check that Supabase and callback URLs are absent. A waiting update activates when the previous tabs close.
- Sync a test pet, sticker and Radar search. Go offline, close the tab and open the same origin again. Reload `/radar` and `/pet/<owned-pet-id>`. Verify read-only dates and sticker inspection. Reconnect, sign out, then reopen offline and check that only the public experience remains. Test a second account for isolation. A first visit, an expired session or cleared storage may require reconnecting.
- On a phone, allow GPS, deny it, then verify manual area selection and the Waze and Google Maps links. If a release fails, restore the previous Vercel deployment and review database compatibility separately.
