import { test, expect } from "../../fixtures";
import { GetPaymentClient } from "../../clients/get-payment.client";
import { expectToMatchSchema } from "../../helpers/schema";
import errorSchema from "../../schemas/error.schema.json";
import type { ApiError } from "../../types/api-error";
import { NEGATIVE, REGRESSION } from "../../helpers/tags";

test.describe(
  "GET /v1/payments/:id errors",
  { tag: [NEGATIVE, REGRESSION] },
  () => {
    // An empty "field" means the error has no details.
    const cases = [
      {
        name: "an unknown ID",
        id: "00000000-0000-0000-0000-000000000000",
        status: 404,
        code: "PAYMENT_NOT_FOUND",
        field: "",
      },
      {
        name: "an ID that is not a UUID",
        id: "abc",
        status: 400,
        code: "VALIDATION_ERROR",
        field: "id",
      },
      {
        name: "a numeric ID",
        id: "123",
        status: 400,
        code: "VALIDATION_ERROR",
        field: "id",
      },
      {
        name: "an ID containing SQL",
        id: "1' OR '1'='1",
        status: 400,
        code: "VALIDATION_ERROR",
        field: "id",
      },
    ];

    for (const { name, id, status, code, field } of cases) {
      test(`getting ${name} returns ${status}`, async ({ request }) => {
        const response = await new GetPaymentClient(request).get(id);

        expect(response.status()).toBe(status);

        const errorBody: unknown = await response.json();
        expectToMatchSchema(errorBody, errorSchema);
        const { error } = errorBody as ApiError;
        expect(error.code).toBe(code);
        expect(error.details.map((d) => d.field)).toEqual(field ? [field] : []);
        expect(error.traceId).toBe(response.headers()["x-request-id"]);
      });
    }
  },
);
