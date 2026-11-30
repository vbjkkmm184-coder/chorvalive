# Molxona.uz Security Specification (Phase 0: Payload-First Security TDD)

## 1. Core Data Invariants
1. **PII Isolation**: Private user data (`email`, `phone`) resides exclusively in `/users/{userId}` and is readable/writable ONLY by `request.auth.uid == userId`. Public barn directory data in `/barns/{userId}` contains zero private PII.
2. **Identity Integrity**: Every document created in `livestock`, `barnUpdates`, `bids`, `sales`, and `marketReports` enforces `ownerUid`/`buyerUid`/`sellerUid`/`authorUid == request.auth.uid` and requires `request.auth.token.email_verified == true`.
3. **Terminal State Locking**: Once a `livestock` document reaches `status == 'sold'`, no further updates are permitted. Once a `bids` document reaches `status == 'accepted'` or `'rejected'`, no further updates are permitted.
4. **Atomicity Guarantee**:
   - Submitting a bid on `livestock` requires updating `highestBidUzs` / `bidCount` / `lastBidId` atomically with `existsAfter(/databases/$(database)/documents/bids/$(incoming().lastBidId))`.
   - Marking a `livestock` item as `'sold'` requires creating the corresponding `sales/{saleId}` document in the same batch (`existsAfter(/databases/$(database)/documents/sales/$(incoming().saleId))`), and creating a `sales` document verifies `getAfter(.../livestock/listingId).data.status == 'sold'`.
5. **Immutable Records**: `sales` documents cannot be updated or deleted after creation; `createdAt` and `ownerUid` fields are immutable across all collections.
6. **Strict Query Enforcement**: Every `allow list` rule evaluates `resource.data` directly without `get()` lookups.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **PII Snooping**: User B attempts `get /users/userA`.
2. **Ghost Field Injection (Shadow Update)**: User A creates or updates `/livestock/item1` with an extra field `isVerified: true`.
3. **Identity Spoofing**: User B creates `/livestock/item2` with `ownerUid: "userA"`.
4. **Unverified Email Write**: User with `email_verified: false` attempts to create `/marketReports/rep1`.
5. **Resource Poisoning (ID Overflow)**: User A writes to `/livestock/` with a 200-char invalid document ID containing `$` or spaces.
6. **Value Poisoning**: User A updates `/livestock/item1` setting `askingPriceUzs` to a string `"free"` or negative number `-100`.
7. **Terminal State Violation**: Seller attempts to update `/livestock/soldItem` back to `status: "active"`.
8. **Orphan Bid Creation**: Buyer creates `/bids/b1` referencing a non-existent `listingId: "ghost999"`.
9. **Self-Online-Bid Spoofing**: Seller creates `/bids/b2` with `source: "online"` and `sellerUid == buyerUid == request.auth.uid`.
10. **Non-Atomic Sale Bypass**: Seller updates `/livestock/item1` to `status: "sold"` without creating `/sales/{saleId}` in the same batch.
11. **Bid Privacy Leak**: User C (neither buyer nor seller) attempts `get` or `list` on `/bids/{bidId}`.
12. **Client Timestamp Forgery**: User A creates `/marketReports/rep2` with a backdated `createdAt` not equal to `request.time`.
