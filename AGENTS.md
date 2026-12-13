# AlagaPass contributor instructions

Build for Philippine pet owners who need their pet's records at a gate, at a clinic or on the road. Read [the ICP](docs/ICP_AND_FIRST_PRINCIPLES.md), [MVP](docs/PRD.md), [decisions](docs/ADR.md) and [build graph](docs/BUILD_GRAPH.md) before editing. Work within the requested node and respect its dependencies.

## Mandatory ORCA loop

Use **Observe -> Reason -> Code -> Assert** for each change.

1. **Observe** the working tree, affected routes, data contracts, applicable docs and current failure. Preserve unrelated work.
2. **Reason** through the smallest change, its acceptance criteria, offline behavior, access boundaries and failure states.
3. **Code** the change and focused tests together. Update the relevant decision or contract if behavior changes.
4. **Assert** with `npx tsc --noEmit` and `npx expo lint` from the repository root plus the node's gates. Inspect the diff. Fix failures and rerun before declaring success. Report evidence and any unrun checks. The pre-scaffold bootstrap uses file and Git checks only. Both app checks are mandatory starting in Node 1.

## Implementation rules

- Use Expo with TypeScript `strict: true`. Keep strict checks enabled, narrow unknown inputs and use generated Supabase types. Avoid untyped escape hatches.
- Use Expo Router for file-based navigation. Keep route components thin, separate data access from views and style with NativeWind utility classes.
- Use Supabase Auth, PostgreSQL and PostGIS. Migrate schema changes in version order. Enable RLS, grant minimal privileges and test with two independent accounts. Use the indexed `nearby_pet_places` RPC for distance searches.
- Only the project URL and anon key belong in the public client config. Never bundle privileged keys, commit real env files or log tokens, precise location or health data. Only explicitly public avatars may be uploaded in plaintext to `pet-media`. Encrypt all sticker images before upload under the owner's records folder as specified in ADR-005.
- Use AsyncStorage for a versioned, account-scoped offline read cache. Keep the last successful snapshot on fetch failure, label stale data and clear it on logout or account change. Exclude secrets and private documents. Require connectivity for writes.
- Localize for `en-PH`, PHP (₱), kilometers and `Asia/Manila`. Preserve calendar dates as dates. Offer Anti-Rabies, 5-in-1 and 8-in-1 vaccine labels. Track Bravecto and NexGard separately as parasite preventives. Use recorded next-due dates and never infer a dosing schedule.
- Keep Quick-Pass owner-controlled and minimal. Never promise venue entry, clinical verification or real-time emergency capacity. Include a call-first option.
