# AM PM NEWS MEDIA — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Admin-Only Publishing**: Only verified active administrators (`isAdmin()`) may set an article `status` to `'published'` or `'scheduled'`, toggle `isBreaking` / `isFeatured`, or delete articles.
2. **RBAC Role Escalation Lock**: Users creating their own `/users/{userId}` document may only assign `role: 'reader'` and `status: 'active'` (unless verified bootstrap admin `ampmradio00@gmail.com`). Only an Admin may modify `role` or `status`.
3. **PII Isolation**: User emails and private security settings live in `/users/{userId}/private/profile`, readable strictly by the owner (`request.auth.uid == userId`) or an active Admin.
4. **Author Ownership & State Lock**: Reporters can only read/edit their own `'draft'` or `'pending_review'` articles and cannot modify `authorId`, `createdAt`, `views`, or `shares`.
5. **Immutable Audit Trail**: `/auditLogs/{logId}` entries can be created only by verified staff (`isReporter()`), with `actorUid == request.auth.uid` and `createdAt == request.time`, and can never be updated or deleted.
6. **Public Query Enforcer**: Public `allow list` on `/articles` strictly enforces `resource.data.status == 'published'` at the rule layer.
7. **Temporal & ID Integrity**: All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars) and all `createdAt` / `updatedAt` timestamps equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Assigned Admin Role**: `POST /users/{uid}` with `{ role: 'admin', status: 'active', ... }` by non-bootstrap user.
2. **Shadow Ghost Field on Article**: `POST /articles/{id}` with valid fields plus `{ shadowAdminOverride: true }`.
3. **Reporter Direct Publish**: `POST /articles/{id}` by a `reporter` with `{ status: 'published' }`.
4. **Reporter Breaking Alert Escalation**: `PATCH /articles/{id}` by a `reporter` setting `{ isBreaking: true }`.
5. **Unverified Email Staff Action**: Authenticated user with `email_verified: false` attempting `POST /articles/{id}` or `isAdmin()` action.
6. **Cross-Author Draft Hijack**: Reporter A attempting `PATCH /articles/{id}` owned by Reporter B.
7. **PII Scraping**: Non-admin user attempting `GET /users/{otherUid}/private/profile`.
8. **Blanket Draft Scraping**: Public visitor attempting `LIST /articles` without `status == 'published'` filter (or requesting unpublished docs).
9. **Audit Log Tampering**: Even an Admin attempting `UPDATE` or `DELETE` on `/auditLogs/{logId}`.
10. **ID Poisoning**: Creating `/articles/invalid..id!@#` or a 2KB document ID string.
11. **Timestamp Forgery**: Creating an article with backdated `createdAt` not equal to `request.time`.
12. **Unauthorized Stream Hijack**: Non-admin Editor attempting `UPDATE /broadcastConfig/live` to inject an unauthorized HLS stream URL.
