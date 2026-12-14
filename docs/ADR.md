# Architecture decision record

These decisions are accepted for v1.0. Record a superseding decision if a constraint changes.

## ADR-001 — Expo + NativeWind

**Context.** One team must deliver consistent mobile flows on iOS and Android.

**Decision.** Use Expo, strict TypeScript, Expo Router route files and NativeWind. Keep business logic in typed modules outside the route tree. Choose mutually compatible SDK and styling versions at scaffold time and commit the lockfile.

**Consequence.** Shared styling and navigation reduce duplication. Validate styling, navigation and release bundles on both platforms when upgrading.

## ADR-002 — Supabase + PostGIS + RLS

**Context.** Private pet records and a curated location directory have different access rules.

**Decision.** Use Supabase Auth and owner policies on pets. Resolve record access through the parent pet on reads and writes. Signed-in users may read places and invoke a security-invoker RPC. Reserve place changes for trusted administration. Use WGS84 geography, a GiST index and meter-based radius filtering. Construct points in longitude, latitude order.

**Consequence.** The client can use an anon key with the user's session. Test grants and RLS separately. Public avatar URLs can be shared by anyone with the URL. Restrict uploads to the caller's UUID folder and keep private evidence out of this bucket. Follow the [Supabase PostGIS guide](https://supabase.com/docs/guides/database/extensions/postgis) for the extensions schema.

## ADR-003 — AsyncStorage offline read cache

**Context.** A previously synced passport must open without connectivity. AsyncStorage is unencrypted.

**Decision.** Store a minimal versioned snapshot per account and pet with a sync timestamp. Exclude free-text notes, credentials, coordinates and documents. Validate schema and account before display. Replace the snapshot only on a successful refresh. Invalidate deleted records, discard late responses after account changes and purge on sign-out.

**Consequence.** The latest saved passport survives a restart. The first sync and all edits require a network connection. Show snapshot age and handle missing or corrupt data as a cache miss.

## ADR-004 — Waze / Google Maps deep linking

**Context.** Owners need a route from a radar result with minimal distraction.

**Decision.** On explicit user action, encode the destination as latitude, longitude in [Waze](https://developers.google.com/waze/deeplinks) or [Google Maps](https://developers.google.com/maps/documentation/urls/get-started) HTTPS links. Pass only the destination. Use the system URL handler and keep the address visible for copying.

**Consequence.** External apps handle routing and traffic. Test with and without each app installed, and provide a fallback when URL opening fails.

## ADR-005 — Encrypted vaccine stickers and offline proof

**Context.** The public bucket in ADR-002 permits downloads by URL. A sticker can contain private information and must remain viewable after a sync without connectivity.

**Decision.** Migration 0002 extends the bucket to accept encrypted files in `<user-id>/records/`. Encode the selected crop as JPEG and encrypt it with a new AES-256-GCM key before upload. Store the key with the owner-restricted health record. On device, keep ciphertext in the account's per-pet document folder and the key in SecureStore. AsyncStorage holds a versioned summary without keys, photos, notes, clinic or vet details. Clear account data on logout and prune removed pets and records.

**Consequence.** Anyone with the link can download the ciphertext. The database and authenticated owner have access to the decryption key. Never put plaintext sticker files in the bucket. Owners must crop out private details because a person viewing Quick-Pass can inspect a vaccine photo. An incomplete media sync requires another online refresh.

## ADR-006 — Nearby places and offline distances

**Context.** A previous search may cover only part of a new area. Its distances can also become misleading after the owner changes the search center.

**Decision.** Migration 0003 adds nullable payment, fee and venue details to the existing authenticated PostGIS function. Query the selected radius in meters and filter the returned directory locally. Store the last successful result per account in AsyncStorage, including public destination coordinates and sync time. Discard the search origin, text, measured distances and distance ordering. Purge the snapshot with the account.

**Consequence.** PostGIS determines online distances. Offline, use great-circle estimates from the current center and flag partial coverage. A search failure preserves the saved set. The directory can reveal the general area searched. A 24/7 listing still requires a call to confirm intake. The [published Pendragon rates](https://www.pendragonvet.com/services.html) and [mall entry guidance](https://philstarlife.com/living/872600-common-pet-policies-ph-malls) are leads for branch verification.

## ADR-007 — Web deployment and local media

**Decision.** Publish a single Expo Router SPA over HTTPS using the [Vercel deployment guide](DEPLOYMENT.md). Serve existing files first and fall back to the app shell for route requests. Keep access checks in Supabase RLS and use protected routes for navigation.

**Offline behavior.** Web uses the same account-scoped summaries as mobile. Browser IndexedDB stores encrypted stickers with non-extractable, decrypt-only Web Crypto keys per owner and pet. Sign-out and record removal purge this cache. Scripts running on the same origin can use these keys, so use a trusted origin and sign out on shared devices. Public avatars rely on the browser cache. ADR-011 extends offline reading to web reloads after a successful shell installation.

## ADR-008 — Private weight and expense history

**Decision.** Store a dated weight or care expense in `pet_wellness` under the owning pet. Use integer grams and centavos. Show kg and PHP, compare the two latest weigh-ins and total the current Manila calendar month and all time per pet. Corrections require deleting and re-logging. Only the owner can read, insert or delete. Deleting the pet removes its logs.

**Offline behavior.** Fetch on the private pet screen. Store a versioned snapshot per account and pet without free-text notes. Cached dates, weights, categories and amounts are readable in local device storage. Show the sync time on failure, require a connection for writes and purge on sign-out or pet removal. Quick-Pass never receives wellness data.

**Alerts.** Use the latest passport entry per care label and its recorded next due date. Count today through day 14 as due soon in Manila. Leave undated care unclassified. This is an in-app summary with no scheduled notifications.

## ADR-009 — Private outing checklist and emergency details

**Decision.** Store one owner-restricted `pet_outings` row per pet. Require a connection for changes and check the saved revision before updating. Reset clears checks and preserves custom items. Owners confirm every item themselves. A checkmark does not verify vaccination or admission. The separate emergency preview copies only identity and nonblank emergency fields on request. Quick-Pass never loads these fields. Clipboard contents may remain after sign-out.

**Offline behavior.** Keep an AES-GCM encrypted snapshot under a versioned account and pet key in AsyncStorage. Native keys live in SecureStore. Web uses non-extractable keys in IndexedDB. Same-origin scripts can still use these keys, so sign out on shared devices. A successful sync enables read-only offline review and copying. Prune encrypted data and keys on pet removal and clear them at logout. Encryption here protects the local cache. Supabase stores the fields under parent-owner RLS.

## ADR-010 — Incidents, visits and follow-up dates

**Decision.** Migration 0006 extends owner-only `health_records`. For an incident or visit, `administered_on` records the event date and `next_due_on` records an optional follow-up. Keep the existing date order, pet RLS and timeline index. Use fixed labels for event types. Keep details in `notes` and use the clinic and vet fields for the venue and provider.

**Reminders and privacy.** Each event has its own reminder, even for repeat visits. Clear its date to retire the reminder. These are in-app reminders with Manila date boundaries. The cache holds event types and dates, excluding notes, clinic and provider. Event rows cannot attach stickers and are excluded from Quick-Pass. Keep dose and event editing separate.

**Directory.** Count matches within the current search and radius. Treat an unknown payment method as unconfirmed. Show the listing verification date when present and always prompt users to confirm availability or entry rules before travelling.

## ADR-011 — Public web shell and offline reopen

**Decision.** The production web build generates `/sw.js` with a version derived from the worker and the SHA-256 digests of the public root, the Expo-generated `/favicon.ico` and fingerprinted Expo files. The icon is the only fixed-name asset allowed alongside the root. Installation uses an atomic, credential-free download with integrity checks. The worker reads its own cache for those assets. Known Expo Router navigations use the network first and fall back to the same public shell on a network failure. Activation retires only earlier AlagaPass shell caches after old tabs close.

**Privacy.** There are no runtime cache writes. Navigation URLs, callback parameters, Supabase Auth, API and Storage responses, and user photos never enter the shell cache. The JS bundle includes the two intentionally public client settings. The existing session and per-account caches still control access. Sign-out clears personal snapshots and leaves the public shell available.

**Limits.** A first visit requires a connection. Reopening offline requires a successfully installed worker and retained browser storage. A valid restored sign-in and prior sync are needed for private reads. Browsers can evict data. Unsupported or blocked workers leave the online app usable. Changes and new authentication requests require connectivity.
