# Stage 3: Playwright API framework, schema testing and mocking

## Run it

```bash
docker compose up --build -d --wait     # payment service, database, fraud-mock
cd api-tests
cp .env.example .env                    # first time only
npm ci                                  # first time only
npx playwright test
```

| Command | Does |
|---|---|
| `npm run test:smoke` | Health, create, get: the quick checks to run after a deploy |
| `npm run test:regression` | Everything tagged `@regression` |
| `npm run test:no-db` | Everything except tests that need database access (`@db`) |
| `npx playwright test --grep @fees` | One tag: `@smoke`, `@regression`, `@negative`, `@fees`, `@db`, `@mocking` |
| `npx playwright show-report` | Opens the HTML report |
| `npm run lint` / `typecheck` / `format:check` | Code checks. CI runs them first |

Switch environment with `TEST_ENV` (names are in `config/environment.json`). Override single values with
`BASE_URL`, `WIREMOCK_URL` and `DB_PASSWORD` in `.env`. Set `KEEP_TEST_DATA=true` to skip the cleanup.

## What is in the framework

| Folder or file | Purpose |
|---|---|
| `config/` | Environments and settings. No secrets in git: the password comes from `.env` |
| `clients/` | One class per endpoint. A client sends the request and returns the raw response. It never asserts |
| `test-data/` | Builders and data tables. Every payment gets a unique reference tagged with the run ID |
| `schemas/`, `helpers/schema.ts` | JSON Schemas for success and error bodies, checked with Ajv |
| `types/` | TypeScript types for response bodies |
| `fixtures/` | Shared setup: database pool, the fake fraud service, and the request recorder |
| `db/` | Read-only SQL checks: "did the API store what it returned?" |
| `teardown/` | Deletes this run's test data when the run ends |
| `helpers/tags.ts` | Tag names in one place, so a typo is a compile error |
| `tests/` | Specs by feature: `health/`, `payments/` |

Ideas worth knowing:

- **Test data cleanup:** each run gets a run ID. Payments are created with a reference that contains it.
  Teardown deletes only rows with that reference.
- **Failure diagnosis:** the `request` fixture records every call. A failed test prints and attaches the calls with
  each `x-request-id`, so you can search the service logs for that exact request.
- **Schema testing:** a status code check says the call worked. A schema check says the body has the right shape,
  and that error bodies match the error contract.
- **Mocking:** the payment service asks a fraud service before it stores a payment. WireMock plays that service.
  Tests change its answer through the admin API: decline, error, unreadable answer, slow answer.

## Daily status in Grafana

The Playwright workflow also runs every day at 06:00 UTC. After the tests, `api-tests/reporting/push-metrics.mts`
reads `test-results/results.json` and sends run totals, pass rate per tag and one result per test to Grafana Cloud
(Influx line protocol over HTTP). It only sends from `main`, and skips the push if the secrets are not set.

| Item | Where |
|---|---|
| Secrets (GitHub repository secrets) | `GRAFANA_INFLUX_URL`, `GRAFANA_USER`, `GRAFANA_TOKEN` |
| See what would be sent | `npm run report:dry-run` (after a test run) |
| Dashboard to import | `api-tests/reporting/grafana-dashboard.json` |

Limits, honestly: the free Grafana Cloud plan keeps 14 days of data and 10,000 active series, so the dashboard
shows the last two weeks. Labels are kept few (`source`, `trigger`, `tag`, `file`, `test`) because every new label
value, such as a commit SHA, would create a new series. Scheduled runs only happen on the default branch, and GitHub
pauses them after 60 days without repository activity.

## Tools: why, how common, alternatives

| Tool | Why here | Common in industry? | Instead |
|---|---|---|---|
| Playwright Test (API) | One runner for API and UI tests; fixtures, tags, parallel runs and reports built in | Growing fast, mostly for UI; for API, it is chosen when a team already uses it | REST Assured (Java), pytest + requests, SuperTest/Jest, Karate |
| Ajv | Fast JSON Schema validation | Very common in JavaScript | Zod, Joi, OpenAPI response validators |
| WireMock | Fakes an HTTP dependency, including errors and delays | Very common, mainly in Java teams | MockServer, Mockoon |
| Grafana Cloud | Charts the daily results from one metrics store | Common for service metrics. For test results, teams often use Allure TestOps, ReportPortal or Datadog CI Visibility | Those tools, or InfluxDB + Grafana you run yourself |
| ESLint, Prettier | Catch mistakes and end style arguments | Standard | Biome |
| `pg` | Check the database directly | Common for data checks | Any SQL client |

## What is not covered

- Authentication and authorisation: Stage 5.
- Contract tests: not done. The services share one repo and one owner, so a mock plus the Stage 3 tests is enough here.
- Load tests: Stage 7. The suite is a functional suite and runs with one worker.
- A real fraud service. WireMock only proves the payment service handles the answers it is given.
- Retries: none locally, one in CI. A test that fails and then passes is reported as flaky and shown in the Grafana
  dashboard, so it can be fixed and not hidden.
- Fee rounding for very large JPY and KWD amounts is only tested at the limits.

## Done when

- [x] The suite runs against the local Docker setup with one command
- [x] Configuration, credentials and URLs are outside the test code
- [x] One client per endpoint, test data builders and data-driven tests
- [x] Success and error bodies are checked against JSON Schemas
- [x] Database checks and automatic cleanup of test data
- [x] Tags, with a smoke subset
- [x] Lint, type check and formatting
- [x] Failed tests show request IDs
- [x] WireMock stands in for the fraud service: decline, error, unreadable, timeout, and what was sent
- [x] The Playwright workflow is green in GitHub Actions and the report is downloadable
- [ ] Daily results appear in the Grafana dashboard
- [ ] Re-checked in Codespaces (planned for when the whole framework is complete)
