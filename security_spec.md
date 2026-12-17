# Security Specification — AuraGEO Ads Firestore Rules

## 1. Data Invariants
1. Unauthenticated or unverified users (`email_verified != true`) cannot read or write any business collection (`/users`, `/admins`, `/tenants`, or subcollections).
2. A `/tenants/{tenantId}` document has a single immutable `ownerUid` after creation (`incoming().ownerUid == existing().ownerUid`).
3. Non-admin users creating a workspace can only create it for themselves (`ownerUid == request.auth.uid`), with `plan == 'Starter'`, `accountStatus == 'Onboarding'`, and `auditsUsed == 0`.
4. Non-admin workspace owners can update only client settings (`brandName`, `brandDomain`, `sector`, `competitors`, `mcpApiKey`, `auditsUsed`, `updatedAt`) and can never escalate `plan`, `accountStatus`, `monthlyAuditLimit`, or `ownerUid`.
5. Every subcollection document (`/campaigns`, `/geoConfigs`, `/audits`) enforces Master Gate verification against its parent `/tenants/{tenantId}` document (`get(...).data.ownerUid == request.auth.uid || isAdmin()`).
6. PII (`email`, `displayName`, `photoUrl`) is isolated under `/users/{userId}/private/{docId}` and strictly restricted to `isOwner(userId)` or `isAdmin()`.
7. All `create` and `update` operations validate exact key sets, field types, string `.size()` limits, list `.size()` limits (`<= 20`), regex IDs (`^[a-zA-Z0-9_\-]+$`), and server timestamps (`request.time`).

## 2. The Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Tenant Read**: `GET /tenants/tenant_vitacare` without `request.auth`.
2. **Email Spoofing Admin Bypass**: `GET /tenants/tenant_finflow` with `email: "alan@satsails.com"` and `email_verified: false`.
3. **Self-Assigned Admin Escalation**: `CREATE /admins/{uid}` by non-admin user trying to add themselves.
4. **Plan Escalation on Create**: Non-admin creating `/tenants/tenant_evil` with `plan: "Enterprise"`.
5. **Plan Escalation on Update**: Non-admin owner updating `/tenants/{ownTenant}` changing `plan` from `"Starter"` to `"Enterprise"`.
6. **Shadow Field Injection**: `CREATE /tenants/{ownTenant}/campaigns/cmp_1` including extra field `isApproved: true`.
7. **ID Poisoning**: `CREATE /tenants/evil$id..1234` violating `^[a-zA-Z0-9_\-]+$` or exceeding 128 chars.
8. **Cross-Tenant Campaign Write**: User A attempting `CREATE /tenants/{userB_tenant}/campaigns/cmp_99` with `ownerUid: userA`.
9. **Timestamp Forgery**: `CREATE /tenants/{ownTenant}` with client-backdated `createdAt` (`!= request.time`).
10. **Immutable Owner Tampering**: Non-admin owner updating `/tenants/{ownTenant}` to overwrite `ownerUid`.
11. **PII Blanket Read**: User A executing `GET /users/{userB}/private/info`.
12. **Unbounded Array / Denial-of-Wallet**: `CREATE /tenants/{ownTenant}` with `competitors` array of 25 strings (`> 20`) or `brandName` > 120 chars.
