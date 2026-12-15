import { test, expect } from "../../fixtures";
import { CreatePaymentClient } from "../../clients/create-payment.client";
import { buildPayment } from "../../test-data/payment.builder";
import cases from "../../test-data/fee-cases.json";
import { FEES, REGRESSION } from "../../helpers/tags";

test.describe("Processing fees", { tag: [FEES, REGRESSION] }, () => {
  for (const { name, amount, currency, fee, net } of cases) {
    test(`fee for ${amount} ${currency}: ${name}`, async ({ request }) => {
      const response = await new CreatePaymentClient(request).create(
        buildPayment({ amount, currency }),
      );

      expect(response.status()).toBe(201);

      const body = (await response.json()) as {
        feeAmount: number;
        netAmount: number;
      };
      expect(body.feeAmount).toBe(fee);
      expect(body.netAmount).toBe(net);
      expect(body.feeAmount + body.netAmount).toBe(amount);
    });
  }
});
