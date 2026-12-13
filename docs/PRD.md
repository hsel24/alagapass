# AlagaPass v1.0 MVP

**Goal** — A Metro Manila pet owner can track a booster, show vaccination dates without a signal and call a nearby emergency vet. The initial release targets iOS and Android.

## 1. Auth and pet profiles

- Sign up, sign in and sign out with email and password through Supabase Auth. Handle verification, expired sessions and network errors. Require a prior authenticated session for offline reads.
- Create, view, edit and delete multiple pets. Require name and species. Allow breed, birth date and an optional public avatar with explicit disclosure. Confirm deletion of the pet and its records.
- An owner sees only their own pets. Switching accounts immediately hides prior snapshots, including during a slow refresh.

**Acceptance** — Create two pets under A and one under B. Verify that B cannot fetch, modify or attach a record to either of A's pets, even by ID. Confirm logout removes cached access.

## 2. Offline-ready digital vaccine passport

- Group records by pet, newest first. Capture category, label, administration date, optional clinic, next due date and notes. Support corrections and deletion online.
- Track Anti-Rabies, 5-in-1 and 8-in-1 vaccines separately from Bravecto and NexGard preventives. Display the latest entry per label in the due list, keeping older entries in history.
- Date shortcuts fill editable fields on tap using the Manila calendar. The one-year shortcut uses the administration or event date and maps 29 February to 28 February. It never populates a reminder automatically. Use only the recorded due date.
- Compare dates against the Manila calendar. Flag dates before today as overdue, today through 14 days ahead as due soon, later dates as active and absent dates as unknown. These are reminder labels only.
- Refresh the local snapshot after a successful read or write. With no signal, show the last saved data, refresh time and read-only state. If nothing was saved, explain how to load a passport online.

### Guard/Groomer Quick-Pass

Open in one tap from the selected passport. Show pet identity, latest vaccine labels, administration and recorded next-due dates, and snapshot time. Label the history owner-entered. Hide owner contact, notes, other pets and preventives. Show an attached vaccine sticker only on request. Prompt owners to crop out private details before saving. Offer an obvious close control. Venues may require original records or their own pass.

**Acceptance** — Sync two pets, restart in airplane mode and open the correct pass within ten seconds in a usability test. Verify that an older dose cannot override a newer dose, a missing date stays unknown and no private fields appear.

## 3. PostGIS 24/7 vet and pet-friendly spot radar

- Start at 5 km around Mandaluyong. Offer foreground location on demand and a manual center picker. Fall back to Mandaluyong on permission denial or unavailable GPS. Never persist the owner's coordinates. Allow expanding up to 50 km.
- Show nearest first with straight-line distance in km, address, service type, contact when available and verification status. Search by name or address. Offer All, 24/7 Emergency Vet, Regular Vet, Mall / Cafe and Accepts GCash. Label on-call and after-hours services separately under Regular Vet.
- Show PHP consultation and emergency fees or venue entry rules when known. Only show the GCash badge and filter match for explicit acceptance. Missing payment data means unknown.
- Show “Call first” for vets and a reminder to check venue rules for spots. Offer Waze and Google Maps. Provide a copyable address if handoff fails.
- Label saved results with their timestamp and limited coverage. Recalculate approximate offline distances from the selected center. Handle permission denial, offline, retry and zero matches explicitly. Never infer live intake from a service label. Review seed pins, phone numbers, hours and admission policies before launch.

**Acceptance** — From a Mandaluyong test point, verify increasing distance, radius exclusion and the emergency-only filter. Deny location access and repeat with a manual center. Test dialer and directions on both platforms.

### Seed review

All five sample pins are approximate and start unverified. Use the [Vets in Practice branch directory](https://vetsinpractice.ph/branches/), [Pendragon contact page](https://pendragonvet.com/contact.html) and [Biyaya Mandala announcements](https://www.findglocal.com/PH/Mandaluyong/112444931563784/Biyaya-Animal-Care) as leads for direct confirmation. Check [mall pet policies](https://philstarlife.com/living/872600-common-pet-policies-ph-malls) with SM Aura and Eastwood Mall before publishing. Record confirmation in `verified_at`.

## Release boundary

Defer clinic certification, public sharing links, medical recommendations, bookings, payments, offline edits, background tracking and turn-by-turn navigation. The MVP uses an in-app due list. See the [build graph](BUILD_GRAPH.md) for release gates.
