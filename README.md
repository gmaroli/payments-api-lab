# Payments API Testing Lab

A small payments system for learning API testing: manual, automated and contract testing.

**Status: Stage 0** (setup). One payment service and its database.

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

Bad amounts are rejected, never rounded. Currencies and maximum amounts are in
[config/currencies.json](config/currencies.json). After editing it, run `docker compose restart payment-service`.

Known limits:

- `10.00` and `1048.0` are accepted as `10` and `1048`. The JSON parser does not keep the decimal point.
- A number with very many decimal places can be rounded by the JSON parser before it is checked.
- The API cannot know whether a client meant major or minor units.

## What this is not

A learning project, not production software. There is no login, idempotency, OpenAPI document,
database migration tool or automated test suite yet. It is built with AI help.
