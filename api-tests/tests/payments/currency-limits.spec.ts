import { test, expect } from "../../fixtures";
import { CreatePaymentClient } from "../../clients/create-payment.client";
import { buildPayment } from "../../test-data/payment.builder";
import limits from "../../test-data/currency-limits.json";
import type { ApiError } from "../../types/api-error";
import { FEES, REGRESSION } from "../../helpers/tags";

test.describe("Currency limits", { tag: [FEES, REGRESSION] }, () => {
  for (const { currency, max } of limits) {
    test(`${currency} accepts the maximum amount ${max}`, async ({
      request,
    }) => {
      const response = await new CreatePaymentClient(request).create(
        buildPayment({ amount: max, currency }),
      );

      expect(response.status()).toBe(201);
    });

    test(`${currency} rejects ${max + 1}, one above the maximum`, async ({
      request,
    }) => {
      const response = await new CreatePaymentClient(request).create(
        buildPayment({ amount: max + 1, currency }),
      );

      expect(response.status()).toBe(400);

      const { error } = (await response.json()) as ApiError;
      expect(error.code).toBe("VALIDATION_ERROR");
      expect(error.details.map((d) => d.field)).toContain("amount");
    });
  }
});
