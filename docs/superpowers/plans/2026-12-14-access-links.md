# Guest Access Links Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The admin creates one link per guest; opening it logs the guest in as USER without username and password.

**Architecture:** A random code in the link is exchanged once per visit for a normal session (same setup as the
password login). Links live in the existing DynamoDB table, keyed by the SHA-256 hash of the code. An admin page
creates, lists and revokes links.

**Tech Stack:** Spring Boot 3 / Spring Security / AWS SDK v2 DynamoDB (backend), React + TypeScript + Vitest (frontend).

**Spec:** `docs/superpowers/specs/2026-12-13-access-links-design.md`

## Global Constraints

- A link grants role USER only. No role field in the store, request or admin page.
- Admin session is never replaced by a link: an authenticated ADMIN posting a code gets their own view back, unchanged.
- Validity: 1 to 90 days, default 30 (frontend default; backend requires the value).
- Label: 1 to 60 characters after trim, no control characters. Never logged (only the link id is logged).
- Code: 32 bytes from `SecureRandom`, base64url without padding (43 chars). Only `TokenHasher.sha256Hex(code)` is stored.
- Display name for guests: "Guest". Internal session name: `access-link:<id>`; never shown in the UI.
- Same answer for unknown, expired and revoked codes: 401 `{"error":"Invalid access link"}`.
- No AWS/Terraform change (table already has TTL on `ttl`).
- Wording: "guest"/"visitor" only; never names of people, organisations or regions in code, tests or commits.
- Privacy text changes go into both German and English versions.
- Claude does not commit: each "Commit" step gives the user the command; the user runs it.

## Review Focus

1. A USER session calling `GET /api/admin/access-links` must get 403 (the `GET /api/**` rule would otherwise let it
   through). Test in Task 2.
2. A revoked or expired link redeemed again → 401, and no item recreated by the "last used" update. Tests in Task 1.
3. A configured SSM username starting with `access-link:` must fail startup (no collision with guest session names).
   Test in Task 1.
4. Reloading the page after redeeming must not redeem again (code removed from the address bar before the request).
   Test in Task 3.
5. An admin opening a guest link keeps the admin session. Tests in Task 1 (backend) and Task 3 (frontend).

Known limit (accepted, tell the user): revoking a link does not end sessions already opened with it; they end after
2 hours without activity.

---

## File Structure

Backend, new package `com.valuescreener.security.accesslink`:
- `AccessLink.java` — record: `id, label, createdAt, validUntil, lastUsedAt` (`Instant lastUsedAt` nullable).
- `AccessLinkStore.java` — DynamoDB access (create, findByCode, markUsed, list, delete).
- `AccessLinkService.java` — code generation, validation, expiry check.
- `AccessLinkSessions.java` — constants and helpers for the guest session name.
- `AccessLinkAuthController.java` — `POST /api/auth/access-link` (redeem).
- `AccessLinkAdminController.java` — `/api/admin/access-links` (create, list, revoke).
- `CreateAccessLinkRequest.java`, `CreatedAccessLinkView.java`, `AccessLinkView.java`, `RedeemRequest.java` — DTOs.

Backend, modified: `SecurityConfig`, `AuthController` (session setup extracted for reuse), `AuthUserView`,
`LoginAudit`, `AccountRegistry`, `LoginThrottleWebConfig`, `SecuritySliceTestConfig`.

Frontend: new `api/accessLinkApi.ts`, `pages/AccessLinksPage.tsx`; modified `api/authApi.ts`, `App.tsx`,
`navigation.ts`, `pages/LoginPage.tsx`, `pages/DatenschutzPage.tsx`.

---

### Task 1: Store, redeem endpoint, guest session

