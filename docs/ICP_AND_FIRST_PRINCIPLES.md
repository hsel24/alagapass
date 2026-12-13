# Who AlagaPass serves

## Metro Manila furparent ICP

The initial customer is a dog or cat owner in Metro Manila who manages care on a phone, takes a pet to a groomer or pet-friendly venue and keeps records across a clinic booklet, photos and chat threads. They may have several pets, use different clinics and share care with family. Treat this as a working hypothesis to validate in interviews.

Imagine arriving at an Eastwood groomer with two dogs. The receptionist asks for Luna's latest Anti-Rabies date. The owner has one hand on the leashes and weak reception. Success means showing the correct dog's dates in seconds while keeping personal details out of view.

## First principles

| Constraint | Product consequence |
| --- | --- |
| A dose belongs to one pet and one day. | Show the pet's name and photo alongside dated entries. Keep the source clinic and next due date separate. |
| A missing date conveys uncertainty. | Say “No due date recorded” and let the owner enter the clinic's date. |
| The owner controls what a stranger sees. | Offer a focused, read-only screen that closes back to the owner's passport. |
| Connectivity can fail at the point of use. | Save the last successful read before the next trip. Show when it was saved. |
| A nearby pin says little about emergency intake. | Distinguish service type, show distance and make calling possible before navigation. |

## Five Whys

**Problem** — An owner risks missing a grooming appointment because they cannot quickly show the requested vaccination history.

1. **Why is the history hard to show?** The clinic booklet stayed at home.
2. **Why doesn't a phone photo solve it?** Several pets' photos are mixed together.
3. **Why is finding the newest entry difficult?** Image capture dates can differ from vaccination dates.
4. **Why must the owner reconstruct the timeline?** Each clinic visit adds a separate artifact.
5. **Why does the gap persist between visits?** There is no single per-pet routine for saving the dose, its next due date and a copy usable offline.

Test this explanation by asking owners to reconstruct their last visit using their own workflow. Then time an airplane-mode Quick-Pass task with sample records. Ask guards and groomers which fields they actually need and when they still require the original booklet.
