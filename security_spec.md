# Security Specification (Firestore Rules TDD)

## Data Invariants
1. Default-deny catch-all at `/databases/{database}/documents/{document=**}`.
2. Every user-scoped document under `/users/{userId}` and its subcollections (`profiles`, `archive`, `reminders`) requires `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == userId`.
3. Every subcollection document (`profiles`, `archive`, `reminders`) requires the parent `/users/{userId}` document to exist on create/write (Master Gate) and validates `ownerId == userId == request.auth.uid`.
4. All document IDs (`userId`, `profileId`, `recordId`, `reminderId`) match `^[a-zA-Z0-9_\-]+$` with length `<= 128` on single-document operations (`get`, `create`, `update`, `delete`).
5. All `create` operations enforce `keys().hasAll(...) && keys().hasOnly(...)` and `createdAt == request.time && updatedAt == request.time`.
6. All `update` operations wrap `isValid[Entity](incoming())`, enforce immutable `ownerId`/`uid`/`createdAt`, enforce `updatedAt == request.time`, and restrict changed fields via `diff(existing()).affectedKeys().hasOnly(...)`.
7. Resolved prediction reminders (`status` in `['true', 'partial', 'false']`) are terminal-locked against further status mutation (only deletion allowed).
8. `allow list` queries explicitly enforce `resource.data.ownerId == request.auth.uid` (no blanket reads).
9. Every string has an explicit `.size()` bound; every array (`suggestedReplies`, `topTransitKeys`) has an explicit `.size()` bound and first-element type check.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/users/u1/profiles/p1` -> DENIED
2. Cross-user read of `/users/victim/profiles/p1` as `attacker` -> DENIED
3. Unverified email write to `/users/u1` (`email_verified: false`) -> DENIED
4. Shadow field injection (`isAdmin: true`) on `/users/u1/profiles/p1` create -> DENIED
5. Identity spoofing (`ownerId: 'victim'`) on `/users/attacker/profiles/p1` -> DENIED
6. Orphan subcollection create before `/users/u1` exists -> DENIED
7. Invalid ID poisoning (`profileId` > 128 chars or containing spaces) -> DENIED
8. Client-forged timestamp (`createdAt: '2020-01-01'`) on create -> DENIED
9. Oversized `answer` string (> 2400 chars) on `/users/u1/archive/r1` -> DENIED
10. Unbounded array (`suggestedReplies` with 20 items or non-string first element) -> DENIED
11. Mutating a terminal reminder after `status: 'true'` back to `'pending'` -> DENIED
12. Querying `/users/victim/archive` without matching `ownerId == request.auth.uid` -> DENIED
