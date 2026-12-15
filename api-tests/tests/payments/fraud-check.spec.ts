import { test, expect } from "../../fixtures";
import { CreatePaymentClient } from "../../clients/create-payment.client";
import type { FraudStub } from "../../clients/wiremock.client";
import { expectToMatchSchema } from "../../helpers/schema";
import { MOCKING, NEGATIVE, REGRESSION } from "../../helpers/tags";
import errorSchema from "../../schemas/error.schema.json";
import {
  buildInvalidPayment,
  buildPayment,
} from "../../test-data/payment.builder";
import type { ApiError } from "../../types/api-error";

test.describe(
  "POST /v1/payments fraud check",
  { tag: [MOCKING, REGRESSION] },
  () => {
    const failureCases: {
      name: string;
      stub: FraudStub;
      status: number;
      code: string;
    }[] = [
      {
        name: "the fraud service declines",
        stub: { jsonBody: { decision: "decline" } },
        status: 422,
        code: "PAYMENT_DECLINED",
      },
      {
        name: "the fraud service returns 500",
        stub: { status: 500 },
        status: 502,
        code: "FRAUD_CHECK_FAILED",
      },
      {
        name: "the fraud service answers with text that is not JSON",
        stub: { body: "not json" },
        status: 502,
        code: "FRAUD_CHECK_FAILED",
      },
      {
        name: "the fraud service gives an unknown decision",
        stub: { jsonBody: { decision: "maybe" } },
        status: 502,
        code: "FRAUD_CHECK_FAILED",
      },
      {
        name: "the fraud service answers without a decision",
        stub: { jsonBody: {} },
        status: 502,
        code: "FRAUD_CHECK_FAILED",
      },
    ];

    for (const { name, stub, status, code } of failureCases) {
      test(
        `${name}: ${status} ${code}, nothing stored`,
        { tag: [NEGATIVE] },
        async ({ request, fraud, paymentsDb }) => {
          await fraud.stubFraud(stub);
          const requestBody = buildPayment();

          const response = await new CreatePaymentClient(request).create(
            requestBody,
          );

          expect(response.status()).toBe(status);
          const errorBody: unknown = await response.json();
          expectToMatchSchema(errorBody, errorSchema);
          const { error } = errorBody as ApiError;
          expect(error.code).toBe(code);
          expect(error.traceId).toBe(response.headers()["x-request-id"]);

          // The fraud service really was asked, so the stub (not something else) caused this.
          expect(await fraud.fraudCalls()).toHaveLength(1);
          expect(
            await paymentsDb.findByReference(requestBody.reference ?? ""),
          ).toHaveLength(0);
        },
      );
    }

    test(
      "a fraud service that is too slow gives 504 FRAUD_CHECK_TIMEOUT, nothing stored",
      { tag: [NEGATIVE] },
      async ({ request, fraud, paymentsDb }) => {
        // The service waits 1000 ms (FRAUD_TIMEOUT_MS). The stub would answer after 3000 ms.
        await fraud.stubFraud({
          jsonBody: { decision: "approve" },
          delayMs: 3000,
        });
        const requestBody = buildPayment();

        const started = Date.now();
        const response = await new CreatePaymentClient(request).create(
          requestBody,
        );
        const elapsed = Date.now() - started;

        expect(response.status()).toBe(504);
        const errorBody: unknown = await response.json();
        expectToMatchSchema(errorBody, errorSchema);
        expect((errorBody as ApiError).error.code).toBe("FRAUD_CHECK_TIMEOUT");

        // Gave up at the timeout instead of waiting for the slow answer.
        expect(elapsed).toBeLessThan(2500);
        expect(
          await paymentsDb.findByReference(requestBody.reference ?? ""),
        ).toHaveLength(0);
      },
    );

    test("an approved payment is created, and the fraud service gets the payment details and the trace ID", async ({
      request,
      fraud,
    }) => {
      const requestBody = buildPayment({ amount: 1048, currency: "USD" });

      const response = await new CreatePaymentClient(request).create(
        requestBody,
      );

      expect(response.status()).toBe(201);
      const calls = await fraud.fraudCalls();
      expect(calls).toHaveLength(1);
      expect(calls[0].body).toEqual({
        amount: requestBody.amount,
        currency: requestBody.currency,
        reference: requestBody.reference,
      });
      expect(calls[0].requestId).toBe(response.headers()["x-request-id"]);
    });

    test(
      "an invalid payment is rejected without asking the fraud service",
      { tag: [NEGATIVE] },
      async ({ request, fraud }) => {
        const response = await new CreatePaymentClient(request).create(
          buildInvalidPayment({ amount: 0 }),
        );

        expect(response.status()).toBe(400);
        expect(await fraud.fraudCalls()).toHaveLength(0);
      },
    );
  },
);
