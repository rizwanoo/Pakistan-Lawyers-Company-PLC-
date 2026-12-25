# PLC Cloud Sync Security Specification

## 1. Data Invariants
1. Zero PII (client phones, emails, CNICs, case notes, passwords) may ever be stored in public Firestore collections (`/publicMedia`, `/publicExecutives`, `/publicBlogs`, `/publicSettings`).
2. Only a verified administrator (`request.auth.token.email == 'awanruwu5678@gmail.com' && request.auth.token.email_verified == true` OR listed in `/admins/{request.auth.uid}`) may create, update, or delete any document.
3. Public visitors (unauthenticated) may read `/publicMedia`, `/publicSettings/chamber`, and **only** `visible == true` executives and `published == true` blogs.
4. All image data URLs must be compressed base64 JPEG/PNG/WebP strings `<= 450,000` characters.
5. Every `create` enforces strict `hasAll` + `hasOnly`; every `update` enforces `affectedKeys().hasOnly(...)` and `isValid[Entity](incoming())`.
6. Every `createdAt`/`updatedAt` must equal `request.time`.
7. Document IDs must satisfy `^[a-zA-Z0-9_\-]+$` and length `<= 128`.

## 2. Dirty Dozen Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated `setDoc('/publicMedia/logoDataUrl', { ... })`.
2. Unverified email spoofing `awanruwu5678@gmail.com` with `email_verified: false` writing `/publicMedia/logoDataUrl`.
3. Non-admin authenticated user writing `/publicMedia/ownerHeroPhotoUrl`.
4. Non-admin authenticated user creating `/admins/{theirUid}` with `role: "owner"`.
5. Admin injecting shadow ghost field `isVerified: true` into `/publicMedia/logoDataUrl`.
6. Admin injecting `javascript:alert(1)` or `data:text/html;base64,...` into `dataUrl`.
7. Admin uploading a 950KB `dataUrl` exceeding the `450000` char limit.
8. Admin spoofing `updatedAt` with a client string instead of `request.time`.
9. Admin spoofing `updatedBy` to another user's UID.
10. Unauthenticated `list` on `/publicBlogs` without `where('published', '==', true)`.
11. Unauthenticated `get` on a draft `/publicBlogs/draft1` where `published == false`.
12. Path variable poisoning using ID containing special chars or `> 128` chars on `/publicExecutives/{id}`.
