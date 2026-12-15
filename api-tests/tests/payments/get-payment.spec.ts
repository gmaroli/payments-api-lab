import { test, expect } from "../../fixtures";
import { CreatePaymentClient } from "../../clients/create-payment.client";
import { GetPaymentClient } from "../../clients/get-payment.client";
import { buildPayment } from "../../test-data/payment.builder";
import { expectToMatchSchema } from "../../helpers/schema";
import paymentSchema from "../../schemas/payment.schema.json";
import { REGRESSION, SMOKE } from "../../helpers/tags";

test.describe("GET /v1/payments/:id", { tag: [SMOKE, REGRESSION] }, () => {
  test("getting a payment returns what create returned", async ({
    request,
  }) => {
    // Arrange: create a payment for this test
    const createResponse = await new CreatePaymentClient(request).create(
      buildPayment(),
    );
    expect(createResponse.status()).toBe(201);
    const created = (await createResponse.json()) as { id: string };

    // Act
    const response = await new GetPaymentClient(request).get(created.id);

    // Assert
    expect(response.status()).toBe(200);
    const fetched: unknown = await response.json();
    expectToMatchSchema(fetched, paymentSchema);
    expect(fetched).toEqual(created);
  });
});
