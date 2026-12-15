import type { FastifyInstance } from 'fastify';
import { currencies, feeBasisPoints } from './config.js';
import { pool } from './db.js';
import { ApiError } from './errors.js';
import { calculateFee } from './fee.js';
import { checkFraud } from './fraud.js';
import { errorResponse, paymentResponse } from './openapi.js';

type NewPayment = { amount: number; currency: string; reference?: string };

type PaymentRow = {
  id: string;
  amount: string; // pg returns bigint as text
  fee_amount: string;
  net_amount: string;
  currency: string;
  reference: string | null;
  status: string;
  created_at: Date;
};

const maximums = Object.entries(currencies)
  .map(([code, { maxAmount }]) => `${code} ${maxAmount}`)
  .join(', ');

const createSchema = {
  summary: 'Create a payment',
  response: {
    201: paymentResponse('Payment created'),
    400: errorResponse('The request is not valid'),
    413: errorResponse('Body too large'),
    415: errorResponse('Content type not supported'),
    422: errorResponse('Declined by the fraud check'),
    502: errorResponse('The fraud check failed'),
    504: errorResponse('The fraud check timed out'),
    500: errorResponse('Server error'),
  },
  body: {
    type: 'object',
    required: ['amount', 'currency'],
    additionalProperties: false,
    properties: {
      amount: { type: 'integer', minimum: 1, description: `Minor units. Maximum: ${maximums}` },
      currency: { type: 'string', enum: Object.keys(currencies) },
      // PostgreSQL cannot store the null character, so reject it here instead of failing on insert.
      reference: { type: 'string', minLength: 1, maxLength: 50, pattern: '^[^\\u0000]*$' },
    },
  },
};

const getSchema = {
  summary: 'Get a payment',
  response: {
    200: paymentResponse('The payment'),
    400: errorResponse('The ID is not a UUID'),
    404: errorResponse('No payment with that ID'),
    500: errorResponse('Server error'),
  },
  params: {
    type: 'object',
    properties: { id: { type: 'string', format: 'uuid' } },
  },
};

function toResponse(row: PaymentRow) {
  return {
    id: row.id,
    amount: Number(row.amount),
    feeAmount: Number(row.fee_amount),
    netAmount: Number(row.net_amount),
    currency: row.currency,
    // null if the currency was later removed from the config file
    currencyDecimals: currencies[row.currency]?.decimals ?? null,
    reference: row.reference,
    status: row.status,
    createdAt: row.created_at.toISOString(),
  };
}

export function registerPaymentRoutes(app: FastifyInstance): void {
  app.post<{ Body: NewPayment }>('/v1/payments', { schema: createSchema }, async (request, reply) => {
    const { amount, currency, reference } = request.body;

    // The limit depends on the currency, so it is checked here and not in the schema.
    const { maxAmount } = currencies[currency];
    if (amount > maxAmount) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'The request is not valid', [
        { field: 'amount', message: `must be <= ${maxAmount} for ${currency}` },
      ]);
    }

    // Only valid requests reach the fraud service. A declined payment is not stored.
    await checkFraud({ amount, currency, ...(reference === undefined ? {} : { reference }) }, request.id);

    const fee = calculateFee(amount, feeBasisPoints);
    const { rows } = await pool.query<PaymentRow>(
      `INSERT INTO payments (amount, fee_amount, net_amount, currency, reference)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [amount, fee, amount - fee, currency, reference ?? null],
    );
    return reply.code(201).header('location', `/v1/payments/${rows[0].id}`).send(toResponse(rows[0]));
  });

  app.get<{ Params: { id: string } }>('/v1/payments/:id', { schema: getSchema }, async (request) => {
    const { rows } = await pool.query<PaymentRow>('SELECT * FROM payments WHERE id = $1', [request.params.id]);
    if (rows.length === 0) throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'No payment with that ID');
    return toResponse(rows[0]);
  });
}
