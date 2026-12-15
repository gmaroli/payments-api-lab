# Payments API Testing Lab (plan confirmed 4 Dec 2026)

## Goal

I want to learn and demonstrate end-to-end API testing, manual and automated.
Small stages, simple explanations, a framework others can easily customise. I will share it on LinkedIn.
I am an experienced QA engineer and feel weaker in API testing.

## Decisions

- TypeScript, with Playwright Test for automation
- Runs on my Mac (Apple Silicon) and in GitHub Codespaces, from the same Docker Compose setup
- Work locally. Codespaces was proven in Stage 0; check it again only when the test framework is complete
- Postman tests run in CI (GitHub Actions) with the Postman CLI. No Newman for now
- Free tools only (I have a Claude Pro subscription)
- Public repo `payments-api-lab`, separate from my other projects

## Design

Services: API gateway, payment, fraud, notification. REST plus a message queue.
PostgreSQL per service. Token login and roles, API versioning, OpenAPI, idempotency keys,
structured logs with trace IDs, consistent errors, timeouts and retries.
Add services only when a stage needs them.

Data for SQL practice, both in the payments database: a `refunds` table in a short step after Stage 1,
and a `customers` table in Stage 5, together with login.

## Stages

0. Setup (Mac and Codespaces): first payment service with create and get payment.
   Done when the same request works in both places
1. Manual API testing and SQL checks
2. Postman, including running the collection in CI with the Postman CLI
3. Playwright framework, schema testing, mocking (WireMock). First LinkedIn post
4. Contract testing with Pact: skipped. The services live in one repo and have one owner, so there is little to protect.
   Revisit it if the services are ever split between teams
5. Security (OWASP API Security Top 10)
6. Events, webhooks, resilience (stop containers with Docker)
7. Performance (k6), on my own machine or codespace
8. Test strategy, CI, coverage map, publishing

Later, optional: Kubernetes (kind) with Chaos Mesh, GraphQL, gRPC, AI-assisted testing,
billing and invoices.

## Customisable

URLs, credentials and environments live in config files. One client file per endpoint.
Test folders: manual/, postman/, api-tests/. No secrets in the repo.

## How to work with me

- Do one stage at a time and stop at the end of each for my review
- Explain in plain English before building
- Build the services; give me exercises so I write and understand the tests myself
- Each stage has a "done when" checklist
- For each tool: why we use it, whether it is common in industry, what a company might use instead
- Ask before installing anything, creating a repo, pushing or publishing
- Be honest publicly: not production scale, what is not covered, built with AI help
- Public AI wording: the application under test and its docs were built with AI assistance; test design, test cases
  and automation are my own work. Keep it true: explain and review, but do not write my tests
