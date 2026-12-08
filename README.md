# Payments API Testing Lab

A small payments system for learning API testing: manual, automated and contract testing.

**Status: Stage 2** (Postman tests, run locally and in CI). One payment service and its database.

- [Requirements](docs/requirements.md): what the API should do
- [Stage 1 guide](docs/stage-1.md)
- API documentation: http://localhost:3100/docs when running (OpenAPI file at `/docs/json`)
- [Manual testing files](manual/)

## Run it

You need Docker with Compose, plus `curl` and `jq`. In GitHub Codespaces these are set up for you.

```bash
cp .env.example .env              # first time only (Codespaces does this itself)
docker compose up --build -d --wait
./scripts/same-request.sh
```

Stop with `docker compose down`. Add `-v` to also delete the database data.

If a port is already taken, change `PAYMENT_PORT` or `DB_PORT` in `.env`.
If you change `PAYMENT_PORT`, run the script as `BASE_URL=http://localhost:<port> ./scripts/same-request.sh`.

## Postman tests

With the services running and the [Postman CLI](https://learning.postman.com/docs/postman-cli/postman-cli-installation) installed:

```bash
postman collection run postman/payment-service.postman_collection.json
```

GitHub Actions runs the same command on every push to `main` and on pull requests.

## API

| Request | Success | Errors |
|---|---|---|
| `POST /v1/payments` | 201 | 400, 413, 415 |
| `GET /v1/payments/{id}` | 200 | 400 (not a UUID), 404 |
| `GET /health` | 200 | 503 (database down) |

Request body for create: `amount` (required), `currency` (required), `reference` (optional, 1 to 50 characters).
Unknown fields are rejected.

Every error looks like this:

```json
{ "error": { "code": "...", "message": "...", "details": [], "traceId": "..." } }
```

## Money

`amount` is a whole number of **minor units**. What it means depends on the currency:

| Currency | Decimals | `1048` means |
|---|---|---|
| USD, EUR, GBP, INR | 2 | 10.48 |
| JPY | 0 | 1048 |
| KWD | 3 | 1.048 |

Bad amounts are rejected, never rounded. The processing fee is rounded: see the
[requirements](docs/requirements.md). Currencies and maximum amounts are in
[config/currencies.json](config/currencies.json). After editing it, run `docker compose restart payment-service`.

Known limits:

- `10.00` and `1048.0` are accepted as `10` and `1048`. The JSON parser does not keep the decimal point.
- A number with very many decimal places can be rounded by the JSON parser before it is checked.
- The API cannot know whether a client meant major or minor units.

## Upgrading from Stage 0

The table has new columns and there is no migration tool yet. Run `docker compose down -v`
(this deletes your local payments), then start again.

## What this is not

A learning project, not production software. There is no login, idempotency,
database migration tool or automated test suite yet.

## How AI was used

The application under test and its documentation were built with AI assistance. The test design,
test cases and test automation are my own work.
