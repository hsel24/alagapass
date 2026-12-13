# Architecture decision record

All four decisions are accepted for v1.0. Record a superseding decision if a constraint changes.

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
