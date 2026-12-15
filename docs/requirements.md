# Requirements: payment API

These describe what the API **should** do. Test against this page, not against the code.
If the service and this page disagree, or this page is unclear, write it up.

## Create a payment: `POST /v1/payments`

| ID  | Requirement                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------ |
| R1  | The body is a JSON object sent as `application/json`. Any other content type gets 415                  |
| R2  | `amount` is required: a whole number of minor units, at least 1                                        |
| R3  | The service never changes the amount the client sent. An amount that is not a whole number is rejected |
| R4  | `currency` is required: one of the codes in `config/currencies.json`, in upper case                    |
| R5  | `amount` must not exceed the maximum for its currency                                                  |
| R6  | `reference` is optional text of 1 to 50 characters                                                     |
| R7  | Unknown fields are rejected                                                                            |
| R8  | A valid request gets 201, a `Location` header and the new payment with status `CREATED`                |
| R9  | Invalid input gets a 4xx status, never 5xx, and stores nothing                                         |

## Processing fee

| ID  | Requirement                                                                            |
| --- | -------------------------------------------------------------------------------------- |
| R10 | `feeAmount` is `amount` times the rate in `config/fees.json` (290 basis points = 2.9%) |
| R11 | The fee is rounded to a whole minor unit, half up: 14.5 becomes 15, 14.49 becomes 14   |
| R12 | `netAmount` is `amount` minus `feeAmount`                                              |

## Get a payment: `GET /v1/payments/{id}`

| ID  | Requirement                                                      |
| --- | ---------------------------------------------------------------- |
| R13 | An existing ID gets 200 and the same values that create returned |
| R14 | An unknown ID gets 404. An ID that is not a UUID gets 400        |

## Fraud check

Before storing a payment, the service asks the fraud service (`POST /fraud/check`) with the amount, currency and reference.
The fraud service answers `{ "decision": "approve" }` or `{ "decision": "decline" }`. Locally, WireMock plays that service.

| ID  | Requirement                                                                                         |
| --- | --------------------------------------------------------------------------------------------------- |
| R20 | `approve`: the payment is created as in R8                                                          |
| R21 | `decline`: 422 with code `PAYMENT_DECLINED`, and nothing is stored                                  |
| R22 | The fraud service fails (5xx), is unreachable, or gives an unreadable or unknown answer: 502 `FRAUD_CHECK_FAILED`, nothing stored |
| R23 | The fraud service does not answer within the timeout (1 second locally): 504 `FRAUD_CHECK_TIMEOUT`, nothing stored |
| R24 | Invalid requests are rejected (R2 to R7) without calling the fraud service                          |
| R25 | The fraud call carries the same `x-request-id` as the incoming request                              |

## All requests

| ID  | Requirement                                                                      |
| --- | -------------------------------------------------------------------------------- |
| R15 | The database holds the same values the API returns                               |
| R16 | Errors have the shape `{ "error": { "code", "message", "details", "traceId" } }` |
| R17 | Every response has an `x-request-id` header. In errors it matches `traceId`      |
| R18 | Error responses do not reveal internal details such as SQL or stack traces       |
| R19 | `GET /health` gets 200 when the database is reachable, otherwise 503             |
