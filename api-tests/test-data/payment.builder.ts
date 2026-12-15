import { randomUUID } from "node:crypto";
import { env } from "../config/env";

export type PaymentInput = {
  amount: number;
  currency: string;
  reference?: string;
};

// A valid payment. Pass overrides for the values a test cares about.
export function buildPayment(
  overrides: Partial<PaymentInput> = {},
): PaymentInput {
  return {
    amount: 1000,
    currency: "USD",
    // pw-<run>-<uuid> is 48 characters, within the 50 limit. Cleanup finds data by the pw-<run>- prefix.
    reference: `pw-${env.runId}-${randomUUID()}`,
    ...overrides,
  };
}

// A payment that may be invalid, for negative tests.
// Setting a field to undefined removes it from the JSON that is sent.
export function buildInvalidPayment(
  overrides: Record<string, unknown>,
): Record<string, unknown> {
  return { ...buildPayment(), ...overrides };
}