**Files:**
- Create: `backend/src/main/java/com/valuescreener/security/accesslink/{AccessLink,AccessLinkStore,AccessLinkService,AccessLinkSessions,AccessLinkAuthController,RedeemRequest}.java`
- Create: `backend/src/main/java/com/valuescreener/security/auth/SessionLogin.java`
- Modify: `AuthController.java`, `AuthUserView.java`, `LoginAudit.java`, `AccountRegistry.java`, `SecurityConfig.java`, `LoginThrottleWebConfig.java`
- Test: `backend/src/test/java/com/valuescreener/security/accesslink/AccessLinkStoreTest.java` (extends `DynamoTestSupport`), `AccessLinkServiceTest.java`, `AccessLinkAuthControllerTest.java` (`@WebMvcTest`, `@Import(SecuritySliceTestConfig.class)`), `AccountRegistryTest.java` (add case), `AuthControllerTest.java` (existing tests stay green)

**Interfaces:**
- Produces:
  - `record AccessLink(String id, String label, Instant createdAt, Instant validUntil, Instant lastUsedAt)`
  - `AccessLinkStore(DynamoDbClient, DynamoProperties, Clock)`:
    `void create(String codeHash, String label, Instant createdAt, Instant validUntil)`,
    `Optional<AccessLink> findByCodeHash(String codeHash)` (empty when ttl passed),
    `void markUsed(String codeHash, Instant at)` (no-op when the item is gone),
    `List<AccessLink> list()` (live only, sorted by `createdAt` descending),
    `boolean delete(String id)`.
    Item layout: pk `"ACCESSLINK"`, sk = codeHash (64 hex); attributes `label`, `createdAt`, `validUntil`,
    `lastUsedAt` (epoch millis), `ttl` = `Ttl.epochSeconds(validUntil)`. `id` = first 12 hex chars of the hash;
    `delete(id)` queries `begins_with(sk, id)` and deletes the match. `markUsed` uses
    `conditionExpression("attribute_exists(pk)")` and swallows `ConditionalCheckFailedException`.
  - `AccessLinkService(AccessLinkStore, Clock)`:
    `record Created(AccessLink link, String code)`,
    `Created create(String label, int validDays)` (throws `IllegalArgumentException` for bad label/days),
    `Optional<AccessLink> redeem(String code)` (hash, find, mark used, return),
    `List<AccessLink> list()`, `boolean revoke(String id)`.
  - `AccessLinkSessions`: `static final String PREFIX = "access-link:"`, `static String sessionName(String id)`,
    `static boolean isGuest(String sessionName)`.
  - `SessionLogin` (`@Component`, in `security.auth`): `void establish(Authentication auth, HttpServletRequest, HttpServletResponse)` —
    the block from `AuthController.login` (session strategy, context save, new CSRF token), moved, used by both controllers.
  - `AuthUserView(String username, Role role, boolean guest)`; static `AuthUserView.of(Authentication)` — for a guest
    session: `username = "Guest"`, `role = USER`, `guest = true`.
  - `LoginAudit.accessLinkSuccess(String linkId, String ip)` → `"access link success link={} ip={}"`;
    failures via existing `LoginAudit.failure(null, ip, "ACCESS_LINK_INVALID")`.
  - `POST /api/auth/access-link`, body `{"code": "..."}` (`@NotBlank`, max 100 chars) →
    200 `AuthUserView` | 401 `{"error":"Invalid access link"}`.

- [ ] **Step 1: Store tests (fail)** — `AccessLinkStoreTest`, clock at real time as in `DynamoLoginAttemptStoreTest`:
  - `createThenFindReturnsLink`: id = first 12 chars of hash, label/validUntil round-trip, `lastUsedAt` null.
  - `findIgnoresExpiredItem`: `validUntil` 1 s in the past → empty.
  - `markUsedSetsLastUsed`; `markUsedOnDeletedItemCreatesNothing`: after `delete`, `markUsed` → `findByCodeHash` empty and raw `GetItem` empty.
  - `listReturnsNewestFirstWithoutExpired`; `deleteByIdRemovesItem` returns true, unknown id returns false.
