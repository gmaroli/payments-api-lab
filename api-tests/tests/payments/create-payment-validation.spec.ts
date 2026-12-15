import { test, expect } from "../../fixtures";
import { CreatePaymentClient } from "../../clients/create-payment.client";
import { buildInvalidPayment } from "../../test-data/payment.builder";
import { expectToMatchSchema } from "../../helpers/schema";
import errorSchema from "../../schemas/error.schema.json";
import type { ApiError } from "../../types/api-error";
import { NEGATIVE, REGRESSION } from "../../helpers/tags";

test.describe(
  "POST /v1/payments validation",
  { tag: [NEGATIVE, REGRESSION] },
  () => {
    // Each row changes one thing in a valid payment and names the field the error should mention.
    // A value of undefined removes the field from the request.

    const cases = [
      { name: "zero amount", change: { amount: 0 }, field: "amount" },
      { name: "negative amount", change: { amount: -5 }, field: "amount" },
      {
        name: "amount with decimals",
        change: { amount: 10.48 },
        field: "amount",
      },
      { name: "amount as text", change: { amount: "1000" }, field: "amount" },
      {
        name: "missing amount",
        change: { amount: undefined },
        field: "amount",
      },
      {
        name: "missing currency",
        change: { currency: undefined },
        field: "currency",
      },
      { name: "blank currency", change: { currency: "" }, field: "currency" },
      {
        name: "lower-case currency",
        change: { currency: "usd" },
        field: "currency",
      },
      {
        name: "unknown currency",
        change: { currency: "XXX" },
        field: "currency",
      },
      {
        name: "empty reference",
        change: { reference: "" },
        field: "reference",
      },
      {
        name: "reference of 51 characters",
        change: { reference: "a".repeat(51) },
        field: "reference",
      },
      { name: "unknown field", change: { status: "PAID" }, field: "status" },
      {
        name: "reference with a null character",
        change: { reference: "a\u0000b" },
        field: "reference",
      },
      {
        name: "huge amount",
        change: { amount: Number.MAX_SAFE_INTEGER },
        field: "amount",
      },
      {
        name: "amount in scientific notation",
        change: { amount: 1e21 },
        field: "amount",
      },
    ];

    for (const { name, change, field } of cases) {
      test(`rejects ${name}`, async ({ request }) => {
        const response = await new CreatePaymentClient(request).create(
          buildInvalidPayment(change),
        );

        expect(response.status()).toBe(400);

        const errorBody: unknown = await response.json();
        expectToMatchSchema(errorBody, errorSchema);
        const { error } = errorBody as ApiError;
        expect(error.code).toBe("VALIDATION_ERROR");
        expect(error.details.map((d) => d.field)).toContain(field);
        expect(error.traceId).toBe(response.headers()["x-request-id"]);
      });
    }
  },
);
