# Projektstatus: Value Screener

Letztes Update: 2026-12-20

## Own domain, live (2026-12-19, PR #14)

Spec `docs/superpowers/specs/2026-12-15-custom-domain-design.md`, plan `docs/superpowers/plans/2026-12-17-custom-domain.md`.

- **`infra/foundation`:** Route 53 hosted zone for `<domain>` (`prevent_destroy`), CAA on the apex (Amazon only, no
  wildcard issuance), output `name_servers`. Applied with the Admin role.
- **`infra/app`:** ACM certificate in `us-east-1` for `value-screener.<domain>` only (DNS validation), CloudFront alias,
  `sni-only` / `TLSv1.2_2021`, alias A/AAAA records, outputs `app_url` and `cloudfront_domain` (old address stays).
- **Backlog "viewer TLS minimum":** done (live 2026-12-19). It applies only to
  `value-screener.<domain>`; the old `*.cloudfront.net` address keeps CloudFront's default (`TLSv1`).
- **Privacy policy:** checked, no change needed. DNS stays at AWS (already named as processor in section 3); the
  registrar gets no visitor data.
- **Runbook:** `docs/aws/custom-domain-runbook.md` (first setup, new AWS account). Costs: zone about 0.50 USD/month.
- **Rollout 2026-12-19:** domain registered at a German registrar (2FA, auto-renew, transfer lock), both stacks
  applied, name servers delegated. Live check passed: HTTPS with all security headers, login, a new access link
  created and opened on the new host, old CloudFront address still answers. The TLS minimum is set per plan; a
  TLS 1.1 handshake test was not possible (the ops `curl` has no TLS 1.1).
- **Use:** create new access links only while signed in on the new host.

## Guest access links, live (2026-12-15, PR #13, tag `v3.5.0`)

Spec `docs/superpowers/specs/2026-12-13-access-links-design.md`, plan `docs/superpowers/plans/2026-12-14-access-links.md`.
Before this: `v3.3.0` (showcase polish) and `v3.4.0` (privacy policy German + English, Impressum) are live.

- **Link login:** `/?access=<code>` logs a guest in without username and password. The frontend removes the code from
  the address bar first, then posts it once to `POST /api/auth/access-link`; the backend checks the SHA-256 hash,
  expiry and revocation and creates a normal session (same `SessionLogin` setup as the password login: new session
  id, new CSRF token). Role is always USER (fixed in code); an admin who opens a link keeps the admin session. Unknown,
  expired and revoked codes get the same 401. The login IP throttle and `LoginAudit` (link id + IP, never the code or
  label) apply. Header shows "Guest"; the daily deep-analysis limit counts per link.
