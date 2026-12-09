import { randomUUID } from 'node:crypto';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify from 'fastify';
import { publicUrl } from './config.js';
import { pool } from './db.js';
import { registerErrorHandling } from './errors.js';
import { healthResponse } from './openapi.js';
import { registerPaymentRoutes } from './payments.js';

export async function buildApp() {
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

  // Only JSON is accepted. Without this, Fastify also reads text/plain and answers 400 instead of 415.
  app.removeContentTypeParser('text/plain');

  registerErrorHandling(app);

  // Must be registered before the routes, so that it can see them.
  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: { title: 'Payment service', version: '0.1.0' },
      servers: [{ url: publicUrl }],
    },
  });
  await app.register(swaggerUi, { routePrefix: '/docs' });

  registerPaymentRoutes(app);

  const schema = {
    summary: 'Is the service able to reach its database?',
    response: { 200: healthResponse('Healthy'), 503: healthResponse('Database not reachable') },
  };
  app.get('/health', { schema }, async (request, reply) => {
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