- [ ] **Step 2:** Run `cd backend && mvn -q test -Dtest=AccessLinkStoreTest` → FAIL (class missing).
- [ ] **Step 3:** Implement `AccessLink`, `AccessLinkStore` as in Interfaces.
- [ ] **Step 4:** Run the same command → PASS.
- [ ] **Step 5: Service tests (fail)** — `AccessLinkServiceTest` with the real store on DynamoDB Local:
  - `createReturns43CharBase64UrlCode` (`matches("[A-Za-z0-9_-]{43}")`), stored hash = `TokenHasher.sha256Hex(code)`.
  - `createRejectsDays0And91AndBlankOr61CharLabelOrControlChars`; accepts 1 and 90, trims label.
  - `redeemValidCodeMarksUsed`; `redeemUnknownCodeIsEmpty`; `redeemRevokedCodeIsEmpty`; `redeemAfterValidUntilIsEmpty` (advance `MutableClock`).
- [ ] **Step 6:** Run `-Dtest=AccessLinkServiceTest` → FAIL; implement `AccessLinkService`; run → PASS.
- [ ] **Step 7: Controller tests (fail)** — `AccessLinkAuthControllerTest` with `@MockBean AccessLinkService`
  (add `AccessLinkSessions`/`SessionLogin` to `SecuritySliceTestConfig` imports as needed):
  - `validCodeCreatesUserSession`: 200, `$.username == "Guest"`, `$.role == "USER"`, `$.guest == true`; then
    `GET /api/auth/me` with the same session → same body; session's authentication name = `access-link:<id>`,
    authorities exactly `[ROLE_USER]`; response sets a new `XSRF-TOKEN` cookie.
  - `invalidCodeIs401WithSameMessage` → `{"error":"Invalid access link"}`.
  - `adminSessionIsKept`: log in as `admin` first, post a valid code → 200 `$.role == "ADMIN"`, service `redeem` never called, `/me` still admin.
  - `endpointIsIpThrottled`: the first request over the existing per-IP limit (as in `AuthControllerTest`) → 429 with `Retry-After`.
  - `AuthControllerTest`: existing `/me` assertions get `$.guest == false`.
- [ ] **Step 8:** Implement: `SessionLogin` (move code out of `AuthController.login`), `AuthUserView.of`,
  `AccessLinkSessions`, `AccessLinkAuthController` (authenticated ADMIN → return `AuthUserView.of(current)` without
  redeeming; else redeem → `UsernamePasswordAuthenticationToken.authenticated(sessionName(id), null,
  List.of(new SimpleGrantedAuthority("ROLE_USER")))` → `SessionLogin.establish` → audit), `LoginAudit.accessLinkSuccess`,
  `SecurityConfig`: `.requestMatchers(HttpMethod.POST, "/api/auth/access-link").permitAll()`,
  `LoginThrottleWebConfig`: add path `/api/auth/access-link`.
- [ ] **Step 9: Registry guard** — `AccountRegistryTest.rejectsUsernameWithGuestPrefix`: user `access-link:x` →
  `IllegalStateException` "reserved"; implement in `AccountRegistry.register`.
- [ ] **Step 10:** Run `cd backend && mvn -q test` → all PASS.
- [ ] **Step 11: Commit** (user runs): `git add backend && git commit -m "feat: redeem guest access links for a USER session"`

### Task 2: Admin API

**Files:**
- Create: `security/accesslink/{AccessLinkAdminController,CreateAccessLinkRequest,CreatedAccessLinkView,AccessLinkView}.java`
- Modify: `SecurityConfig.java`
- Test: `AccessLinkAdminControllerTest.java` (`@WebMvcTest`, `@MockBean AccessLinkService`)

**Interfaces:**
- Consumes: `AccessLinkService.create/list/revoke`, `AccessLink`.
- Produces:
  - `POST /api/admin/access-links` body `CreateAccessLinkRequest(String label, Integer validDays)` →
    201 `CreatedAccessLinkView(String id, String label, Instant createdAt, Instant validUntil, String code)`;
    400 `{"error": "<message>"}` on `IllegalArgumentException` or missing fields.
  - `GET /api/admin/access-links` → 200 `List<AccessLinkView(String id, String label, Instant createdAt, Instant validUntil, Instant lastUsedAt)>`.
  - `DELETE /api/admin/access-links/{id}` → 204, unknown id → 404.

