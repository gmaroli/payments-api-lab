import type { FastifyError, FastifyInstance, FastifyRequest } from 'fastify';

export type ErrorDetail = { field: string; message: string };

export class ApiError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
    readonly details: ErrorDetail[] = [],
  ) {
    super(message);
  }
}

// Every error response from this service has this shape.
function body(request: FastifyRequest, code: string, message: string, details: ErrorDetail[] = []) {
  return { error: { code, message, details, traceId: request.id } };
}

const clientErrorCodes: Record<number, string> = {
  400: 'BAD_REQUEST',
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
};

export function registerErrorHandling(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError | ApiError, request, reply) => {
    if (error instanceof ApiError) {
      return reply.code(error.statusCode).send(body(request, error.code, error.message, error.details));
    }

    if (error.validation) {
      const details = error.validation.map((issue) => ({
        field:
          String(issue.params.missingProperty ?? issue.params.additionalProperty ?? '') ||
          issue.instancePath.slice(1) ||
          'body',
        message: issue.message ?? 'is invalid',
      }));
      return reply.code(400).send(body(request, 'VALIDATION_ERROR', 'The request is not valid', details));
    }

    const status = error.statusCode ?? 500;
    if (status < 500) {
      return reply.code(status).send(body(request, clientErrorCodes[status] ?? 'BAD_REQUEST', error.message));
    }

    // Log the real cause, but never send internal details to the client.
    request.log.error(error);
    return reply.code(500).send(body(request, 'INTERNAL_ERROR', 'Something went wrong'));
  });

  app.setNotFoundHandler((request, reply) =>
    reply.code(404).send(body(request, 'NOT_FOUND', `No route for ${request.method} ${request.url}`)),
  );
}
