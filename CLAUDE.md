# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

`ops-dashboard`: a Spring Boot REST API plus a vanilla-JS page for a fictional company (Marlowe & Finch). The repo doubles as a Claude Code workshop kit (`workshop/`, `docs/tickets/`, `docs/examples/`); the labs and tickets are exercises, not app code.

## Commands

```bash
docker compose up -d db                       # PostgreSQL 16 (db/user/password "ops"), default profile
./mvnw spring-boot:run                        # app on http://localhost:8080
SPRING_PROFILES_ACTIVE=demo ./mvnw spring-boot:run   # in-memory H2, no Docker needed

./mvnw test                                   # Java tests (JUnit 5, H2, MockMvc)
./mvnw test -Dtest=DashboardRepositoryTest#methodName   # single Java test
npm install && npm test                       # frontend tests (Jest + jsdom)
npx jest src/test/javascript/api.test.js -t "name"      # single Jest file / test

python3 tools/make_seed.py                    # regenerates V2__seed.sql, the CSV and a git-ignored ANSWER-KEY.md
```

There is no linter configured. Java tests always run on the H2 profile, never on Postgres.

## Architecture

- **Backend** (`src/main/java/com/marlowefinch/ops/`): controllers -> repositories with plain SQL via Spring JDBC. No JPA, no ORM. Response types are Java records. All endpoints are read-only `GET /api/...`.
- **Database**: Flyway migrations in `db/migration` (`V1__schema.sql`, `V2__seed.sql`). The same migrations run on PostgreSQL (profile `postgres`, the default) and on H2 in PostgreSQL mode (profile `demo`, and the tests), so SQL must stay compatible with both. Connection overrides: `DATABASE_URL`, `DATABASE_USER`, `DATABASE_PASSWORD`.
- **`V2__seed.sql` is generated** by `tools/make_seed.py`. Change the generator, not the SQL, and keep the CSV in `docs/data/` in sync.
- **Pinned clock**: "today" is `2026-09-21` (`ops.today`, `ClockConfig` provides a fixed `Clock` bean). The seed covers the 90 days before that date. Always take dates from the injected `Clock`, never `LocalDate.now()`, or default ranges and "days until renewal" drift away from the seed and the tests.
- **Date ranges**: `DateRange.resolve(from, to, clock)` defaults to the last 30 days ending today. It deliberately has no validation (malformed date -> 500); that is the subject of `docs/tickets/TODO-232.md`, so don't "fix" it unprompted.
- **Frontend** (`src/main/resources/static/`): no build step, no framework. `app.js` wraps everything in `initApp(document, fetchImpl)` so the same code runs in the browser and under Jest/jsdom. Charts are inline SVG.
- **Frontend test harness** (`src/test/javascript/setup/loadApp.js`): keeps a `REGISTERED_IDS` list of element ids. `harness.test.js` fails if an id in `index.html` is not registered there (or vice versa), so adding or removing an element id means updating that list.
- `pom.xml` dependencies are frozen (see the comment at its top); don't add dependencies without asking.

## Workshop-specific notes

- The README says there is deliberately no `CLAUDE.md` and no `.claude/` folder, because participants create them in Lab 1. This file was added on request; remove it if this copy is meant to stay pristine for the workshop.
- `.mcp.json` registers a read-only `postgres` MCP server against the local compose database; it needs the `db` container running.
- Templates for hooks, skills, subagents, the routine and a CI workflow live in `docs/examples/` and are not active until copied.