- [ ] **Step 1: Tests (fail):** `adminCreates201WithCode`; `invalidDays400`; `adminLists`; `adminRevokes204`;
  `revokeUnknown404`; `userGetsForbiddenOnAllThree` (`user("alice").roles("USER")` → 403 for GET, POST, DELETE);
  `anonymousGets401`; list response has no `code` field.
- [ ] **Step 2:** Run `-Dtest=AccessLinkAdminControllerTest` → FAIL.
- [ ] **Step 3:** Implement controller and DTOs; in `SecurityConfig` add
  `.requestMatchers("/api/admin/**").hasRole("ADMIN")` **before** the `GET /api/**` rule.
- [ ] **Step 4:** Run `cd backend && mvn -q test` → all PASS.
- [ ] **Step 5: Commit** (user runs): `git add backend && git commit -m "feat: admin API for guest access links"`

### Task 3: Frontend redeem, invalid-link note, guest display

**Files:**
- Modify: `frontend/src/api/authApi.ts`, `frontend/src/App.tsx`, `frontend/src/pages/LoginPage.tsx` (only if the note needs it; `notice` prop already exists)
- Test: `frontend/src/api/authApi.test.ts`, `frontend/src/App.test.tsx`

**Interfaces:**
- Consumes: `POST /api/auth/access-link`, `AuthUserView` with `guest`.
- Produces: `AuthUser { username: string; role: Role; guest: boolean }`;
  `redeemAccessLink(code: string): Promise<AuthUser>` (`handleUnauthorized: false`).

- [ ] **Step 1: Tests (fail):**
  - `authApi.test.ts`: `redeemAccessLink` posts `{ code }` to `/api/auth/access-link`.
  - `App.test.tsx`:
    - `redeems ?access= code, removes it from the URL first, shows "Guest"`: start URL `/?access=abc`; assert
      `history.replaceState` was called with a URL without `access` **before** the fetch; header text is `Guest`
      (no "(USER)").
    - `invalid code shows login with "This access link is no longer valid."` (401 from redeem, then `/me` 401).
    - `429 on redeem shows the existing too-many-attempts text`.
    - `admin opening a link stays admin`: redeem answers `{username:'admin', role:'ADMIN', guest:false}` → chip `admin (ADMIN)`.
    - `no access param: no redeem call` (existing behaviour unchanged).
- [ ] **Step 2:** Run `cd frontend && npx vitest run src/App.test.tsx src/api/authApi.test.ts` → FAIL.
- [ ] **Step 3:** Implement: in the mount effect, read `access` from `URLSearchParams(location.search)`; if present,
  `history.replaceState(null, '', location.pathname + remaining search + hash)`, then `redeemAccessLink`; on 401 set
  notice `"This access link is no longer valid."` and fall back to `fetchCurrentUser`; on 429 reuse the login page's
  text. Chip: `user.guest ? 'Guest' : \`${user.username} (${user.role})\``.
- [ ] **Step 4:** Run `cd frontend && npx vitest run` and `npx tsc -b` → PASS.
- [ ] **Step 5: Commit** (user runs): `git add frontend && git commit -m "feat: open the app with a guest access link"`

### Task 4: Admin page "Access links"

**Files:**
- Create: `frontend/src/api/accessLinkApi.ts`, `frontend/src/pages/AccessLinksPage.tsx`
- Modify: `frontend/src/navigation.ts` (`| { name: 'accessLinks' }`), `frontend/src/App.tsx` (nav button + route, ADMIN only)
- Test: `frontend/src/api/accessLinkApi.test.ts`, `frontend/src/pages/AccessLinksPage.test.tsx`, `frontend/src/App.test.tsx`