- **Admin page "Access links"** (ADMIN only, backend `/api/admin/**` → ADMIN incl. GET): label (organisation or
  purpose, no person's name) + validity 1-90 days (default 30) → link shown once to copy; list with label, valid
  until, last used, "Revoke".
- **Storage:** same DynamoDB table, pk `ACCESSLINK`, sk = code hash, `ttl` = valid until. Revoke deletes at once.
  No AWS/Terraform change. SSM usernames starting with `access-link:` are rejected at startup.
- **Privacy policy:** new paragraph "Zugangslink" / "Access link" plus adjusted sections 2, 4 and 5 (both languages,
  approved by the user).
- **Known limit (accepted):** revoking a link does not end sessions already opened with it (they end after 2 h idle).
- Reviews: one per task plus a whole-branch review ("ready to merge"), one fix wave (guest notes for failed redeem
  and expired session, auth error handling for the link endpoint). Tests: backend 587, frontend 200, all green.
- **Deferred minors:** empty `?access=` stays in the URL; no own test for 503 on the link endpoint (same path is
  tested for `/login`); admin API: literal `null` body → 500, malformed JSON → Spring's default 400; 429 note says
  "login attempts"; admin page: no copy confirmation, stale load error, no in-flight guard on "Revoke", a just
  created link stays visible after revoking it, small a11y gaps, missing failure-path tests;
  `security.auth` ↔ `security.accesslink` package cycle (harmless).
- **Live** with `v3.5.0` (deploy green). Live check by the user passed: create a link, open it in a private window
  ("Guest", USER view), revoke it, open it again (note "no longer valid").
- **Next:** own domain instead of the CloudFront address, see `docs/superpowers/plans/2026-12-15-custom-domain-handoff.md`.

**Deutsche Kurzfassung:** Gäste können jetzt über einen persönlichen Link ohne Benutzername und Passwort hinein und
sehen genau die USER-Ansicht. Du erstellst die Links auf der neuen Admin-Seite (Bezeichnung + Gültigkeit), siehst,
wann sie zuletzt benutzt wurden, und kannst sie widerrufen. Gespeichert wird nur ein Hash des Codes. Die
Datenschutzerklärung ist in beiden Sprachen ergänzt. Seit `v3.5.0` live und von dir getestet.

## Showcase polish (2026-11-27, branch `feature/showcase-polish`, PR open)

Spec `docs/superpowers/specs/2026-11-26-showcase-polish-design.md`, plan
`docs/superpowers/plans/2026-11-26-showcase-polish.md`.

- **English everywhere:** UI texts, error messages, footer disclaimer, thesis note, backend deep-analysis messages,
  the deep-analysis Lambda and the thesis purchase note ("Buy:" instead of "Kauf:"; stored old notes stay as data).
  Impressum and Datenschutz content stays German; links read "Legal notice (Impressum)" / "Privacy (Datenschutz)".
  Dates `en-GB` ("15 Jan 2026"), numbers `en-US`; input still accepts `,` and `.`.
- **Design:** one global `frontend/src/styles.css` (no new dependency, CSP-safe), cards, header with active page,
  research list as column rows, criteria grid, status badges ("In portfolio", "Stale", "Holding", "Watching",
  "Rejected", "Not researched"). Compact list below 800 px.
- **Project overview** (`ProjectOverview`) on the login page and the start page; portfolio wording "The operator's
  personal portfolio, shown as an example and not as investment advice." Unused `LandingPage` removed.
- **README** rewritten in English for showcase visitors: features, research flow and architecture as Mermaid, security in
  general terms only, built vs. roadmap, six screenshots in `docs/images/`, developer section shortened. The local
  research skill is described as an interim way to create sample data until the in-app deep analysis exists.
- Final review: two Important findings fixed (German "Kauf:", list overflow at 641-720 px). Tests: backend green,
  frontend 175.
- **Deferred minors:** portfolio screenshot (German date placeholder, cut-off "Log out", shows "admin"), README roles
  table mentions rough account counts, unused `.facts` CSS, legal links shown twice on the login page.
- **Next:** user pushes and opens the PR; after merge a `v3.3.0` tag deploys. Then check live: login page overview,
  English texts, badges.

**Deutsche Kurzfassung:** Die App ist jetzt komplett englisch (Rechtstexte bleiben deutsch), hat ein ruhiges Design
mit Karten und farbigen Badges und zeigt auf Login- und Startseite eine kurze Projektübersicht. Die README ist für
Besucher des Vorzeigeprojekts neu geschrieben, mit Diagrammen und Screenshots. Nach dem Merge deployt ein `v3.3.0`-Tag.

## Task 11: lighter research list, live (2026-11-26, PR #11, tag `v3.2.0`)

Spec `docs/superpowers/specs/2026-11-26-lighter-research-list-design.md`, plan
`docs/superpowers/plans/2026-11-26-lighter-research-list.md`.

- **Index item** (`SNAPINDEX / ISIN#…`) now carries `ticker`, `companyName`, `country`, `groupKey`, `groupSource`,
  `lastResearchedAt` (absent values left out), still written in the save transaction.
- **`GET /api/research/snapshots`** returns summary rows from the index (`SnapshotSummaryView`: no findings, no
  description); ~3 RCU at 100 snapshots instead of ~128. The `?group=` filter and the full-read repository methods
  are gone. A v1 item without name shows the ISIN as name until the next save.
- **Backfill v2** (marker `META / INDEX#snapshots-v2`) fills existing snapshots once at Lambda init (profile `aws`
  sets `seed-groups: true`); it never overwrites an item that already has a name.
- **Frontend:** `SnapshotSummary` type for overview, grouping and portfolio; the pages look the same.
- Tests: backend 558, frontend 175. Final review: one Important (null name crashed sort/search) fixed; minors in
  the plan's result notes.
- **Live** with `v3.2.0` (deploy green). Live check by the user: overview groups, names, "im Portfolio", country
  view, portfolio to detail, and a research sync all work. If a row ever shows the ISIN as name, re-push it with
  `scripts/push-research.sh <ISIN>`.

**Deutsche Kurzfassung:** Die Research-Liste liest jetzt nur noch den kleinen Index statt aller kompletten
Snapshots. Der Index bekommt dafür Name, Ticker, Land, Gruppenquelle und Datum; vorhandene Snapshots werden beim
ersten Start einmal nachgefüllt. Übersicht und Portfolio sehen gleich aus. Seit `v3.2.0` live und von dir geprüft.

## Serverless rewrite part 3 done: app live, CI deploy, research sync (2026-11-24)

Plans: `docs/superpowers/plans/2026-11-22-terraform-data-app.md` (Tasks 1–9, "Result" notes per task) and
`docs/superpowers/plans/2026-11-24-research-sync-live.md` (Task 10). Tasks 1–7 on branch
`feature/terraform-data-app` (PR #9), Task 8 via PR #10, the rest directly on `main`.

- **Session hardening** (backend): transaction conflicts skipped instead of 500, items without time attributes read as
  absent, size limits on deserialization (16 KB, depth 20, ...), new sessions only with `attribute_not_exists`.
- **`infra/data`** (applied): table `value-screener` (20/20, TTL, PITR, deletion protection, `prevent_destroy`; a
  backend test compares it with `TableDefinition`), SSM secrets via write-only `value_wo` (proved: no value in
  state): admin hash, user 0, research sync token hash. Real values entered by the user in the console.
- **`infra/app`** (applied): deep-analysis Lambda (512 MB, 10 s), backend Lambda (1024 MB, 29 s, SnapStart, minimal
  policy, research sync on), origin secret, HTTP API (payload 1.0, rate 5 / burst 10), private frontend bucket,
  CloudFront (origin secret header, viewer address, strict CSP, HSTS), deploy role rights (`deploy_role.tf`).
- **Live bug fixed:** with HTTP API payload 2.0 the Java adapter kept only the first `Set-Cookie`, so the login lost
  `JSESSIONID`. Now payload **1.0** (`getAwsProxyHandler`); a handler test logs in end to end. Backend 553 tests.
- **CI deploy** (`.github/workflows/deploy.yml`): a `v*` tag runs the tests of all three modules, uploads both zips,
  `update-function-code` → `publish-version` → wait until active → alias `live`, then frontend `s3 sync --delete` and
  invalidation. Role ARN, buckets and distribution id are GitHub repository variables. The old ECR/ECS workflow is
  gone. `v3.0.0` and `v3.1.0` deployed green; `terraform plan` in `app` afterwards: `No changes`.
- **OIDC lesson:** GitHub's token subject carries ids, `repo:<owner>@<owner id>/<repo>@<repo id>:ref:...` (seen in
  CloudTrail). The deploy role trusts exactly that form (`infra/foundation`, variable `github_repository`).
- **Research sync live:** `scripts/push-research.sh <ISIN>` on the host sends one reviewed snapshot (group assigned)
  from the local backend to live; tested with groups. The tokens live only in `~/.config/value-screener/live.env`.
- **Live checks:** direct API 403, via CloudFront 401; USER and ADMIN log in; buy works; security headers present;
  synced snapshots show in their groups.
- **Next:** Task 11, lighter list endpoint for the research overview (backend + frontend, own plan), **before the
  live table holds about 30 snapshots** (one overview load reads all snapshots: ~13 RCU at 10, ~128 at 100, table
  has 20). Entry point:
  [`docs/superpowers/plans/2026-11-24-part3-done-handoff.md`](docs/superpowers/plans/2026-11-24-part3-done-handoff.md).

**Deutsche Kurzfassung:** Teil 3 ist fertig. Die App läuft live über CloudFront, Login als USER und ADMIN
funktioniert. Deployt wird jetzt per Versions-Tag: GitHub testet, baut und bringt beide Lambdas und das Frontend
live (`v3.0.0`, `v3.1.0` grün). Dabei gelernt: GitHub schickt im Anmelde-Token IDs statt nur den Namen, die Rolle
vertraut jetzt genau dieser Form. Der Research-Sync ist eingeschaltet: Du überträgst geprüfte Snapshots mit
`scripts/push-research.sh <ISIN>` von deinem Rechner aus ins Live-System. Nächster Schritt ist Task 11, die
schlankere Research-Liste, bevor live etwa 30 Snapshots liegen.

## Serverless rewrite part 2 done: Terraform foundations (2026-11-21)

Plan: `docs/superpowers/plans/2026-11-18-terraform-foundations.md`. Branch `feature/terraform-foundations`.

- **Two environments:** this WSL is the credential-free sandbox (Terraform only; Claude runs `fmt`, `validate`,
  `terraform test` with `mock_provider`). The user's ops environment has the AWS CLI and runs `plan`/`apply`.
- **Sign-in (tested):** the `admin` role trust requires MFA present and MFA age < 1200 s. Profile `vs-admin` needs
  `mfa_serial`; right after a fresh `aws login --profile vs-login`, Terraform gets credentials via
  `eval "$(aws configure export-credentials --profile vs-admin --format env)"` (valid about 1 h).
- **Applied in AWS:**
  - `infra/bootstrap` (local state, backup outside the repo): state bucket `value-screener-tfstate-<account>`.
  - `infra/foundation` (S3 backend, key `foundation/terraform.tfstate`, `use_lockfile`): artifact bucket
    `value-screener-artifacts-<account>` (old versions expire after 30 days), GitHub OIDC provider, deploy role
    `value-screener-github-deploy` (only `refs/tags/v*` of `BenjaminS01/value-screener`; artifact bucket rights
    only), empty backend role `value-screener-backend`, budget `value-screener-monthly` (5 USD; alerts at 1 USD
    actual and 3 USD forecast) with automatic deny action at 5 USD on the backend and deploy role (status
    `STANDBY`; policy simulator shows `explicitDeny`).
- **Decisions:** Lambda concurrency quota is 10 → no reserved concurrency in part 3. Backend role lives in
  `foundation`; `app` attaches permissions to it and to the deploy role.
- **Account cleanup:** old OIDC provider, old budget, old roles (ECR push, ECS, EC2, budget action, Lambda test
  roles) and old customer-managed policies deleted by hand.
- `docs/aws/budget-deny-policy.json` removed (now in `infra/foundation/budget.tf`).
- **Next:** part 3 (`data`, `app`). Entry point:
  [`docs/superpowers/plans/2026-11-21-terraform-app-handoff.md`](docs/superpowers/plans/2026-11-21-terraform-app-handoff.md).

**Deutsche Kurzfassung:** Teil 2 ist fertig und in AWS angelegt: State-Bucket, Artefakt-Bucket, GitHub-Zugang mit
Deploy-Rolle (nur Versions-Tags), leere Backend-Rolle und Budget 5 $ mit automatischer Sperre (getestet). Die
Anmeldung braucht frische MFA (unter 20 Minuten). Lambda-Quote ist 10, deshalb keine festen Obergrenzen. Alte Reste
im Konto sind gelöscht. Nächster Schritt: Teil 3.

## Small improvements (2026-11-18, PR #7)

- **Removed dead code:** `HistoryQuery.count`, `LoginAttemptGuard.IpState.expired`.
- **Scripts:** `dev-up.sh`, `docker/claude-sandbox/run.sh`, `scripts/push-research.sh` are stored executable in
  git (mode 100755; `core.fileMode=false` had let the bit get lost on rewrite).
- **Stock group history removed** (design: `docs/superpowers/specs/2026-11-18-remove-group-history-design.md`):
  no group history is written or read; the history API returns only `findings`. Delete protection of groups is
  unchanged: `CompanySnapshotRepository.save(..., boolean groupChanged)` marks the new group as referenced when
  the group key changes. The finding history stays. Old group history items in a local table are ignored.
- **Research detail page:** the group appears once as text; ADMIN gets "Bearbeiten" → select + "Speichern".
  An unchanged group is not saved (so confirming an AI group as manual by re-saving it is no longer possible).
- **Portfolio page:**
  - "Verkaufen" renamed to "Teilverkauf".
  - "Korrigieren" edits the row in place (`AdminPositionRow` replaces `PositionActions`); an unchanged row is
    not saved.
  - Headings "Gehaltene Positionen" and "Position kaufen" (the latter ADMIN only).
- Tests: backend 537, frontend 175, all green.
- **Next:** part 2 (Terraform foundations) with its own plan. **Entry point for the new session:**
  [`docs/superpowers/plans/2026-11-18-terraform-foundations-handoff.md`](docs/superpowers/plans/2026-11-18-terraform-foundations-handoff.md).

**Deutsche Kurzfassung:** Toter Code entfernt, Skripte in git ausführbar, Gruppenverlauf entfernt (Löschschutz
für benutzte Gruppen bleibt), Gruppe auf der Detailseite per „Bearbeiten“ änderbar, im Portfolio „Teilverkauf“,
Korrigieren direkt in der Tabellenzeile und getrennte Abschnitte für gehaltene Positionen und Kaufen. Nächster
Schritt: Teil 2 (Terraform-Grundlagen).

## Backlog for later plans (2026-11-18)

Collected from the reviews of part 1 and the package cleanup. Not done now on purpose; each item goes into the
plan named here. Dead code (`HistoryQuery.count`, `IpState.expired`) was removed in the small-improvements commit.

- **Part 3, first task (session hardening, before anything goes live):**
  - `DynamoSessionRepository.save`: a transaction conflict on the conditional put / id-change transaction
    currently ends in a 500; skip the write silently like the condition-failed case (never revive).
  - `findById`: an item without `created`/`lastAccessed`/`maxInactiveSeconds` should read as absent, not 500.
  - `SerializationSupport` filter: add `maxdepth`/`maxrefs`/`maxbytes`/`maxarray` limits in front of the
    allow-list (a real security context is ~1.3 KB).
  - New sessions: put with `attribute_not_exists(pk)`; on a condition failure check whether the stored item is
    our own (same `created`, i.e. an SDK retry) before treating it as a collision.
  - End-to-end assertion that a stored session has `maxInactiveSeconds` = 7200.
- ~~Task 11, lighter list endpoint~~: done and live 2026-11-26 (`v3.2.0`). Its deferred minors (comment in
  `StockGroup.java`, backfill robust per item, unknown `groupSource`) join the cleanup below.
- **Next plan that touches persistence/groups (general cleanup):**
  - Rename `persistence/HistoryQuery` → `PartitionQueries` (it reads snapshot, index and history partitions).
  - `app.dynamodb.seed-groups` as a field of `DynamoProperties` instead of two `@Value`s.
  - `Ttl.epochSeconds`: round up instead of truncating (an item can read as expired up to <1 s early).
  - Group delete with a stale version: answer with the conflict body instead of "was assigned to a stock".
  - `ItemConditions.versionEquals(null)`: `IllegalStateException` instead of `IllegalArgumentException`.

**Deutsche Kurzfassung:** Offene Punkte aus den Reviews, bewusst nicht jetzt umgesetzt: Session-Härtung als
erster Task von Teil 3 (erledigt), schlankere Research-Liste (Task 11, seit 2026-11-26 live), kleine Aufräumarbeiten im nächsten Plan,
der Persistenz oder Gruppen berührt. Toter Code ist bereits entfernt.

## Package structure cleanup (2026-11-18)

Pure moves, no behaviour change; the existing backend suite (541 tests) stays green.

- **Backend layout (`com.valuescreener`):**
  - `thesis/` (investment thesis, split out of research)
  - `research/` with `snapshot`, `history`, `group`, `ingest`
  - `persistence/` (now also holds `HistoryQuery`)
  - `security/` with `auth`, `session`, `throttle`, `machinetoken`, `edge`
  - root: `ClockConfig` (tests: `MutableClock`, `SecuritySliceTestConfig`)
- **Prototype folder:** `company-research-agent/` moved to `prototypes/` (with `prototypes/README.md`).
- **Removed:** `BASTI.md`.
- **Docs and scripts:** main-class paths for `MachineTokenGenerator` and `AdminPasswordHashGenerator` updated
  in `dev-up.sh`, `.env.example`, `README.md`.
- **Visibility:** a few research and security classes/members went package-private to `public` because they are
  now used across the new packages (e.g. `HistoryQuery`, `StockGroup.trimUpper`, `SerializationSupport`,
  `LoginAudit`).
- **Next:** the user's follow-up improvements (done, see "Small improvements"), then part 2.

**Deutsche Kurzfassung:** Backend-Pakete nach Themen aufgeteilt (`thesis`, `research/{snapshot,history,group,ingest}`,
`security/{auth,session,throttle,machinetoken,edge}`), `company-research-agent` liegt jetzt in `prototypes/`,
`BASTI.md` entfernt, Klassenpfade in Skript und Doku angepasst. Nur Verschiebungen, 541 Tests bleiben grün.
Nächster Schritt: deine Verbesserungen (erledigt), danach Teil 2 (Terraform-Grundlagen).

## Serverless rewrite part 1 done (2026-11-16)

**Part 1 (local backend rewrite) is finished on branch `feature/serverless-backend`; the final review fixes
(see "Final fix wave" below) are committed by the user, then the branch is merged.** Nothing touched real AWS.

- **Built (commits):**
  - `4061c90` DynamoDB foundation (one table `pk`/`sk`/`ttl`), daily limits via transactions
  - `60a3f89` portfolio and theses
  - `814b691` stock groups with seeder, revised group catalog
  - `cafc1fb` research snapshots with embedded findings and history
  - `371eb38` sessions and login throttling in DynamoDB
  - `4026e79` Postgres, JPA and Flyway removed
  - `e1d3eeb` sandbox reaches the backend with rootless Docker
  - `d6d5865` Task 7: `StreamLambdaHandler` (SnapStart-ready), `OriginVerifyFilter` (`X-Origin-Verify`),
    CloudFront viewer address in `ClientIpResolver`, SSM via Spring Cloud AWS (profile `aws` only),
    deep-analysis alias qualifier, Lambda zip via `maven-assembly-plugin`.
- **Decisions made during the work:**
  - Revised group catalog (spec 6.5), 35 seeded groups.
  - Buying a position and its purchase reason are one atomic transaction.
  - Request size limits added.
  - Sessions use `attribute_exists` conditions (a stored session that vanished is never revived), no optimistic versioning.
  - `app.dynamodb.seed-groups` flag: off by default, `true` in `application-aws.yml` (Terraform creates the table).
  - Node 20 is needed for the frontend tests.
  - Rootless Docker sandbox fix (`e1d3eeb`).
  - Retry jitter uses `SecureRandom` (ThreadLocalRandom state would be frozen in the SnapStart snapshot).
  - Versions: `aws-serverless-java-container-springboot3` 2.0.3 (built against Spring 6.1), Spring Cloud AWS 3.2.1.
- **Final fix wave (whole-branch review, 2026-11-17):**
  - Portfolio lists (admin and user) are sorted by company name (case-insensitive), then ISIN.
  - Snapshot index: every snapshot save also writes a tiny index item (`pk=SNAPINDEX`, `sk=ISIN#<isin>`,
    `groupKey`) in the same transaction. Group counts and the portfolio group lookup read only this partition
    (eventually consistent) instead of the 5-10 KB snapshot items; read-only lists and history use eventually
    consistent reads. `SnapshotIndexBackfill` (after the group seeder, marker `META / INDEX#snapshots-v1`) fills
    the index for data saved before.
  - SSM names fixed to `/value-screener/app.users.<n>.username` / `.password-hash` (brackets are invalid in SSM).
  - A single-item write colliding with an in-flight transaction (`TransactionConflictException`) is now a 409,
    not a 500.
  - ISINs and group keys that can never exist (e.g. 2000 characters) get the pre-branch status codes
    (404 / 400 / 422) without reaching DynamoDB.
  - Ingest guard: profile `aws` refuses to start with `app.research-ingest.enabled=true`.
  - `docker-compose.yml` publishes DynamoDB Local on `127.0.0.1` only.
- **Accepted residual:** `GET /api/research/snapshots` still returns full snapshots, so one overview load reads
  the whole SNAPSHOT partition once (eventually consistent: about 128 RCU at 100 snapshots, table has 20 RCU).
  Follow-up before research sync: a lighter list endpoint (changes the frontend contract).
- **Tests:** backend 541 (Maven, DynamoDB Local), frontend 170 (Vitest). Lambda zip about 46 MB, 105 jars under `lib/`.
- **Next step:** part 2, Terraform foundations (state, IAM, budgets), with its own plan. Terraform values for
  part 3: handler `com.valuescreener.lambda.StreamLambdaHandler::handleRequest`, SSM parameter names in
  `application-aws.yml` (extra users: `app.users.<n>.username` and `.password-hash`, both from SSM; the admin
  username is the env var `ADMIN_USERNAME`), alias `live`. CloudFront's origin request policy must forward the CloudFront-generated
  `CloudFront-Viewer-Address` (overwriting any client-sent value) and CloudFront must add `X-Origin-Verify`.
  The SSM parameter `/value-screener/app.security.origin-verify.secret` is required: in profile `aws` the app
  refuses to start without it.
- **Kurzfassung (Deutsch):** Teil 1 ist fertig: Das Backend läuft komplett auf DynamoDB und ist mit
  Lambda-Handler, geheimem Origin-Header, echter Client-IP, SSM-Secrets und Alias `live` bereit für AWS.
  Backend 541 Tests, Frontend 170 Tests, alles lokal. Die Abschluss-Review ist eingearbeitet: Portfolio nach
  Firmenname sortiert, kleiner Snapshot-Index (Gruppenzählung und Portfolio-Gruppen lesen nur ihn), gültige
  SSM-Namen, 409 statt 500 bei Transaktionskonflikten, Prüfung überlanger ISINs und Gruppenschlüssel,
  Ingest-Sperre im AWS-Profil und DynamoDB Local nur auf 127.0.0.1. Bekannter Restpunkt: die Übersicht liest
  weiterhin alle Snapshots (schlankere Liste vor dem Research-Sync). Nächster Schritt ist Teil 2
  (Terraform-Grundlagen) mit eigenem Plan.

## Serverless-Neuaufbau mit Terraform (2026-11-14): Plan und Entscheidungen

**Für eine neue Session zuerst lesen:** Design
[`docs/superpowers/specs/2026-11-14-serverless-terraform-design.md`](docs/superpowers/specs/2026-11-14-serverless-terraform-design.md)
und Plan Teil 1
[`docs/superpowers/plans/2026-11-14-serverless-backend-rewrite.md`](docs/superpowers/plans/2026-11-14-serverless-backend-rewrite.md).

- **Entschieden (2026-11-14, mit dem Nutzer):**
  - Die alte, von Hand gebaute AWS-Umgebung ist komplett gelöscht. Alles entsteht neu mit Terraform,
    nichts wird importiert.
  - Kosten gehen vor dem Lernwert von ECS und VPC.
  - Die Datenbank wechselt zu **DynamoDB** (provisioned, im kostenlosen Rahmen). Das Backend läuft als
    **Lambda mit SnapStart**, das Frontend in **S3 hinter CloudFront** (eine Adresse, kein CORS).
  - Es gibt kein VPC und keine Endpoints. Im Ruhezustand kostet das praktisch 0 $.
  - Secrets liegen im SSM Parameter Store. Der Nutzer trägt die Werte in der Konsole ein.
  - Terraform läuft lokal in WSL über `aws login` und die `Admin`-Rolle mit MFA. Claude führt nie
    `terraform` oder `aws` mit diesen Zugangsdaten aus.
  - Live gibt es zuerst nur einen Kurztest (Login, Portfolio, Gruppen). Der volle Live-Test kommt am
    Projektende zusammen mit dem Research-Sync.
  - Die lokalen Postgres-Daten sind Testdaten und werden verworfen.
- **Reihenfolge:**
  1. Backend-Umbau, lokal (Plan steht, 7 Tasks)
  2. Terraform-Grundlagen
  3. Terraform für die App
- **Stand (2026-11-14, historisch):** Design und Plan Teil 1 waren committet, die Umsetzung hatte noch nicht begonnen. Aktueller Stand: siehe Abschnitt "Serverless rewrite part 1 done" oben.
- **Nächster Schritt (2026-11-14, historisch, erledigt):** Der Nutzer legt den Branch `feature/serverless-backend` an. Danach Task 1 per
  Subagent-Driven Development, aber erst nach ausdrücklichem Go des Nutzers und mit vorheriger
  deutscher Konzepterklärung.
- **Überholt:** die Übergabedatei vom 2026-11-14 (ihre offenen Fragen sind im Design beantwortet), der
  Abschnitt zu Terraform und VPC-Endpoint unten in Phase 3 sowie die handgebaute Architektur von
  2026-09-20.

## v2 Phase 3 Tiefenanalyse-Demo per Lambda, nur Code (2026-11-13): aktueller Einstiegspunkt

**Phase 3 (Code) ist fertig.** Branch `feature/v2-phase3-deep-analysis-job` ist nach `main` gemergt (PR #4).
- **Spec:** [`docs/superpowers/specs/2026-11-12-v2-phase3-deep-analysis-lambda-design.md`](docs/superpowers/specs/2026-11-12-v2-phase3-deep-analysis-lambda-design.md)
- **Plan:** [`docs/superpowers/plans/2026-11-12-v2-phase3-deep-analysis-lambda.md`](docs/superpowers/plans/2026-11-12-v2-phase3-deep-analysis-lambda.md)
- **Geänderte Entscheidung (2026-11-12):** kein DynamoDB-Job in Phase 3. Das Backend ruft die Lambda
  synchron über das AWS SDK auf. Job-Tabelle, Stream und Polling kommen erst mit Chat und
  Zusammenfassung. Die Scope-Spec ist angepasst.
- **Umgesetzt:**
  - **Lambda-Modul `deep-analysis/`** (Quarkus 3.33, `quarkus-amazon-lambda`, Handler
    `deep-analysis-demo`): antwortet mit „Noch nicht implementiert …“, „Hallo von AWS Lambda“ und
    harmlosen Metadaten (Funktion, Version, Region, Speicher, Request-ID, Kaltstart, Zeitpunkt).
    Nie ARN, Account-ID oder Log-Namen. Eigener CI-Job.
  - **Tageslimits in Postgres** (Migration V7 `usage_counter`): 5 pro USER, 20 pro ADMIN, 100
    gesamt pro Tag (`app.limits.*`). Ein atomarer Upsert pro Zeile, Konto- und Gesamtzeile in einer
    Transaktion. Bei Fehlern wird nichts erstattet.
  - **Aufruf über das AWS SDK** (`LambdaClient`, SDK 2.58.0): Region fest, Timeout 10 s, keine
    SDK-Wiederholungen (ein gezählter Klick = höchstens ein Lambda-Aufruf). Lokal (Profil `local`)
    antwortet eine gekennzeichnete Simulation (`app.deep-analysis.mode: stub`).
  - **Endpunkte:** `POST /api/research/snapshots/{isin}/deep-analysis` (404 → 429 → 502) und
    `GET /api/research/deep-analysis/quota`. Einzige Security-Ausnahme: USER darf genau diesen POST.
  - **Frontend:** Abschnitt „F. Tiefenanalyse“ mit „Heute noch n von m Analysen“, Button, Ergebnis
    und „Quelle: AWS Lambda“ bzw. „Quelle: lokale Simulation“.
- **Commits:** `e39cab7` (Spec und Plan), `ceb8dd7`, `da6393f`, `38a643e`, `d25e40d`, `8981316`
  (5 Tasks) und `e73b0a6` (Korrekturen aus der Schlussprüfung).
- **Prüfung:** Backend 382 Tests grün, `deep-analysis` 8 Tests grün, Frontend 170 Tests grün,
  `npm run build` grün. Manueller Test durch den Nutzer am 2026-11-13 bestanden.
- **Bekannte Punkte:**
  - Spring Boot 3.3.5 bringt einen zu alten Apache HttpClient 5 für das SDK mit; die Versionen sind
    in `backend/pom.xml` angehoben (TODO: beim nächsten Spring-Boot-Update entfernen).
  - **Wird das Backend in ECS neu ausgerollt, bevor die Lambda existiert,** endet jeder Klick nach
    ca. 10 s mit 502 und verbraucht trotzdem eine Analyse (keine Kosten). Bis dahin dort
    `APP_DEEP_ANALYSIS_MODE=stub` setzen oder die Lambda zuerst anlegen.
  - Der lokale Entwicklungsmodus der Lambda (`mvn quarkus:dev`, Port 8090) ist beschrieben, aber
    noch nicht von Hand ausprobiert.
- **Übergabe für die Terraform-Session:** [`docs/superpowers/plans/2026-11-14-terraform-handoff.md`](docs/superpowers/plans/2026-11-14-terraform-handoff.md) (AWS-Ist-Stand, Stolperfallen, offene Fragen). Wie es genau weitergeht, entscheidet der Nutzer dort.
- **Nächster Schritt:** Lambda und Rechte mit Terraform anlegen und deployen:
  - Lambda `deep-analysis-demo` (Java 21, wenig Speicher, Funktions-Timeout ≤ 10 s, Reserved
    Concurrency klein, z. B. 2).
  - ECS-Task-Rolle bekommt nur `lambda:InvokeFunction` auf genau diese Funktion.
  - Entscheidung zum Weg aus dem privaten VPC ohne NAT: Interface-VPC-Endpoint für Lambda
    (ca. 7–8 $/Monat pro AZ) oder eine Alternative.
  - Danach Live-Test als USER und ADMIN.

## v2 Phase 2 (2a + 2b) fertig (2026-11-12): abgeschlossen, nach `main` gemergt

**Phase 2 ist fertig.** Branch `feature/v2-phase2-frontend` wird nach `main` gemergt.
- **2b-Spec:** [`docs/superpowers/specs/2026-11-12-v2-phase2b-data-age-thesis-history-design.md`](docs/superpowers/specs/2026-11-12-v2-phase2b-data-age-thesis-history-design.md)
- **2b-Plan:** [`docs/superpowers/plans/2026-11-12-v2-phase2b-data-age-thesis-history.md`](docs/superpowers/plans/2026-11-12-v2-phase2b-data-age-thesis-history.md)
- **2b umgesetzt:**
  - **Daten-Alter:** Befunde älter als 9 Monate (`research.stale-after`, Standard `P9M`) gelten als
    „veraltet“. Jede Aktie zeigt „Zuletzt recherchiert …“ und bei Bedarf „Neu-Recherche erwägen“.
  - **Investment-These je ISIN:** drei Texte und der Status Beobachten/Abgelehnt.
    - **USER lesen sie** mit dem Hinweis „Persönliche Einschätzung des Betreibers, keine
      Anlageempfehlung.“, nur der ADMIN bearbeitet sie. Das ist eine geänderte Entscheidung, die
      Scope-Spec und das README sind angepasst.
    - „Halte ich“ wird aus dem Portfolio abgeleitet.
    - „Warum kaufst du?“ im Kaufen-Formular hängt den Text mit Datum an die These an.
  - **Recherche-Historie:** In zwei Tabellen wird nur geschrieben, nie geändert (Migrationen V5 und
    V6 für die These). Geänderte Befunde und Gruppenwechsel werden mit Herkunft festgehalten
    (INGEST, SYNC oder MANUAL). Auf der Detailseite gibt es „Verlauf (n)“ und einen
    „Gruppenverlauf“. *(Der Gruppenverlauf wurde am 2026-11-18 entfernt, nur der Befund-Verlauf
    bleibt.)*
    - Zahlen werden auf 4 Nachkommastellen gerundet, damit keine falschen Verlaufseinträge
      entstehen.
    - Eine Gruppe, die im Verlauf vorkommt, kann nicht gelöscht werden.
- **Commits 2b:** `6cea0ce`…`525b2eb` (5 Tasks; `bdcf709` enthält die These, trägt aber die Message von
  Task 2) und `94a5700` (Korrekturen aus der Schlussprüfung, mit einem Integrationstest gegen
  Postgres).
- **Prüfung:** Backend `mvn test` 343 Tests grün, Frontend `npm test` 155 Tests grün,
  `npm run build` grün. Manueller Test durch den Nutzer als ADMIN und USER am 2026-11-12 bestanden.
- **Bewusst offen gelassen (klein):**
  - Datumsangaben laufen in UTC, ein Kaufgrund kurz nach Mitternacht trägt das Datum des Vortags.
  - Keine Wertprüfung für die Gruppenquelle in V5.
  - Die Fehlermeldung bei ungültiger ISIN hängt davon ab, ob ein Kaufgrund mitgeschickt wird.
  - Dazu die kleinen Reste aus 2a (siehe unten).
- **Nächster Schritt (überholt, siehe Phase 3):** Phase 3 laut Scope-v2-Spec Abschnitt 12, „Job-Tabelle und
  Tiefenanalyse-Dummy“. Das ist der erste AWS-Baustein (DynamoDB, Gateway-Endpunkt, Lambda,
  Polling-Oberfläche, Nutzungslimits). Wie immer mit Spec und Plan.

## v2 Phase 2a Frontend (2026-11-12): abgeschlossen, Teil von Phase 2

**Phase 2a ist fertig.** Branch `feature/v2-phase2-frontend` (abgezweigt nach dem Merge von Phase 1, PR #2).
- **Spec:** [`docs/superpowers/specs/2026-11-08-v2-phase2a-frontend-design.md`](docs/superpowers/specs/2026-11-08-v2-phase2a-frontend-design.md)
- **Plan:** [`docs/superpowers/plans/2026-11-08-v2-phase2a-frontend.md`](docs/superpowers/plans/2026-11-08-v2-phase2a-frontend.md)
- **Umgesetzt:**
  - Das Frontend nutzt das Phase-1-Backend: Login-Sperre, Header, Startseite „Unsere Anwendung“,
    Impressum und Datenschutz ohne Login.
  - Portfolio je nach Rolle mit Kaufen, Verkaufen, Korrigieren und Löschen (nur ADMIN).
  - Research-Übersicht nach Gruppe oder Land, mit Suche.
  - Research-Detail mit allen 18 Kriterien; der ADMIN kann die Gruppe ändern.
  - Platzhalter für Quartalsberichte, KI-Chat und Tiefenanalyse.
  - Keine neuen npm-Pakete, kein Router, Aussehen schlicht und funktional.
- **Commits:** `95be5ba`…`472c2d0` (5 Tasks) und `d786dfa` (Korrekturen aus der Schlussprüfung; u. a.
  lieferte „Kaufen“ gegen das echte Backend einen Fehler, weil die 201-Antwort leer ist).
- **Prüfung:** `npm test` 119 Tests grün, `npm run build` grün. Manueller Test durch den Nutzer als
  ADMIN und USER am 2026-11-12 bestanden.
- **Bewusst offen gelassen (klein):**
  - Läuft beim Abmelden noch eine Anfrage und kommt mit 401 zurück, erscheint kurz „Sitzung
    abgelaufen“.
  - Kein Text „Keine Treffer“ bei leerer Suche.
  - Auf der Login-Seite stehen die Rechtslinks doppelt (auf der Seite und im Footer).
- Danach folgte Phase 2b (siehe oben).

## v2 Phase 1 Backend (2026-11-08): abgeschlossen, nach `main` gemergt

**Für eine neue Session zuerst lesen:
[`docs/superpowers/plans/2026-11-08-v2-phase1-handoff.md`](docs/superpowers/plans/2026-11-08-v2-phase1-handoff.md).**
**Phase 1 Backend ist fertig.** Branch `feature/v2-phase1-backend`: alle 8 Tasks des Phase-1-Plans
(Login, Rollen, Brute-Force-Schutz, Portfolio, lokaler Recherche-Eingang, Aktiengruppen, Export und
Live-Import) sind committet. Die Schlussprüfung des ganzen Branches ist erledigt, ihre Korrekturen sind in
`6ca504f` und `cc18fae` committet. Der komplette `mvn test` mit Docker ist grün (266 Tests, 2026-11-08).
Nächste Schritte: Branch abschließen (Merge nach `main`), danach die nächste Phase (Frontend) mit Spec
und Plan. Die Voraussetzungen für den Live-Betrieb stehen in Abschnitt 9 der Phase-1-Spec. Tokens und
Test der Übertragung ins Live-System erst ganz am Ende des Projekts (zu kompliziert, siehe Abschnitt 3a
im Übergabedokument).
Arbeitsweise mit dem Nutzer und zurückgestellte Punkte stehen ebenfalls im Übergabedokument.

## Neuplanung Scope v2 (2026-11-03): aktueller Einstiegspunkt

**Maßgeblich ist jetzt
[`docs/superpowers/specs/2026-11-03-app-scope-v2-design.md`](docs/superpowers/specs/2026-11-03-app-scope-v2-design.md).**
Die Spec geht allen älteren Dokumenten vor, Abschnitt 11 dort listet, was jeweils überholt ist.
Kurzfassung:

- **Ziel:** Vorzeigeprojekt und daneben eigenes Werkzeug zur Aktienanalyse.
- **Ganze App nur nach Login**, Rollen ADMIN (Nutzer selbst) und USER. USER sehen Positionen ohne
  Stückzahl oder Preis, lesen Recherchedaten und Quartalsberichte und nutzen Chat und
  Tiefenanalyse-Dummy mit Tageslimit. Nur der ADMIN bearbeitet das Portfolio und lädt Berichte hoch,
  ändert und löscht sie.
- **Oberfläche:** Portfolio und Research. Research ist auf eine Aktie ausgerichtet: Auswahl,
  Websuche-Daten, Quartalsberichte, KI-Chat mit Zusammenfassungs-Button, Tiefenanalyse-Button.
- **Tiefenanalyse:** Dummy-Lambda über Backend und DynamoDB-Job. Der Research Agent bleibt
  eingefroren.
- **Websuche-Daten im Chat:** erst validieren, hinter Feature-Flag.
- **Gestrichen:** Screening-Trichter, Scheduler, Alarme, öffentliche Leseansicht.
- Technik der Quartalsberichte:
  [`2026-11-03-quarterly-report-rag-design.md`](docs/superpowers/specs/2026-11-03-quarterly-report-rag-design.md)
  (an Scope v2 angepasst).
- **AWS-Stand:** ECS, RDS und Interface-Endpoints wurden am 2026-11-03 gestoppt, um das Guthaben zu
  schonen (118,40 $ Rest). Phasen 1–2 der neuen Planung laufen komplett lokal.
- **Login (entschieden 2026-11-03):** ein ADMIN-Account und eine Handvoll eigener USER-Accounts (gleiche Rolle,
  eigene Limits, eigener Chatverlauf) als Liste in der Konfiguration,
  kein Cognito, Session-Cookie, Schutz gegen Passwort-Raten pro IP. Details in Abschnitt 8 der Spec.
- **Ebenfalls entschieden:** Login-Seite vorerst nur funktional (Gestaltung in Phase 8), Limit-Zähler
  in RDS, Hosting darf teilweise aus AWS ausgelagert werden, wenn das deutlich Kosten spart und nicht
  kompliziert wird (vor Ende des Free Plans prüfen). Modellwahl und Limits später.
- **Nächster Schritt:** Phase 1 (Login mit Account-Liste und
  Rollen). Backend-Details, lokale Recherche mit Push ins Live-System und Aktiengruppen (2026-11-04):
  [`2026-11-04-v2-phase1-backend-research-groups-design.md`](docs/superpowers/specs/2026-11-04-v2-phase1-backend-research-groups-design.md).

Die Abschnitte darunter sind der Stand vor dieser Neuplanung. Wo sie Scope v2 widersprechen
(insbesondere „Portfolio Research UI“ und Thema 5 Teil B als öffentlicher Button), gilt Scope v2.

---

Stand bis 2026-10-19:
Aktuelle Phase: **Phase 4 (AWS-Deployment) läuft**, parallel zur AWS-Developer-Zertifizierungsvorbereitung
des Nutzers. Phase 1 weiterhin abgeschlossen, siehe unten.

**Sofortiger Einstiegspunkt für eine neue Session (Stand 2026-10-19, durch Scope v2 überholt):** Thema 4 ist komplett fertig (Backend läuft live in
AWS, volle CI/CD-Pipeline verifiziert). **Thema 5 ist geplant, aber noch nicht gebaut. Reihenfolge am
2026-10-19 mit dem Nutzer festgelegt: zuerst Teil B, die Showcase-Demo** — kleine, native Stub-Lambdas
ohne LLM-Aufruf (Button-Stub für `DeepResearchPlaceholder` mit Live-Zeitstempel, täglicher
EventBridge-Heartbeat à la "Hello from EventBridge, hier kommt künftig der echte Aufruf hin", DynamoDB,
Throttling/Tageslimit, SQS-DLQ). Nächster konkreter Schritt: Lambda-Grundkonzept erklären, dann die
DynamoDB-Tabelle anlegen. **Teil A (echter Company Research Agent) kommt erst danach** — dort ist noch
offen und erst dann zu bestätigen: `company-research-agent/` ist eine normale Spring-Boot-WebMVC-App,
Vorschlag ist Deployment über den **AWS Lambda Web Adapter** (Container-Image, kein Code-Umbau). Details
stehen in
[`docs/superpowers/plans/2026-09-20-aws-deployment-plan.md`](docs/superpowers/plans/2026-09-20-aws-deployment-plan.md)
(Abschnitt "Topic 5") und
[`docs/superpowers/specs/2026-09-20-aws-deployment-design.md`](docs/superpowers/specs/2026-09-20-aws-deployment-design.md)
(Abschnitt 7, "BUILD ORDER DECIDED 2026-10-19"). Die Web-Adapter-Bestätigung blockiert Teil B **nicht** —
erst vor Beginn von Teil A dem Nutzer nochmal vorlegen.

Dieses Dokument fasst den Stand zusammen, damit eine neue Session ohne erneute Erklärung anschließen kann.

## Phase 4 — AWS-Deployment: läuft, Thema für Thema als begleitete Schulung (2026-09-20)

Vollständige Architektur-Doku: [`docs/superpowers/specs/2026-09-20-aws-deployment-design.md`](docs/superpowers/specs/2026-09-20-aws-deployment-design.md).
Fortschritt/verbleibende Themen: [`docs/superpowers/plans/2026-09-20-aws-deployment-plan.md`](docs/superpowers/plans/2026-09-20-aws-deployment-plan.md).

**Rahmen:** Sicherheit zuerst, ~20 €/Monat Kostendeckel, möglichst breite AWS-Funktionsabdeckung fürs
Lernen, Region `eu-central-1`. Umsetzung erfolgt live in der AWS-Konsole, jedes Thema wird vom Controller
erklärt, bevor der Nutzer es selbst umsetzt — kein klassischer SDD-Task-Plan.

**Erledigt:** Account-Setup (Root+MFA, IAM-Alltags-User ohne Access Key, per `AssumeRole` erreichbare
`Admin`-Rolle mit Frisch-MFA-Bedingung — bewusst **kein** IAM Identity Center, da das auf dem gewählten
Free-Plan-Account sofort einen Pay-as-you-go-Zwangs-Upgrade auslösen und das Startguthaben verfallen
lassen würde), AWS Budgets mit automatischer Kosten-Notbremse, eigene VPC (`value-screener-vpc`, rein
privat, kein Internet-/NAT-Gateway) mit zwei Subnetzen/Security-Groups, RDS-PostgreSQL-Instanz
(`value-screener-postgres`, nicht öffentlich, Zugangsdaten von RDS selbst in Secrets Manager verwaltet).
Ein reiner EC2/Auto-Scaling/Load-Balancer-Exkurs (Lernübung, nicht Teil der Zielarchitektur) wurde
vollständig gebaut und wieder abgebaut.

**Kurskorrektur (2026-09-22):** App Runner nimmt seit 30.04.2026 keine Neukunden mehr an (unser Account ist
neuer, kein Free-Plan-Problem) — als Ersatz **ECS Fargate, klassisch selbst gebaut** (nicht Express Mode,
das einen eigenen, unnötig teuren Load Balancer erzwingen würde). Reines EC2 wäre günstiger (~6 statt
~10–11 $/Monat) und wurde ernsthaft erwogen, aber bewusst zugunsten des höheren Lernwerts von ECS vertagt
— mit der Absicht, bei echtem Kostendruck später zu wechseln (VPC/RDS/ECR/CI-Pipeline sind davon
unberührt). Öffentlicher Zugang künftig über **API Gateway + VPC Link** statt Load Balancer (günstiger bei
geringem Traffic, kein neues öffentliches Subnetz nötig). Außerdem beim vollständigen Doku-Check entdeckt:
Thema 5 (Lambda) braucht **keinen** automatischen EventBridge-Scheduler — dieser wurde laut
Screening-Cost-Redesign-Spec bereits am 2026-08-10 bewusst auf später verschoben, v1 kommt mit manuellem
Trigger für den Company-Research-Agent aus. Thema 5 bekommt zusätzlich eine öffentliche, kostensichere
Showcase-Demo (ratenbegrenzter "Tiefenrecherche"-Button + täglicher EventBridge-Check-in, sichtbar auf der
Landingpage, komplett getrennt vom echten, teuren Agenten) — Details in der Plan-Datei.

**Thema 4 (Backend-Compute): abgeschlossen (2026-10-17).** Backend ist öffentlich erreichbar, die
komplette Pipeline von Git-Tag bis laufendem ECS-Deployment ist automatisiert und Ende-zu-Ende verifiziert
(Tag `v0.1.0`: Tests → Build → ECR-Push → neue Task-Definition-Revision → Deploy → Stabilitätsprüfung,
alles erfolgreich). Gebaut: Dockerfile, ECR, GitHub-OIDC, ECS Cluster/Task Definition/Service,
VPC-Endpoints (je 1 AZ pro Interface-Endpoint, Kostengrund, kein NAT Gateway nötig), ECS Service Discovery
(Cloud Map, Private-DNS-Namespace, SRV-Record), VPC Link v2, eine HTTP API und zuletzt die automatische
Deploy-Erweiterung des GitHub-Actions-Workflows. Dabei mehrere echte Probleme gefunden und gefixt
(GitHub-OIDC-Sub-Claim-Formatwechsel seit 15.07.2026, fehlende AWS-API-Erreichbarkeit aus den privaten
Subnetzen, ein versehentlicher HTTP- statt Private-DNS-Cloud-Map-Namespace, eine Route ohne verknüpfte
Integration) — Details in Plan-/Design-Doku. **Nächster Schritt: Thema 5** (Company Research Agent +
Showcase-Demo + SQS-DLQ).

**Noch offen:** Lambda/EventBridge (Company Research Agent), Frontend (S3/CloudFront/ACM/Route 53),
Secrets Manager/KMS (Grundlage schon über RDS vorhanden), Cognito (Ablösung des geteilten
Admin-Basic-Auth-Credentials), CloudTrail, SQS/SNS, X-Ray, CodePipeline (Sinnhaftigkeit gegenüber dem
bereits vorgezogenen GitHub-Actions-Weg noch zu bewerten), AWS CDK, sowie ein kurzer, bewusst befristeter
WAF/GuardDuty/Config-Überblick (dauerhafter Betrieb würde das Budget sprengen).

## Portfolio Research UI: Design genehmigt, Umsetzung noch nicht gestartet (2026-08-20)

Aufbauend auf der abgeschlossenen Recherche-Persistenz (siehe unten "Session Research Collection"
sowie den `research-company`-Skill, live-verifiziert 2026-08-16 mit AAPL und Marsh & McLennan/MRSH):
fünf zusammenhängende, als "bounded" eingestufte UI-Punkte wurden im Chat besprochen und genehmigt,
aber **noch nicht umgesetzt** (kein Code geschrieben, kein Commit). Laut Bounded-Pfad-Konvention gibt
es kein separates Spec-File dafür — die Chat-Genehmigung reicht; dieser Abschnitt ist die
Repo-sichtbare Zusammenfassung.

1. **Recherche-Anzeige auf Portfolio-Positionen** — aufklappbar pro Position, Findings inkl. Quelle/
   Datum, oder "Not yet researched." wenn kein Snapshot existiert.
2. **Recherche-Bibliothek-Seite** — alle recherchierten Titel, unabhängig vom eigenen Portfolio. Zeigt
   pro Titel den bestehenden Interessenkonflikt-Hinweis ("Betreiber hält diese Position", siehe
   Design-Spec Abschnitt 9) per Ticker-Abgleich gegen die eigene Portfolio-Liste — Übertragung des
   dort für Screening-Kandidaten vorgesehenen Mechanismus auf diese neue Seite, ergänzt 2026-08-20.
3. **Tiefenrecherche-Platzhalter-Button** — kein echter Trigger, zeigt bei Klick nur Erklärtext
   (erwähnt künftige LLM-API-/Trading-API-Anbindung als Ausblick).
4. **Englische App-Sprache** — UI-Texte auf Englisch, kein i18n-Framework; Impressum/Datenschutz/
   Disclaimer bleiben Deutsch (§ 5 DDG).
5. **Neue Startseite** — erklärt Idee + Architektur (inkl. geplantem, noch nicht live AWS-Deployment)
   als neue Default-Ansicht der App.

Backend-seitig nötig: `GET /api/research/snapshots/**` öffentlich freigeben, `isin` in
`PublicPortfolioPositionView`/`PortfolioService` ergänzen. **Bewusste Ausnahme (2026-08-20):** ISIN
war laut Task-2-Notiz unten explizit als "Backend-/Admin-only" designed; die Design-Spec (Abschnitt 9)
sieht öffentlich nur Ticker + Branche vor. Für den Portfolio↔Recherche-Abgleich wird ISIN jetzt
trotzdem öffentlich exponiert — bewusste, geprüfte Abweichung, keine Stückzahl/kein Einstiegspreis
sind betroffen, diese bleiben wie vorgesehen verborgen.

**Task-Reihenfolge (2026-08-20, festgelegt auf Nutzerwunsch, kein separates Plan-File):**
1. Backend: `GET /api/research/snapshots/**` öffentlich freigeben (`SecurityConfig`).
2. Backend: `isin` in `PublicPortfolioPositionView`/`PortfolioService` exponieren.
3. Frontend: `researchApi.ts` (neu) + `isin`-Feld in `portfolioApi.ts`.
4. Frontend: `PositionResearch.tsx` (neu) — Kontext-Header + Findings, englische Kriterien-Labels.
5. Frontend: `DeepResearchPlaceholder.tsx` (neu) — Button + Erklärtext inkl. LLM-/Trading-API-Ausblick.
6. Frontend: `PortfolioPage.tsx` verdrahten + `PortfolioPage`/`LoginForm`/`AddPositionForm` auf Englisch.
7. Frontend: `ResearchLibraryPage.tsx` (neu) — inkl. Interessenkonflikt-Hinweis gegen Portfolio.
8. Frontend: `LandingPage.tsx` (neu, wird Startansicht) + `App.tsx`-Navigation.

Jeder Task: TDD, eigene Prüfung/eigener Commit durch den Nutzer, kurze Konzept-Erklärung unmittelbar vor
Start des jeweiligen Tasks (SDD-Konvention).

**Nächster Schritt:** Umsetzung startet erst nach explizitem Go des Nutzers — Design selbst ist final.

## Company Research Agent: Worktree-Phase beendet

`feature/company-research-agent` wurde vollständig nach `main` gemerged und ist seit 2026-07-30
gelöscht (lokal und auf GitHub), das zugehörige Worktree unter
`/mnt/c/Users/PCUser/dev/value-screener-research` wurde entfernt — der Code liegt jetzt direkt hier
in `main` unter `company-research-agent/`. Design: `docs/superpowers/specs/2026-07-24-company-research-agent-design.md`.
Implementierungsplan: `docs/superpowers/plans/2026-07-24-company-research-agent.md`. Der frühere
SDD-Fortschritts-Ledger (`.superpowers/sdd/progress.md`, git-ignored, existierte nur im inzwischen
entfernten Worktree) wurde vor dessen Entfernung in die öffentlichen Learning-Write-ups unter
`docs/learning/` destilliert.

**Offen:** noch nie ein erfolgreicher End-to-End-Research-Call gegen die echte Anthropic-API — siehe
Decision-Log in der Design-Spec, bevor an diesem Sub-Projekt weitergearbeitet wird.

## Session Research Collection: Backend-Grundlage umgesetzt (2026-08-05)

Neues Modul `com.valuescreener.research` in `backend/` umgesetzt: `CompanySnapshot`-Aggregat
(Identität + `FinancialStats`-Value-Object für die 8 optionalen Kennzahlen + `moatNote`/
`opportunitiesAndRisksNote` als freie Notizfelder, Merge-Semantik — ein
späterer Recherche-Pass überschreibt nur Felder, die er tatsächlich liefert, verliert also nie zuvor
gefundene Daten), Repository, Service (Upsert nach ISIN), REST-Controller unter
`/api/research/snapshots` (POST/GET/GET-by-ISIN), abgesichert durch die bestehende
Single-User-Auth (kein `SecurityConfig`-Änderung nötig, `.anyRequest().authenticated()` deckt es
bereits ab, per eigenem Test verifiziert). Design:
[`docs/superpowers/specs/2026-08-03-session-research-collection-design.md`](docs/superpowers/specs/2026-08-03-session-research-collection-design.md).
Plan: [`docs/superpowers/plans/2026-08-03-session-research-collection.md`](docs/superpowers/plans/2026-08-03-session-research-collection.md).

**Bewusste Entscheidung (siehe Design-Doku):** Schritt 4 (Live-Call-Test des Company Research Agent)
wird zugunsten dieses Themas pausiert — dieser Baustein braucht keine bezahlte KI-Nutzung zum Testen
(reines JUnit/Testcontainers), im Gegensatz zum bisherigen Redesign-Pfad.

**Noch offen:** Deep-Research-Kontext-Injection (`ResearchPromptBuilder` in `company-research-agent/`
mit `CompanySnapshot`-Daten füttern), Dashboard/Frontend, Abgleich mit
`2026-07-30-screening-cost-redesign-design.md` — alles bewusst außerhalb dieses Plans (siehe
Design-Doku Abschnitt 7).

## Idee

Persönliches Tool für Value-Investing nach Buffett-Prinzipien:
1. **Portfolio-Monitoring** — erkennt, wenn sich bei gehaltenen Positionen fundamental etwas ändert (z. B. Marge fällt, Verschuldung steigt), erklärt die Änderung per KI in Klartext
2. **Screening** — schlägt täglich automatisch neue Aktien vor, die günstig bewertet sind (branchenrelativ) UND laut KI-Bewertung ein gutes, verständliches Geschäftsmodell mit erkennbarem Burggraben haben

Kein Trading-Tool — reine Analyse/Vorschläge, keine Kauf-/Verkaufsausführung.

**Öffentlich, aber vorerst nur Eigenbedarf:** Die App soll öffentlich erreichbar sein (Freelancer-Vorzeigeprojekt), wird aber vorerst nur vom Nutzer selbst genutzt. Daraus folgt eine Formulierungs- und Compliance-Richtlinie (siehe Design-Abschnitt 9): KI-Texte sind deskriptiv statt empfehlend formuliert, Portfolio zeigt öffentlich nur Ticker (keine Stückzahl/Einstiegspreis), Disclaimer + Impressum sind Pflichtbestandteile — Hintergrund: BaFin-Anlageberatung greift bei nicht-personalisierten, öffentlich verbreiteten Inhalten i.d.R. nicht, aber die Offenlegungspflichten aus Art. 20 EU-Marktmissbrauchsverordnung (Objektivität, Identität, Interessenkonflikte) gelten auch für Privatpersonen/Hobby-Tools.

Dient gleichzeitig als Portfolio-/Vorzeigeprojekt und AWS/KI-Lernvehikel, gleicher Tech-Stack wie das parallele Projekt **Alpine Guide** (`/mnt/c/Users/PCUser/dev/berg`): Java 21 / Spring Boot 3 / Spring AI / React / AWS App Runner.

## Vollständiges Design

Das vollständige, mit dem Nutzer abgestimmte Design steht in:
[`docs/superpowers/specs/2026-07-21-value-screener-design.md`](docs/superpowers/specs/2026-07-21-value-screener-design.md)

Dort: Scope (in/out), Buffett-Kriterien-Set, Architektur/Komponenten, täglicher Datenfluss, Datenmodell, Tech-Stack/Deployment, offene Risiken, kompletter Entscheidungsverlauf.

**Neuausrichtung Screening/AI Assessor (2026-07-30):** Abschnitt 3–5 sowie Risiko 1 und 3 aus
Abschnitt 8 des obigen Designs (Screener-API, Data Provider Client, KI-Bewertung pro Kandidat) wurden
grundlegend neu gedacht, nachdem sich beide Risiken in der Praxis bestätigt haben (Screener-Endpunkt
kostenpflichtig, KI-Recherche-Kosten pro Call unvorhersehbar bis ~$1, siehe Company-Research-Agent-
Kostenanalyse). Kein externer Fundamentaldaten-Anbieter mehr — stattdessen ein dreistufiger
KI-Recherche-Trichter mit eigener, wachsender Wissensdatenbank. Vollständiges neues Design:
[`docs/superpowers/specs/2026-07-30-screening-cost-redesign-design.md`](docs/superpowers/specs/2026-07-30-screening-cost-redesign-design.md).
Status: Design abgestimmt, Implementierungsplan noch nicht geschrieben.

**Code-Abgleich (2026-07-31):** bestehender Code gegen dieses Redesign geprüft, um eine
Weiterentwicklung in die falsche Richtung zu vermeiden. Ergebnis: Phase 1 (Portfolio/Auth) ist
komplett unberührt. Die Company-Research-Agent-Infrastruktur (Tasks 1–7) bleibt nutzbar, aber Prompt
und Ausgabemodell decken noch den alten, schmalen Scope ab, nicht den vollen Kriterienkatalog des
Redesigns — siehe Decision-Log der Redesign-Spec (letzter Eintrag) für die vereinbarte
Reihenfolge: erst Stage-1-Mechanismus entscheiden, dann Company-Research-Agent-Spec/-Code umschreiben,
dann erster echter Live-Call, erst danach der breite Implementierungsplan.

**Machbarkeitsprüfung (2026-07-31):** Plan als grundsätzlich umsetzbar bewertet (Details: Decision-Log
der Redesign-Spec, Eintrag "feasibility review session"). Wichtigste Erkenntnis: das Kostenziel ist
bisher nur geschätzt, nie an einem echten erfolgreichen Call bestätigt — der geplante Live-Call in
Schritt 4 der oben genannten Reihenfolge trägt jetzt einen expliziten Prüfwert (~$0.05–0.10/Call),
statt offen zu bleiben. Außerdem neu erkannt: Websuche-Kosten wachsen überproportional mit der
Suchrunden-Zahl (Inhalte werden bei jeder Gesprächsrunde erneut abgerechnet) — der Suchrunden-Deckel
ist damit der wichtigste der vier Kostenhebel. Für den Universe Provider wurde ein plausibler
kostenloser Datenweg gefunden (Börse-München-Pflichtdatenfeed). Neu benannt: der tägliche
Scheduler-Lauf braucht einen MCP-Client vom Backend zum separat deploybaren Company-Research-Agent.

**Stage-1-Mechanismus final entschieden (2026-07-31):** zwei getrennte MCP-Tools mit getrennten
Ausgabetypen (`research_company` für Stage 2, `quick_research_company` für Stage 1), gleiche interne
Agent-Mechanik. Damit ist Schritt 1 der oben genannten Reihenfolge erledigt.

**Company-Research-Agent-Spec umgeschrieben (2026-07-31, Schritt 2 erledigt):**
[`docs/superpowers/specs/2026-07-24-company-research-agent-design.md`](docs/superpowers/specs/2026-07-24-company-research-agent-design.md)
deckt jetzt den vollen Kriterienkatalog, beide MCP-Tools und die automatische Tages-Auslösung ab.
Dabei zwei echte Widersprüche zur alten Agent-Spec gefunden und aufgelöst: automatische Auslösung war
dort explizit ausgeschlossen, Kapitalallokation explizit "nicht aufgenommen" — beides jetzt umgedreht,
siehe Decision-Log beider Specs. Guardrail B (Fakten-Abgleich) wurde nach Rückfrage beim Nutzer zu
einer Stage-1-vs-Stage-2-Konsistenzprüfung umdefiniert (die alte Referenz auf den entfallenen Data
Provider Client war sonst eine tote Abhängigkeit geblieben). **Noch nicht angefasst: der Code**
(`ResearchPromptBuilder`/`CompanyResearchResult` implementieren noch den alten, schmalen Vertrag) —
das ist Schritt 3, der nächste Schritt.

**Company-Research-Agent-Code umgeschrieben (2026-08-02, Schritt 3 erledigt):** `ResearchPromptBuilder`,
`CompanyResearchResult`, `CompanyResearchAgent` und `CompanyResearchTool` implementieren jetzt den
vollen Section-5-Kriterienkatalog aus der umgeschriebenen Spec, verteilt auf die zwei MCP-Tools
(`research_company`, `quick_research_company`). `CURRENT_PROMPT_VERSION` ist jetzt `research-v2`.
Kernentscheidung dabei (Nutzer, 2026-08-01): Quellen-Verifikation läuft pro Kriterium statt
alles-oder-nichts — ein einzelnes Kriterium mit nicht auffindbarer Quelle wird `null`, statt das
gesamte Ergebnis auf `LOW`-Konfidenz herabzustufen. Alle 5 Kosten-/Qualitätsmaßnahmen aus der Spec sind
verdrahtet, inklusive der finalen `allowedDomains`-Liste (14 Domains, siehe Design-Spec Decision-Log)
jetzt auch in `application.yml` als überschreibbarer Default. Volle Regressionssuite grün (49/49),
inklusive Spring-Context-Boot-Test für beide MCP-Tools. Umsetzung per Subagent-Driven Development;
wegen modulweiter Maven-Kompilierung wurden Tasks 1–6 zu einem Review-/Commit-Checkpoint gebündelt
(Details im SDD-Ledger, nicht dauerhaft archiviert). **Weiterhin offen:** der echte End-to-End-Live-Call
gegen die Anthropic-API (Schritt 4) — siehe Abschnitt "Company Research Agent: Worktree-Phase beendet"
oben und Decision-Log der Design-Spec.

## Implementierungsplan (Phase 1)

Vollständiger Task-für-Task-Plan (13 Tasks: Backend-Grundgerüst, Portfolio-Domäne mit TDD,
Security, Frontend-Grundgerüst, öffentliche Portfolio-Ansicht, Login+Formular, Disclaimer/Impressum,
Docker Compose/README, GitHub-Actions-CI) steht in:
[`docs/superpowers/plans/2026-07-21-phase1-portfolio-foundation.md`](docs/superpowers/plans/2026-07-21-phase1-portfolio-foundation.md)

Ausführung erfolgt per Superpowers **Subagent-Driven Development**, mit zwei vom Nutzer explizit
gewünschten Abweichungen vom Standard-Ablauf:
1. **Vor jedem Task** erklärt der Controller ausführlich (Junior/Mid-Level-Java-Niveau), was der Task
   macht und welche Konzepte dahinterstecken — der Nutzer lernt dabei mit.
2. **Git ist komplett Sache des Nutzers.** Der Controller/die Subagenten führen keine verändernden
   Git-Befehle aus (kein `init`, `add`, `commit`, `branch`, `remote`, `push`) — nur Lesebefehle
   (`status`, `diff`, `log`) zur Erzeugung von Review-Diffs. Nach jedem erfolgreich geprüften Task
   nennt der Controller den exakten Commit-Befehl, den der Nutzer selbst ausführt. GitHub-Repo
   anlegen/verbinden/pushen ebenfalls ausschließlich Nutzer-Sache (siehe Task 13 im Plan).

Fortschritt wird in `.superpowers/sdd/progress.md` (im Projektordner, git-ignored) mitgeführt.

### Stand der Umsetzung

- **Repo ist live auf GitHub:** `https://github.com/BenjaminS01/value-screener`, Branch `main`,
  sauberer Working Tree, lokal und remote synchron.
- **Task 1 (Backend-Projekt-Grundgerüst): fertig, geprüft (Approved), committet und gepusht.**
  Dabei gelöstes Umgebungsproblem: Testcontainers 1.x ist mit der lokalen Docker-Engine-Version in
  diesem WSL-Setup inkompatibel. Fix: `backend/src/test/resources/docker-java.properties` mit
  `api.version=1.44` — siehe Projekt-Memory "WSL Docker/Testcontainers fix", falls das bei Alpine
  Guide wieder auftaucht.
- **Umgebungsfix (2026-07-23, während Task 5 entdeckt): Java-Versionskonflikt.** Die Maschine hatte
  Java 25 als sdkman-Default, `pom.xml` ist aber auf Java 21 konfiguriert. Folge: Mockito konnte bei
  `@MockBean` auf konkrete Klassen (z. B. `PortfolioService` in `PortfolioControllerTest`) nicht mehr
  per Bytecode-Instrumentierung mocken (`MockitoException: Mockito cannot mock this class`) — betraf
  jeden `@WebMvcTest`/`@MockBean`-Test, nicht nur diesen. Fix (Nutzerentscheidung: global, nicht nur
  projektlokal): vorhandenes System-JDK 21 (`/usr/lib/jvm/java-21-openjdk-amd64`) als sdkman-Kandidat
  `21.0.11-local` registriert und per `sdk default java 21.0.11-local` global als Standard gesetzt.
  Betrifft alle Projekte/Shells auf dieser Maschine, nicht nur value-screener — falls Alpine Guide
  oder llm-broker bewusst Java 25 brauchen, dort gegenprüfen.
- **Task 2 (PortfolioPosition-Domänen-Aggregat): fertig, geprüft (Approved), committet und gepusht**
  (Commit `ca13802`, "add PortfolioPosition aggregate with ticker, ISIN and company name
  invariants"). Während der Umsetzung zwei vom Nutzer entschiedene Scope-Erweiterungen gegenüber
  dem ursprünglichen Plan:
  - **`companyName`** ergänzt — Ticker allein ist für Menschen nicht lesbar; manuell einzugeben
    (kein Datenanbieter-Call in Phase 1), keine Privatsphäre-Implikation.
  - **`isin`** ergänzt und zur **eindeutigen Kennung** gemacht (Unique-Constraint von `ticker` auf
    `isin` verschoben) — Ticker sind exchange-spezifisch nicht global eindeutig, relevant weil der
    Nutzer weltweit Aktien hält (Kauf i. d. R. über Gettex). Ticker bleibt zusätzlich bestehen, da
    die Screening-Pipeline (Phase 2) den Datenanbieter ticker-basiert abfragt. ISIN-Format wird
    validiert (Regex, kein Prüfziffern-Check — bewusst kein Overengineering für MVP), bleibt
    Backend-/Admin-only, taucht nicht in der öffentlichen Ansicht auf.
  - Finaler Konstruktor: `PortfolioPosition(String ticker, String isin, String companyName,
    BigDecimal quantity, BigDecimal entryPrice, LocalDate purchaseDate)`.
  - Der Plan (`docs/superpowers/plans/2026-07-21-phase1-portfolio-foundation.md`) wurde für Tasks
    2–6, 9, 10 konsistent mit-aktualisiert (Migration, DTOs, Service, Controller-/Security-Tests,
    Frontend-Formular) — Task 3 kann direkt aus dem Plan umgesetzt werden, ohne weitere Anpassung.
- **Nachträgliche Modellkorrektur (2026-07-23, vor Task 3 entdeckt):** Nutzerfrage aufgedeckt, dass
  `PortfolioPosition` mit genau einem `quantity`/`entryPrice`/`purchaseDate` pro ISIN Teilkäufe und
  Teilverkäufe nicht abbilden kann. Zwei Optionen abgewogen:
  - **Option 1 (gewählt):** Position bleibt eine Zeile pro ISIN (aggregierter Nettobestand).
    `entryPrice` wird zum **mengengewichteten Durchschnittspreis**, `purchaseDate` bleibt das Datum
    des **Erstkaufs** (ändert sich bei Nachkäufen nicht). Neue Aggregat-Methoden `recordPurchase`
    (erhöht Menge, rechnet Durchschnittspreis neu) und `recordSale` (verringert Menge, Preis bleibt
    unverändert, Verkauf über Bestand hinaus wird abgelehnt; Menge 0 → Position gilt als
    `isClosed()` und wird vom Service gelöscht). Zieht auch Task-3-Korrektur nach sich:
    `findByTicker` → **`findByIsin`**, da ISIN (nicht Ticker) die eindeutige Kennung ist und für
    das Zusammenführen von Nachkäufen gebraucht wird. Task 4 wird von "addPosition" auf
    "buy/sell" umgestellt.
  - **Option 2 (vermerkt, nicht umgesetzt):** vollständiges Transaktions-/Lot-Modell (jeder Kauf/
    Verkauf als eigener Datensatz, Position als Read-Model aus Transaktionen berechnet, FIFO-
    Kostenbasis möglich). Genauer, aber mehr Infrastruktur — würde Richtung Event-Sourcing gehen,
    das die Design-Spec (Abschnitt 7.1) bewusst ausschließt. Für später vorgemerkt, falls z. B. eine
    exakte FIFO-Kostenbasis fürs Steuerjahr gebraucht wird.
  - Plan-Datei entsprechend angepasst: Task 2 um `recordPurchase`/`recordSale` erweitert, Task 3
    `findByIsin` statt `findByTicker`, Task 4 auf `buy`/`sell` (`BuyPositionRequest`/
    `SellPositionRequest`, `PositionNotFoundException`) umgestellt, Task 5 um `POST /api/portfolio/sell`
    ergänzt (`POST /api/portfolio` bleibt Pfad-/JSON-kompatibel, Task 6 braucht daher keine Änderung).
    Task 9/10 (Frontend, noch nicht umgesetzt) sind mit einem Hinweis im Plan markiert: Funktionsname
    `addPosition` bei Umsetzung in `buyPosition` umbenennen; ein Sell-Formular ist bewusst nicht Teil
    von Phase 1.
- **Aggregat-Erweiterung `recordPurchase`/`recordSale`/`isClosed`: fertig, geprüft (Approved),
  noch nicht committet** — Commit-Befehl siehe unten, vom Nutzer manuell auszuführen.
- **Nächster Schritt bei Wiederaufnahme:** Nach dem Commit der Aggregat-Erweiterung direkt mit
  Task 3 (PortfolioPositionRepository + Flyway-Migration, mit `findByIsin`) weitermachen — siehe
  Plan-Datei. Das MCP-Nebenthema (siehe unten) ist bewusst pausiert und nicht Teil dieses nächsten
  Schritts.

## Nebenthema: MCP (Model Context Protocol) — Lernthema, pausiert

Der Nutzer möchte sich neben der eigentlichen Implementierung auch praktisch mit MCP weiterbilden,
mit diesem Projekt als Lernvehikel (passt zum in der Idee genannten Zweck als AWS/KI-Lernvehikel).
Besprochener Fahrplan, noch nicht fortgesetzt:

1. **Einstieg (begonnen):** MCP zunächst rein als Dev-Tooling in der Claude-Code-Session ausprobieren
   — ein Postgres-MCP-Server gegen die lokale DB, um das Client/Server/Tool-Call-Konzept ohne
   App-Code-Änderung zu verstehen. Dafür wurde ein **Wegwerf-Docker-Container** `value-screener-postgres`
   gestartet (Postgres 16, DB/User/Passwort `value_screener`, Port 5432 — passend zu
   `backend/src/main/resources/application.yml`). **Wichtig:** Das ist nicht das offizielle
   Docker-Compose-Setup aus Task 9 des Implementierungsplans — beides bewusst getrennt halten. Der
   Container war zum Stand dieses Updates noch nicht mit dem MCP-Postgres-Server verbunden; die DB
   ist leer, da Flyway-Migrationen erst mit Task 3 entstehen.
2. **Später, für Phase 2 vorgemerkt (Screening Engine / AI Assessor):**
   - Eigener MCP-Server, der den Data-Provider-Client (Fundamentaldaten-Anbieter) kapselt, mit Tools
     wie `get_fundamentals(ticker)`, `screen_market(criteria)`, `get_company_profile(ticker)`. Das
     adressiert direkt zwei offene Risiken aus der Design-Spec (Abschnitt 8): Risiko 4 (AI Assessor
     braucht echten aktuellen Kontext statt nur Kennzahlen) und Risiko 5 (Data-Provider-Anbindung
     muss austauschbar bleiben — MCP liefert dafür eine saubere Protokollgrenze).

     **Überholt (2026-07-30):** entfällt so nicht mehr, da es laut Neuausrichtung
     (`2026-07-30-screening-cost-redesign-design.md`) keinen Data-Provider-Client/Fundamentaldaten-
     Anbieter mehr gibt. Ob eine MCP-Kapselung für die neuen Komponenten (Universe Provider, Sector
     Benchmark Cache) noch sinnvoll ist, ist nicht entschieden — eher unwahrscheinlich, da beides
     kleine, seltene Abrufe sind, kein Kandidat für eine Protokollgrenze wie ein austauschbarer
     Datenanbieter.
   - MCP-Client vom AI Assessor zu einem externen Server (z. B. Web-Suche) für zusätzlichen
     qualitativen Kontext (News, Firmenbeschreibung) bei der Burggraben-Bewertung.

Bewusste Entscheidung: MCP nicht in den Phase-1-Plan hineinziehen (reine Portfolio-CRUD/Auth-Basis),
sondern bei Wiederaufnahme von Phase 2 aktiv wieder ansprechen.

## Nebenthema: llm-broker als zentraler LLM-Service — Kandidat für Phase 2, nicht entschieden

Eigenes, separates Projekt unter `~/projects/llm-broker` (Spring Boot, gleicher Stack) geprüft:
ein eigenständiger Service, der Anwendungen von LLM-Details entkoppelt — Aufrufer schicken
`topic` + Rohdaten an `POST /api/v1/process`, der Broker übernimmt Prompt-Bau (Mustache-Template
pro Topic-YAML), providerunabhängigen LLM-Aufruf (Spring AI: OpenAI/Anthropic/Google/Ollama),
Input-/Output-Schema-Validierung, Retries bei ungültiger LLM-Antwort und liefert strukturiertes
JSON zurück. Dazu JWT-Auth (Keycloak) und Token-/Latenz-/Error-Metriken pro Topic. Laut
Git-Historie schon weit fortgeschritten (9 Epics fertig: Setup, CI/CD, Topic-Management,
LLM-Boundary, Processing-Pipeline, REST-API, Security, Observability).

**Warum relevant für Value Screener:** Beide AI-Anwendungsfälle im Design (Abschnitt 4: AI
Assessor) passen als Topics — Burggraben-/Geschäftsmodell-Bewertung eines Screening-Kandidaten und
Klartext-Erklärung einer erkannten Fundamental-Änderung. Der Broker würde zwei offene Punkte aus
der Design-Spec direkt mit-lösen, ohne sie in value-screener nochmal zu bauen:
- **Risiko 3** (Claude-Kosten im Blick behalten, Abschnitt 8) — Token-/Latenz-Metriken pro Topic
  gibt es im Broker bereits.
- Die **Formulierungsrichtlinie** (Abschnitt 9, deskriptiv statt empfehlend) lässt sich zentral im
  `promptTemplate` der jeweiligen Topic-YAML verankern statt verstreut im value-screener-Code.

**Warum noch nicht entschieden:** zusätzlicher Netzwerk-Hop und zusätzlicher Deploy (Broker braucht
eigenes JWT/OAuth2 — aktuell lokal über Keycloak gelöst, müsste für ein öffentlich erreichbares
Setup produktionstauglich laufen) — mehr Betriebsaufwand als eine direkte Spring-AI-Anthropic-
Anbindung im value-screener-Backend selbst. Der eigentlich starke Case ist die Wiederverwendung
über mehrere zukünftige Projekte hinweg (u. a. Alpine Guide, `/mnt/c/Users/PCUser/dev/berg`, nutzt
den Broker aktuell noch nicht), nicht der Nutzen für value-screener isoliert betrachtet.

Bewusste Entscheidung: wie beim MCP-Thema erst bei Wiederaufnahme von Phase 2 (AI Assessor) aktiv
wieder ansprechen und dann entscheiden, nicht in Phase 1 hineinziehen.

## Nebenthema: Quartalsbericht-Upload für Tiefenrecherche — gebrainstormt, zurückgestellt

Neue Idee (2026-08-02, Brainstorming-Session), Design fertig abgestimmt und geschrieben:
[`docs/superpowers/specs/2026-08-02-quarterly-report-upload-design.md`](docs/superpowers/specs/2026-08-02-quarterly-report-upload-design.md).
Kurzfassung: Operator kann zu einem Kandidaten Quartalsberichte (PDF) hochladen, PDF-Volltext wird
direkt als Prompt-Kontext an den Company Research Agent gegeben (keine Vector-DB in Version 1 — bewusst
zurückgestellter Ausbauschritt, siehe Spec).

**Bewusst zurückgestellt, nicht in aktueller Umsetzung enthalten:** baut auf dem Company Research
Agent auf, dessen echter Live-Call (Schritt 4 der Redesign-Reconciliation, siehe oben) noch nicht
erfolgreich bestätigt wurde. Erst nach erfolgreichem Schritt 4 weiterverfolgen. Keine Datei aus diesem
Nebenthema überschneidet sich mit der aktuell laufenden Live-Call-Testarbeit.

## Hinweis: öffentliches Repo

Dieses Repo wird öffentlich auf GitHub gehostet (Vorzeigeprojekt). Daher: keine private
E-Mail-Adresse, Postanschrift oder sonstige personenbezogene/geschäftsvertrauliche Angaben in
Doku, Code oder Commit-Historie — mit Ausnahme des Impressums (siehe Design-Spec Abschnitt 9),
das bewusst erst kurz vor Deployment mit echten Angaben befüllt wird. Zugangsdaten (Admin-Passwort,
API-Keys) laufen ausschließlich über Umgebungsvariablen, nie über Dateien im Repo.

## Offenes Risiko aus dem Design — jetzt geklärt (bestätigt, nicht entkräftet)

Risiko 1 aus der Design-Spec (ob der Screener-Endpunkt im Free-Tier verfügbar ist) hat sich bestätigt:
er ist kostenpflichtig. Das war der Auslöser für die Neuausrichtung in
[`2026-07-30-screening-cost-redesign-design.md`](docs/superpowers/specs/2026-07-30-screening-cost-redesign-design.md)
— dort entfällt der Fundamentaldaten-Anbieter komplett, das Risiko ist damit gegenstandslos statt
gelöst.

## Phase 1 abgeschlossen (2026-07-24)

Alle 13 Tasks umgesetzt, committed, per Task-Review geprüft. Finaler Whole-Branch-Review (gesamte
Historie, 19 Commits, Modell: Opus) fand keinen Critical-Fund. Ein Important-Fund (fehlender
globaler Exception-Handler — Domain-Exceptions wie `PositionNotFoundException` oder
`IllegalArgumentException` bei unbekannter ISIN/Overselling/fehlerhafter ISIN landeten als HTTP 500
statt 404/400) wurde noch vor Abschluss gefixt: `PortfolioExceptionHandler`
(`@RestControllerAdvice`, scoped auf `PortfolioController`) + 3 neue Tests, unabhängig vom Reviewer
erneut verifiziert (33/33 Backend-Tests grün).

**Backlog für Phase 2 (Minor-Funde aus dem finalen Review, keine Blocker für Phase 1):**
- ~~`@Transactional` auf `PortfolioService.buy`/`sell` ergänzen~~ **erledigt (2026-07-29, noch nicht
  committet)**: `@Transactional` auf beiden Methoden ergänzt. Bei der Umsetzung stellte sich heraus,
  dass `@Transactional` allein das eigentliche TOCTOU-Problem nicht schließt — unter der
  Standard-Isolationsstufe (`READ_COMMITTED`) können zwei gleichzeitige Transaktionen trotzdem
  denselben veralteten Stand lesen und sich beim Speichern gegenseitig überschreiben ("Lost
  Update"), z. B. bei zwei gleichzeitigen Nachkäufen auf dieselbe ISIN. Echter Schutz kam über ein
  neues `@Version`-Feld auf `PortfolioPosition` (optimistisches Locking, Flyway-Migration
  `V2__add_version_to_portfolio_position.sql`) — Hibernate wirft jetzt eine
  `ObjectOptimisticLockingFailureException`, wenn eine veraltete Kopie gespeichert wird, statt die
  Änderung still zu verlieren. Per TDD abgesichert in
  `PortfolioPositionRepositoryTest.rejectsSaveOfAStaleCopyAfterAConcurrentUpdate` (zwei unabhängige,
  über `TestEntityManager.detach(...)` entkoppelte Kopien derselben Zeile). Die im Backlog-Eintrag
  genannte Race beim *gleichzeitigen Neuanlegen* derselben ISIN (zwei parallele Erstkäufe) bleibt
  weiterhin durch den bestehenden `UNIQUE`-Constraint auf `isin` abgesichert (kein stiller
  Datenverlust, aber aktuell noch kein sauber gemapptes HTTP-Ergebnis für diesen Fall — vorgemerkt,
  nicht Teil dieses Fixes).
- ~~Regressionstest für den öffentlichen Endpunkt~~ **erledigt (2026-07-29, noch nicht committet)**:
  `PortfolioControllerTest.neverExposesQuantityEntryPriceOrIsinInPublicResponse` ergänzt. Da der
  Test mit dem bestehenden Code sofort grün gewesen wäre (die Felder existieren strukturell gar
  nicht auf `PublicPortfolioPositionView`), wurde die Verletzung kurz simuliert (Feld testweise
  ergänzt, Fehlschlag beobachtet, zurückgesetzt), um die Kontrollwirkung des Tests nachzuweisen,
  bevor er als Dauerzustand steht.
- Frontend-Fehlermeldungen in `AddPositionForm`/`portfolioApi.ts` sind statuscode-blind (z. B.
  falsches Passwort zeigt nur generische "401"-Meldung) — Politur, kein Blocker.
- Vor Phase 4 (AWS-Deployment): CORS-Policy fehlt noch (Dev funktioniert nur über den
  Vite-`/api`-Proxy), HTTP Basic Auth erfordert zwingend HTTPS in Produktion — beides für den
  Phase-4-Plan vormerken.
- Vor Phase 4: Auth-Modell für den `research-company`-Skill gegen die Live-API nochmal genauer
  anschauen (2026-08-12 besprochen, zurückgestellt bis Phase 4). Hintergrund: `SecurityConfig`
  schützt aktuell alles hinter `.anyRequest().authenticated()` mit einem einzigen geteilten
  Admin-Credential — Research-Snapshot-Schreibzugriff und z. B. Portfolio-Käufe/-Verkäufe teilen
  sich dasselbe Passwort. Für den lokalen Sandbox-Workflow (`docker/claude-sandbox/`) ist das
  Restrisiko klein (lokales, nicht wiederverwendetes Credential), gegen die künftige Live-API wird
  der Blast Radius bei einem Leak aber deutlich größer.
  Geplanter Live-Workflow (vom Nutzer bestätigt, 2026-08-12): Claude Code recherchiert lokal im
  Sandbox-Container (`docker/claude-sandbox/`, offenes Internet, aber ohne Live-Credential) und
  gibt die fertigen Findings aus; der Nutzer prüft das Ergebnis und lädt es **selbst manuell** hoch
  (z. B. eigener curl-Aufruf oder Admin-Formular) — kein automatisiertes Upload-Script. Damit taucht
  das Live-Credential an keiner Stelle in irgendeinem Claude-Code-Prozess auf (weder im Sandbox- noch
  im normalen), sondern ausschließlich in der eigenen Shell/dem Browser des Nutzers — schließt den
  Prompt-Injection-Exfiltrationsweg vollständig statt nur strukturell, und der manuelle Schritt
  dient nebenbei als menschlicher Review vor der Veröffentlichung (relevant für die
  BaFin/Art.-20-MAR-Überlegungen aus dem Design, siehe oben "Öffentlich, aber vorerst nur
  Eigenbedarf"). Ergänzend zu prüfen: eigenes, schmaleres Credential nur für
  `/api/research/snapshots` statt des geteilten Admin-Users, kurzlebige Tokens statt Dauerpasswort,
  Audit-Log auf dem Schreib-Endpoint.
