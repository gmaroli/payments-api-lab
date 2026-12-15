import { fraudTimeoutMs, fraudUrl } from './config.js';
import { ApiError } from './errors.js';

export type FraudCheck = { amount: number; currency: string; reference?: string };

// Asks the fraud service whether to accept the payment.
// Returns normally only for "approve". Every other outcome becomes an ApiError.
export async function checkFraud(check: FraudCheck, traceId: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${fraudUrl}/fraud/check`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-request-id': traceId },
      body: JSON.stringify(check),
      signal: AbortSignal.timeout(fraudTimeoutMs),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new ApiError(504, 'FRAUD_CHECK_TIMEOUT', 'The fraud check did not answer in time');
    }
    throw new ApiError(502, 'FRAUD_CHECK_FAILED', 'The fraud check could not be reached');
  }

  if (!response.ok) {
    throw new ApiError(502, 'FRAUD_CHECK_FAILED', 'The fraud check failed');
  }

  let decision: unknown;
  try {
    decision = ((await response.json()) as { decision?: unknown }).decision;
  } catch {
    throw new ApiError(502, 'FRAUD_CHECK_FAILED', 'The fraud check gave an unreadable answer');
  }

  if (decision === 'approve') return;
  if (decision === 'decline') {
    throw new ApiError(422, 'PAYMENT_DECLINED', 'The payment was declined by the fraud check');
  }
  throw new ApiError(502, 'FRAUD_CHECK_FAILED', 'The fraud check gave an unexpected answer');
}