**Interfaces:**
- Consumes: Task 2 endpoints.
- Produces: `listAccessLinks(): Promise<AccessLinkItem[]>`, `createAccessLink(label: string, validDays: number): Promise<CreatedAccessLink>`,
  `revokeAccessLink(id: string): Promise<void>`; `AccessLinkItem { id, label, createdAt, validUntil, lastUsedAt: string | null }`,
  `CreatedAccessLink = AccessLinkItem & { code: string }` (without `lastUsedAt`).

- [ ] **Step 1: Tests (fail):**
  - Page: form with "Label" and "Valid for (days)" (default `30`, `min=1`, `max=90`); helper text
    "Organisation or purpose, not a person's name."; submit "Create" → shows
    `${location.origin}/?access=<code>` in a read-only field with a "Copy" button and the note
    "Shown only once. Copy it now."; list reloads.
  - List columns: Label, Valid until, Last used ("never" when null); "Revoke" asks `window.confirm` then calls revoke and reloads.
  - Backend 400 message shown as alert.
  - App: nav button "Access links" visible for ADMIN, not for USER or guest.
- [ ] **Step 2:** Run `npx vitest run src/pages/AccessLinksPage.test.tsx src/App.test.tsx src/api/accessLinkApi.test.ts` → FAIL.
- [ ] **Step 3:** Implement page and API module following `PortfolioPage`/`portfolioApi` patterns; dates via existing
  formatting helpers if present, else `toLocaleDateString('de-DE')`.
- [ ] **Step 4:** Run `cd frontend && npx vitest run` → PASS.
- [ ] **Step 5: Commit** (user runs): `git add frontend && git commit -m "feat: admin page for guest access links"`

### Task 5: Privacy policy

**Files:**
- Modify: `frontend/src/pages/DatenschutzPage.tsx` (German and English), `frontend/src/pages/DatenschutzPage.test.tsx`

Text (draft; the user reviews it before commit). German, section 2, replace the sentence "Zugänge vergibt
ausschließlich der Verantwortliche." with "Zugänge (Benutzerkonten und persönliche Zugangslinks) vergibt
ausschließlich der Verantwortliche." English likewise: "access (user accounts and personal access links) is granted
exclusively by the controller."

New paragraph in section 5 after "Nutzerkonto" / "User account":

> **Zugangslink:** Statt mit Benutzername und Passwort kann der Login über einen persönlichen Link erfolgen, den der
> Verantwortliche vergibt. Gespeichert werden nur ein nicht umkehrbarer Hash des Links, eine Bezeichnung (kein Name
> einer Person), Erstellungszeitpunkt, Ablaufdatum (höchstens 90 Tage) und der Zeitpunkt der letzten Nutzung. Ein
> widerrufener Link wird sofort gelöscht, ein abgelaufener automatisch, technisch bedingt mit einer Verzögerung von
> bis zu etwa 48 Stunden. Bei jeder Nutzung werden die Kennung des Links, die IP-Adresse, der Zeitpunkt und das
> Ergebnis protokolliert; für dieses Protokoll gilt dasselbe wie für das Login-Protokoll.

> **Access link:** Instead of a username and password, you can log in with a personal link issued by the controller.
> Only an irreversible hash of the link, a label (not a person's name), the time of creation, the expiry date (at
> most 90 days) and the time of last use are stored. A revoked link is deleted at once, an expired one
> automatically, for technical reasons with a delay of up to about 48 hours. Each use logs the link's identifier,
> the IP address, the time and the result; this log is handled like the login log.

"Tageslimit"/"Daily limit": "pro Konto" → "pro Konto bzw. Zugangslink" / "per account" → "per account or access link".
"Stand: Dezember 2026" stays.

- [ ] **Step 1: Test (fail):** German shows heading text `Zugangslink:`; English shows `Access link:`.
- [ ] **Step 2:** Run `npx vitest run src/pages/DatenschutzPage.test.tsx` → FAIL.
- [ ] **Step 3:** Insert the texts above.
- [ ] **Step 4:** Run `cd frontend && npx vitest run` → PASS; `cd backend && mvn -q test` → PASS.
- [ ] **Step 5: Commit** (user runs): `git add frontend && git commit -m "docs: privacy policy for guest access links"`
