import { test, expect } from "../../fixtures";
import { CreatePaymentClient } from "../../clients/create-payment.client";
import { buildPayment } from "../../test-data/payment.builder";
import { expectToMatchSchema } from "../../helpers/schema";
import paymentSchema from "../../schemas/payment.schema.json";
import { REGRESSION, SMOKE } from "../../helpers/tags";

test.describe("POST /v1/payments", { tag: [SMOKE, REGRESSION] }, () => {
  test("creating a payment returns 201 with the calculated fee", async ({
    request,
  }) => {
    const amount = 1048;
    const expected = { feeAmount: 30, netAmount: 1018 }; // 2.9% of 1048 = 30.392, rounded down
    const requestBody = buildPayment({ amount });

    const payment = new CreatePaymentClient(request);

    const response = await payment.create(requestBody);

    expect(response.status()).toBe(201);
    expect(response.headers()["location"]).toBeDefined();

    const body: unknown = await response.json();
    expectToMatchSchema(body, paymentSchema);
    expect(body).toMatchObject({
      ...requestBody,
      ...expected,
      status: "CREATED",
      id: expect.any(String),
      createdAt: expect.any(String),
    });
  });
});
