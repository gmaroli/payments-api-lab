import { test, expect } from "../../fixtures";
import { CreatePaymentClient } from "../../clients/create-payment.client";
import {
  buildInvalidPayment,
  buildPayment,
} from "../../test-data/payment.builder";
import { DB, REGRESSION } from "../../helpers/tags";

test.describe("Payments in the database", { tag: [DB, REGRESSION] }, () => {
  test("a created payment is stored with the values the API returned", async ({
    request,
    paymentsDb,
  }) => {
    const requestBody = buildPayment({ amount: 1048, currency: "USD" });

    const response = await new CreatePaymentClient(request).create(requestBody);
    expect(response.status()).toBe(201);
    const created = (await response.json()) as { id: string };

    // The reference is unique to this test, so other tests cannot affect the result.
    const rows = await paymentsDb.findByReference(requestBody.reference ?? "");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: created.id,
      amount: 1048,
      fee_amount: 30,
      net_amount: 1018,
      currency: "USD",
      status: "CREATED",
    });
  });

  test("a rejected payment is not stored", async ({ request, paymentsDb }) => {
    const requestBody = buildInvalidPayment({ amount: 0 });

    const response = await new CreatePaymentClient(request).create(requestBody);
    expect(response.status()).toBe(400);

    expect(
      await paymentsDb.findByReference(requestBody.reference as string),
    ).toHaveLength(0);
  });
});
