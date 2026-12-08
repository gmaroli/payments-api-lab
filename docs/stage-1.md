# Stage 1: manual API testing and SQL checks

## Before you start

```bash
docker compose down -v                  # once: the table changed. Deletes local payments
docker compose up --build -d --wait
```

## The basics

A request has a **method**, a **URL**, **headers** and sometimes a **body**.
A response has a **status code**, **headers** and a **body**. Check all three.

| Method | Meaning |
|---|---|
| GET | Read. Changes nothing |
| POST | Create. Sending it twice can create two things |

| Status | Meaning |
|---|---|
| 200 / 201 | OK / created |
| 400 | The request is wrong |
| 404 | Not found |
| 415 | Content type not supported |
| 500 / 503 | The server failed / is unavailable |

## Postman and the API specification

The service publishes its own documentation:

- Browse it: http://localhost:3100/docs
- OpenAPI file: http://localhost:3100/docs/json

In Postman choose **Import**, paste the OpenAPI file URL and import it as a collection.
Check that the collection's `baseUrl` is `http://localhost:3100`.

The document is generated from the code, so it shows what the service is built to accept,
not what was agreed. Compare it with the [requirements](requirements.md) and report differences.

## curl

```bash
curl -i http://localhost:3100/health
```

| Option | Does |
|---|---|
| `-i` | Shows the status line and response headers |
| `-v` | Also shows what was sent |
| `-X POST` | Sets the method |
| `-H 'name: value'` | Adds a header |
| `-d '...'` | Sends a body |

## SQL

Open a database prompt (`\d payments` describes the table, `\q` quits):

```bash
docker compose exec payment-db psql -U lab -d payments
```

```sql
SELECT * FROM payments ORDER BY created_at DESC LIMIT 5;
SELECT count(*) FROM payments;
SELECT * FROM payments WHERE id = 'paste-an-id-here';
SELECT currency, count(*), sum(amount) FROM payments GROUP BY currency;
```

Tip: to prove a rejected request stored nothing, count the rows before and after.

## Your tasks

1. Read the [requirements](requirements.md) and note anything unclear.
2. Write test cases in [manual/test-cases.md](../manual/test-cases.md): positive, negative and boundary.
3. Run them and record the actual results.
4. Write your own SQL check that finds any row where the fee or net amount is wrong.
5. Find an amount whose fee falls exactly half-way, and check how it is rounded.
6. Spend 30 minutes exploring: [manual/exploratory-notes.md](../manual/exploratory-notes.md).
7. Report what you find: [manual/bug-report.md](../manual/bug-report.md).

## Done when

- [ ] Fee and net amounts are returned and stored
- [ ] My test cases cover every requirement
- [ ] I ran them and recorded the results
- [ ] SQL confirms the stored data, including a half-way rounding case
- [ ] I wrote an exploratory note and at least one bug report
- [ ] My work has been reviewed
