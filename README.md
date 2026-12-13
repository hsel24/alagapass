# AlagaPass

AlagaPass is a pet-care companion for Philippine pet owners. It brings a pet's
health timeline, a focused Guard / Groomer Quick-Pass, and nearby veterinary and
pet-friendly listings together in one app. The project is built for moments when
an owner needs a record at a gate, in a clinic, or while travelling with
unreliable connectivity.

AlagaPass is an owner-managed record keeper. It does not certify clinical
records, provide medical advice, guarantee venue admission, or confirm that a
listed clinic can accept an emergency case.

## What the app includes

- **Pet profiles and accounts** — sign in with Supabase Auth and keep profiles
  for multiple pets.
- **Per-pet health passport** — add, edit, and review dated vaccine and
  preventive records, including Anti-Rabies, 5-in-1, 8-in-1, Bravecto, and
  NexGard. Record the next due date supplied by the owner or clinic; AlagaPass
  does not infer a dosing schedule.
- **Quick-Pass** — show a limited, read-only view for a guard or groomer.
  Entries are owner-entered, and attached vaccine stickers can be inspected
  when available. Venues may still require original documents or their own
  pass.
- **Incidents and visits** — keep private timeline entries for incidents,
  veterinary visits, and grooming visits, with optional follow-up dates.
  These entries are kept off Quick-Pass.
- **Care and wellness tools** — see upcoming and overdue dates, track weight
  and care expenses, maintain an outing checklist, and save lost-pet or
  emergency details.
- **Vet & Spot Radar** — search listed vets and pet-friendly places by area,
  radius, category, or name/address. Where available, listings include contact,
  service, fee, payment, and verification details; users can call or open
  directions.
- **Offline reading** — after a successful sync, review supported saved records
  and directory results without a connection. Saved data is read-only while
  offline; edits require connectivity.

## Technology

- Expo SDK 57, React Native, Expo Router, and TypeScript (`strict`)
- NativeWind for styling
- Supabase Auth and PostgreSQL with PostGIS and row-level security (RLS)
- AsyncStorage for account-scoped offline snapshots; SecureStore and
  platform-specific encrypted storage for protected local data
- Jest with Expo iOS and Android test projects
- Expo web single-page export and a generated offline app shell for Vercel

The app targets iOS, Android, and web. See [the product requirements](docs/PRD.md)
for the MVP acceptance criteria and [the build graph](docs/BUILD_GRAPH.md) for
the release sequence.

## Get started

### Prerequisites

- Node.js 24 (see [deployment guidance](docs/DEPLOYMENT.md))
- npm
- A Supabase project with the project's migrations applied
- Expo Go or an iOS / Android development environment for native runs

### Install and configure

1. Install the locked dependencies:

   ```sh
   npm ci
   ```

2. Create a local environment file from the template:

   ```sh
   cp .env.example .env
   ```

   In PowerShell, use:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Set the following values in `.env`:

   ```dotenv
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ```

   These are public client settings and are embedded in the app. Use only a
   Supabase publishable key or legacy anon key. **Never** put a service-role
   key, database password, or other privileged secret in an `EXPO_PUBLIC_`
   variable or commit a real `.env` file.

4. Configure Supabase Auth for email and password. Set the Auth Site URL and
   allowed redirect URLs for your development and production origins, plus the
   `alagapass://login` app callback. For production details, use the
   [deployment guide](docs/DEPLOYMENT.md).

5. Apply the SQL migrations in `supabase/migrations/` to the Supabase project,
   in numeric order, **once each**. Confirm the project and migration history
   before applying changes to any shared or production database. The migrations
   create the application schema, access policies, PostGIS search RPC, and
   storage configuration.

### Run the app

```sh
npm run start
```

Then select a platform in the Expo CLI, or run a platform-specific command:

```sh
npm run web
npm run android
npm run ios
```

Native commands require the relevant simulator, device, and platform tooling.
The web development server is useful for local work; production web builds
should use `npm run build:web` so the offline shell is generated as well.

## Common commands

| Command | Purpose |
| --- | --- |
| `npm run start` | Start the Expo development server |
| `npm run web` | Start the app in a web browser |
| `npm run android` | Start the app for Android |
| `npm run ios` | Start the app for iOS |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npm run lint` | Run Expo ESLint checks |
| `npm test -- --runInBand` | Run Jest test projects serially |
| `npm run build:web` | Validate public web config, export the SPA, and generate its offline shell |

`npm run build:web` requires both Supabase public environment variables. Before
publishing, run the typecheck, lint, test, and web build commands. Refer to
[deployment](docs/DEPLOYMENT.md) for Vercel configuration and production smoke
tests.

## Data, privacy, and offline behavior

- Supabase RLS restricts private pet data to its owner. Database changes belong
  in ordered SQL migrations under `supabase/migrations/`.
- The nearby directory is read through the indexed PostGIS
  `nearby_pet_places` RPC. Location is requested only when the owner chooses to
  use it; the search center is not persisted as the owner's location.
- Supported offline snapshots are scoped to the signed-in account. The app
  keeps the last successful snapshot on refresh failure, labels it as saved
  or stale, and requires a connection for writes. Signing out clears
  account-scoped local data.
- Offline snapshots intentionally omit sensitive record notes, clinic and vet
  details, and decryption keys. Sticker images are encrypted before upload.
  Private outing data is encrypted in local storage; browser storage and
  same-origin scripts still require care, especially on shared devices.
- Offline access is not a substitute for a backup. A first sync, an expired
  session, or cleared/evicted device storage may require connectivity.

For the rationale and precise data boundaries, read the
[architecture decisions](docs/ADR.md). For the user problem and intended
audience, read [ICP and first principles](docs/ICP_AND_FIRST_PRINCIPLES.md).

## Database and verification

The migrations are ordered and cumulative:

1. `0001_init_alagapass.sql` — pet profiles, health records, directory, RLS,
   PostGIS RPC, and media bucket
2. `0002_vaccine_passport.sql` — passport fields and encrypted sticker support
3. `0003_radar_details.sql` — directory fees, venue details, and nearby search
4. `0004_furparent_wellness.sql` — private weight and expense history
5. `0005_furparent_tools.sql` — outing checklist and emergency details
6. `0006_incident_visits.sql` — incident and visit record constraints

Database regression tests are in `supabase/tests/database/`. They use pgTAP
and should run against a disposable test database, not production. In
particular, run `incidents.test.sql` after applying migration 0006. Tests and
release verification should also confirm RLS isolation with two independent
accounts.

## Repository map

```text
app/                    Expo Router screens and routes
components/             Shared UI and feature components
lib/                    Supabase access, domain logic, cache, and platform helpers
types/database.ts       Typed database contracts
supabase/migrations/    Ordered PostgreSQL schema migrations
supabase/tests/         Database policy and constraint tests
docs/                   Product, architecture, build, and deployment documentation
scripts/                Web environment and offline-shell build helpers
__tests__/              Jest application tests
```

## Product and operational limits

- A recorded reminder is based on the entered date and Manila calendar day; it
  is not veterinary advice or an automatically inferred schedule.
- A 24/7 label does not confirm current emergency intake. Call first.
- Directory entries may be incomplete or unverified. Confirm hours, fees,
  services, and venue admission rules with the branch before travelling.
- Quick-Pass displays owner-entered information and does not guarantee
  acceptance by a venue or replace original records.

## Contributing

Please read [the contributor instructions](AGENTS.md) and follow the
Observe → Reason → Code → Assert workflow. Keep changes scoped, preserve
existing work, and run the relevant checks before submitting a change.
