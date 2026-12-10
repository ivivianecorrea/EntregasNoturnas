# Security Specification — Vespera Cloud Save & Auth

## 1. Data Invariants
1. **Owner-Only Profile**: `/users/{userId}` can only be read, created, or updated when `request.auth != null && request.auth.uid == userId` and `userId` matches `^[a-zA-Z0-9_\-]{1,128}$`.
2. **No User Enumeration**: Collection `list` queries on `/users` and `/users/{userId}/saves` are strictly denied (`allow list: if false`).
3. **No PII Stored in Firestore**: Email addresses are never written to Firestore documents (`UserProfile` stores only `uid`, `displayName`, `createdAt`, `updatedAt`).
4. **Master Gate**: `/users/{userId}/saves/{saveId}` requires the parent `/users/{userId}` document to exist (or be atomically created via `existsAfter`).
5. **Identity & Temporal Integrity**:
   - `uid` / `ownerId` must always equal `request.auth.uid` and are immutable after creation.
   - `createdAt` must equal `request.time` on creation and is immutable after creation.
   - `updatedAt` must equal `request.time` on creation and every update.
6. **Strict Schema & Bounds**:
   - No ghost/shadow fields (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly` on update).
   - `displayName` is 1..64 characters.
   - Numeric game fields (`day`, `score`, `bestScore`, `barkCoins`, `completedDeliveriesCount`) are bounded (`>= 0`, `day >= 1`).
   - `snapshot` must be a map with `<= 40` keys.
   - `UserAchievements` at `/users/{userId}/achievements/main` enforces `unlockedIds.size() == unlockedCount <= 12`, strict badge ID allowlist in `unlockedIds` and `unlockedAt`, and `stats.keys().size() <= 16`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: Read or write `/users/u1/saves/main` or `/users/u1/achievements/main` with `auth == null` -> DENIED.
2. **Cross-Tenant Read**: User `u2` tries to `get` `/users/u1/saves/main` or `/users/u1/achievements/main` -> DENIED.
3. **Cross-Tenant Write / Ownership Spoofing**: User `u2` creates `/users/u2/saves/main` or `/users/u2/achievements/main` with `ownerId: "u1"` -> DENIED.
4. **Profile Enumeration (`list`)**: Authenticated user lists `/users` -> DENIED.
5. **Subcollection Enumeration (`list`)**: Authenticated user lists `/users/u1/saves` or `/users/u1/achievements` -> DENIED.
6. **Shadow / Ghost Field Injection**: User `u1` creates `/users/u1` with extra `isAdmin: true` or `role: "admin"` -> DENIED.
7. **PII Injection**: User `u1` creates `/users/u1` with extra `email: "a@b.com"` -> DENIED.
8. **ID Poisoning (Oversized / Invalid Path ID)**: Path `/users/invalid$id!` or 150-char `saveId` -> DENIED.
9. **Client Timestamp Forgery**: `createdAt` or `updatedAt` != `request.time` -> DENIED.
10. **Immutable Field Tampering**: Update `/users/u1/saves/main` or `/users/u1/achievements/main` changing `createdAt`, `ownerId`, or `schemaVersion` -> DENIED.
11. **Value Poisoning / Out-of-Bounds**: Update `day: -5`, `barkCoins: -10`, unknown badge ID in `unlockedIds`, or `displayName` > 64 chars -> DENIED.
12. **Orphaned Save / Achievements Write**: Create `/users/u1/saves/main` or `/users/u1/achievements/main` when `/users/u1` does not exist (and is not created atomically) -> DENIED.
