import { test, expect } from "../../fixtures";
import { CreatePaymentClient } from "../../clients/create-payment.client";
import { expectToMatchSchema } from "../../helpers/schema";
import errorSchema from "../../schemas/error.schema.json";
import type { ApiError } from "../../types/api-error";
import { NEGATIVE, REGRESSION } from "../../helpers/tags";

test.describe(
  "POST /v1/payments content type",
  { tag: [NEGATIVE, REGRESSION] },
  () => {
    const cases = [
      {
        name: "plain text",
        body: "x",
        contentType: "text/plain",
        status: 415,
        code: "UNSUPPORTED_MEDIA_TYPE",
      },
      {
        name: "XML",
        body: "<payment/>",
        contentType: "application/xml",
        status: 415,
        code: "UNSUPPORTED_MEDIA_TYPE",
      },
      {
        name: "form data",
        body: "amount=1000",
        contentType: "application/x-www-form-urlencoded",
        status: 415,
        code: "UNSUPPORTED_MEDIA_TYPE",
      },
      {
        name: "broken JSON",
        body: "{bad",
        contentType: "application/json",
        status: 400,
        code: "BAD_REQUEST",
      },
      {
        name: "a JSON array",
        body: "[]",
        contentType: "application/json",
        status: 400,
        code: "VALIDATION_ERROR",
      },
    ];

    for (const { name, body, contentType, status, code } of cases) {
      test(`rejects ${name} sent as ${contentType}`, async ({ request }) => {
        const response = await new CreatePaymentClient(request).createRaw(
          body,
          contentType,
        );

        expect(response.status()).toBe(status);

        const errorBody: unknown = await response.json();
        expectToMatchSchema(errorBody, errorSchema);
        const { error } = errorBody as ApiError;
        expect(error.code).toBe(code);
        expect(error.traceId).toBe(response.headers()["x-request-id"]);
      });
    }
  },
);
