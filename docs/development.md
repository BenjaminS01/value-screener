# Development

How to run, test, research and deploy Value Screener locally. Overview: [README](../README.md).

## Prerequisites

Java 21, Maven, Node 20, Docker (for DynamoDB Local and the research sandbox).

## Run locally

```bash
cp .env.example .env      # then fill in the hashes, see below
./dev-up.sh               # DynamoDB Local, backend (profile local) and frontend
```

Frontend: http://localhost:5173 (proxies `/api` to the backend on http://localhost:8080).

Or start the parts by hand:

```bash
docker compose up -d dynamodb-local        # port 8000, data in a Docker volume
cd backend && mvn spring-boot:run          # needs ADMIN_USERNAME and ADMIN_PASSWORD_HASH
cd frontend && npm install && npm run dev
```

The backend uses DynamoDB Local through `APP_DYNAMODB_ENDPOINT=http://localhost:8000` and
`APP_DYNAMODB_CREATE_TABLE=true` (set by `dev-up.sh`). `APP_DYNAMODB_TABLE_NAME` changes the table name.

## Tests

```bash
cd backend && mvn test
cd frontend && npm test
cd deep-analysis && mvn test
```

CI runs all three on every push and pull request.

## Accounts

### Admin password hash

```bash
cd backend
mvn -q spring-boot:run \
  -Dspring-boot.run.main-class=com.valuescreener.security.auth.AdminPasswordHashGenerator
```

The password is asked for hidden (twice) and never passed as an argument, so it does not end up in shell history
or `ps`. Do not redirect or pipe the output, otherwise there is no console and the input becomes visible.

Put the hash into `.env` **in single quotes**, because `dev-up.sh` sources the file and the shell would expand `$`:

```bash
ADMIN_PASSWORD_HASH='$2a$10$...'
```

### More accounts (role USER)

```bash
export APP_USERS_0_USERNAME=alice
export APP_USERS_0_PASSWORD_HASH='<hash from AdminPasswordHashGenerator>'
```

Checked at startup (the app does not start on an error): usernames are case-insensitive, unique (also against
`ADMIN_USERNAME`) and not empty, `*` is reserved, and every hash must be a valid bcrypt hash. Use long random
passwords.

## Research sandbox

The `research-company` skill (`.claude/skills/research-company/`) lets Claude Code search the open web and store
the result. Untrusted web content plus real tool execution is a classic entry point for indirect prompt injection,
so the skill **must** run in the Docker sandbox (it aborts outside of it):

```bash
export RESEARCH_INGEST_TOKEN="$(grep '^RESEARCH_INGEST_TOKEN=' ~/.config/value-screener/live.env | cut -d= -f2-)"
./docker/claude-sandbox/run.sh
```

What the sandbox gets and what not:

- **No admin password.** Only the ingest token, which allows exactly one call on the *local* backend.
- **The repository is mounted read-only**, so a manipulated session cannot change scripts the operator runs later.
- **The ingest endpoint exists only with profile `local`**, otherwise the path answers `404`. It is never active
  in AWS.
- **The skill shows the full JSON before sending** and waits for an explicit OK.
- **`.env` is readable from the sandbox**, which is why it holds only hashes, never plain tokens or passwords.

Even if the prompt-injection mitigations fail, the damage is limited to writing single snapshots to the local
database.

### Create a machine token

Used for both the ingest token and the sync token (one run each):

```bash
cd backend
mvn -q spring-boot:run -Dspring-boot.run.main-class=com.valuescreener.security.machinetoken.MachineTokenGenerator
```

It prints `token=<...>` and `sha256=<...>`. The hash goes to the backend (`APP_RESEARCH_INGEST_TOKEN_HASH` in
`.env` for ingest, SSM for sync). The token goes into `~/.config/value-screener/live.env` (readable only by you),
never into `.env` or the repository. Tip: redirect the generator output into a file created with `umask 077`
instead of showing it.

### Research a company

1. Start the app with `./dev-up.sh` (terminal 1).
2. Start the sandbox as shown above (terminal 2). The first start asks once for a Claude Code login, kept in a
   Docker volume.
3. In the sandbox prompt: `research AAPL`. The skill researches, shows the JSON and stores it after your OK.
4. Check the result in the app under *Research* and assign a group.

### Push reviewed research to live

```bash
scripts/push-research.sh US0378331005
```

Runs on the host, never in the sandbox. It exports the snapshot from the local backend and sends it with the
separate sync token to the live backend. `~/.config/value-screener/live.env` holds `LIVE_BACKEND_URL`,
`RESEARCH_SYNC_TOKEN` and `RESEARCH_INGEST_TOKEN` (Unix line endings, readable only by you). The script refuses to
run if the file is missing, readable by others, has Windows line endings, or if sync and ingest token are the same.
It never prints tokens, only the ISIN and HTTP status.

- `409` on export: the snapshot has no group yet.
- `422` on import: the group does not exist live, create it there first.
- A group set by hand (`MANUAL`) is transferred and never overwritten live by an AI suggestion.

**Local end-to-end test with a second backend as "live":** start a second backend on port 8081 with its own table
and without profile `local`, then point `LIVE_BACKEND_URL` at it:

```bash
cd backend
APP_DYNAMODB_ENDPOINT=http://localhost:8000 APP_DYNAMODB_CREATE_TABLE=true \
APP_DYNAMODB_TABLE_NAME=value-screener-live SERVER_PORT=8081 \
APP_RESEARCH_SYNC_ENABLED=true APP_RESEARCH_SYNC_TOKEN_HASH=<sha256> \
mvn spring-boot:run
```

Expected from `scripts/push-research.sh <ISIN>`: two times `HTTP 200`.

## Build and deploy

The backend Lambda zip is built next to the normal jar:

```bash
cd backend && mvn -B package -DskipTests   # → target/value-screener-backend-lambda.zip
```

Code only goes live through a version tag, never by hand:

```bash
git switch main && git pull
git tag -a vX.Y.Z -m "vX.Y.Z: <what changes>" && git push origin vX.Y.Z
```

`.github/workflows/deploy.yml` tests all three modules, uploads both Lambda zips, publishes new versions, switches
the `live` alias and syncs the frontend to S3 with a CloudFront invalidation. Configuration (environment variables,
permissions, API, CloudFront) is changed with Terraform in `infra/app` and takes effect with the next tag.
