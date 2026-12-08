// Response shapes used in the OpenAPI document.
// Fastify also builds responses from these, so a field missing here is left out of the response.

const errorSchema = {
  type: 'object',
  required: ['error'],
  properties: {
    error: {
      type: 'object',
      required: ['code', 'message', 'details', 'traceId'],
      properties: {
        code: { type: 'string' },
        message: { type: 'string' },
        details: {
          type: 'array',
          items: {
            type: 'object',
            required: ['field', 'message'],
            properties: { field: { type: 'string' }, message: { type: 'string' } },
          },
        },
        traceId: { type: 'string', format: 'uuid' },
      },
    },
  },
};

export const errorResponse = (description: string) => ({ description, ...errorSchema });

export const paymentResponse = (description: string) => ({
  description,
  type: 'object',
  required: [
    'id', 'amount', 'feeAmount', 'netAmount', 'currency',
    'currencyDecimals', 'reference', 'status', 'createdAt',
  ],
  properties: {
    id: { type: 'string', format: 'uuid' },
    amount: { type: 'integer', description: 'Minor units' },
    feeAmount: { type: 'integer', description: 'Minor units' },
    netAmount: { type: 'integer', description: 'Minor units' },
    currency: { type: 'string' },
    currencyDecimals: { type: ['integer', 'null'] },
    reference: { type: ['string', 'null'] },
    status: { type: 'string' },
    createdAt: { type: 'string', format: 'date-time' },
  },
});

export const healthResponse = (description: string) => ({
  description,
  type: 'object',
  required: ['status', 'database'],
  properties: { status: { type: 'string' }, database: { type: 'string' } },
});
