import { randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import { pool } from './db.js';
import { registerErrorHandling } from './errors.js';
import { registerPaymentRoutes } from './payments.js';

export function buildApp() {
  const app = Fastify({
    logger: true,
    genReqId: () => randomUUID(),
    ajv: {
      customOptions: {
        coerceTypes: false, // "1048" (text) is rejected, not converted
        removeAdditional: false, // unknown fields are rejected, not silently dropped
        allErrors: true, // report every problem at once
      },
    },
  });

  // The same ID appears in this header, in error bodies and in the logs.
  app.addHook('onRequest', async (request, reply) => {
    reply.header('x-request-id', request.id);
  });

  registerErrorHandling(app);
  registerPaymentRoutes(app);

  app.get('/health', async (request, reply) => {
    try {
      await pool.query('SELECT 1');
      return { status: 'ok', database: 'up' };
    } catch (error) {
      request.log.error(error);
      return reply.code(503).send({ status: 'error', database: 'down' });
    }
  });

  return app;
}
