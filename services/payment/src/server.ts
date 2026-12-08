import { buildApp } from './app.js';
import { port } from './config.js';
import { createSchema, pool } from './db.js';

const app = await buildApp();

// Without this, an idle connection dropping (database restart) would crash the service.
pool.on('error', (error) => app.log.error(error));

await createSchema();
await app.listen({ port, host: '0.0.0.0' });

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    await app.close();
    await pool.end();
  });
}
