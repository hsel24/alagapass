# AlagaPass build graph

The bootstrap ends before Node 1. Execute nodes in dependency order. A node is complete only when its incoming dependencies and Assert gates pass.

```mermaid
flowchart LR
  A[1 Scaffold] --> B[2 Data layer]
  B --> C[3 Auth and pets]
  C --> D[4 Passport and Quick-Pass]
  C --> E[5 Radar]
  D --> F[6 Production deployment]
  E --> F
```

Run `npx tsc --noEmit` and `npx expo lint` in **every node** after scaffolding. Also run the node-specific commands below and record the results. Add the test runner and named suites as part of their owning nodes. These are future gates.

| Node | Depends on | Deliverable | Additional CLI Assert gates |
| --- | --- | --- | --- |
| 1. Scaffold | Bootstrap | Initialize Expo in this repo, preserve tracked files, configure strict TypeScript, Expo Router, NativeWind, lint, Jest and a smoke route. Commit the npm lockfile. | `npx expo-doctor` and `npx expo export --platform all` with supported target platforms configured |
| 2. Data layer | 1 | Initialize local Supabase, preserve the migration, add pgTAP coverage, generate TS types and validate client env. | `npx supabase start`, `npx supabase db reset --local`, `npx supabase db lint --local --level error --fail-on error` and `npx supabase test db` |
| 3. Auth and pets | 2 | Build session handling, protected routes, profile CRUD and public avatar upload. | `npx jest --runInBand auth pets` and `npx supabase test db` |
| 4. Passport and Quick-Pass | 3 | Implement record editing, Manila due states, account-scoped snapshots and a minimal offline pass. | `npx jest --runInBand passport quick-pass cache` |
| 5. Radar | 3 | Add location permission, manual search, distance filters, calling and directions. | `npx jest --runInBand radar directions` and `npx supabase test db` |
| 6. Production deployment | 4, 5 | Validate the combined app, review directory data, apply migrations to the intended project, build and submit both mobile releases. | `npm test -- --runInBand`, `npx expo-doctor`, `npx supabase db push --dry-run`, then the release checks below |

For Node 6 web deployment, follow the [Vercel deployment guide](DEPLOYMENT.md). Run `npm test` and `npx expo export --platform web` alongside typecheck and lint. The mobile signing and submission steps below are separate release gates.

## Evidence to capture

- **1** — Open the styled route on both targets and confirm strict checks are enabled.
- **2 and 3** — Use a disposable local database. Test anonymous denial, owner CRUD, cross-owner reassignment denial, folder isolation, read-only directory access, five seeds, distance order, radius and invalid coordinates.
- **4 and 5** — Run the [PRD acceptance scenarios](PRD.md) on devices. Include airplane-mode restart, logout, denied permission, empty results and unavailable navigation apps.
- **6** — Confirm the production project, backups, rollback plan, EAS profile, signing and store credentials. Review the migration dry run. At release time run `npx supabase db push`, compare `npx supabase migration list` and run `npx eas-cli build --profile production --platform all --wait`. Smoke-test the builds against production with a test account. Submit each tested build using `npx eas-cli submit --platform <ios|android> --id <build-id> --wait`. Record build IDs, submission results and store release status separately. Stop on failed checks.
