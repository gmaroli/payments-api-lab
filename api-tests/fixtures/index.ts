import { test as base, APIResponse } from "@playwright/test";
import { WiremockClient } from "../clients/wiremock.client";
import { createPool, PaymentsDb } from "../db/payments-db";

type TestFixtures = { fraud: WiremockClient };
type WorkerFixtures = { paymentsDb: PaymentsDb };

// Tests import { test, expect } from here to get the extra fixtures.
const HTTP_METHODS = ["get", "post", "put", "patch", "delete", "head", "fetch"];

type SendFn = (url: string, options?: object) => Promise<APIResponse>;

export const test = base.extend<TestFixtures, WorkerFixtures>({
  // The fake fraud service. Reset before and after every test, so one test's stub never leaks into the next.
  fraud: async ({ request }, use) => {
    const client = new WiremockClient(request);
    await client.reset();
    await use(client);
    await client.reset();
  },

  // Same `request` as Playwright's, but every call is recorded. If the test fails,
  // the calls (with the x-request-id) are attached to the report and printed,
  // so the failing request can be found in the service logs.
  request: async ({ request }, use, testInfo) => {
    const calls: string[] = [];

    const recording = new Proxy(request, {
      get(target, prop) {
        const value: unknown = Reflect.get(target, prop, target);
        if (typeof value !== "function") return value;

        if (typeof prop === "string" && HTTP_METHODS.includes(prop)) {
          const send = (value as SendFn).bind(target);
          return async (url: string, options?: object) => {
            const started = Date.now();
            const response = await send(url, options);
            const ms = Date.now() - started;
            const id = response.headers()["x-request-id"] ?? "none";
            calls.push(
              `${prop.toUpperCase()} ${response.url()} -> ${response.status()} ` +
                `(${ms} ms) x-request-id=${id}`,
            );
            return response;
          };
        }
        return (value as (...args: unknown[]) => unknown).bind(
          target,
        ) as unknown;
      },
    });

    await use(recording);

    if (testInfo.status !== testInfo.expectedStatus && calls.length > 0) {
      const text = calls.join("\n");
      await testInfo.attach("api-calls", {
        body: text,
        contentType: "text/plain",
      });
      console.log(`API calls in failed test "${testInfo.title}":\n${text}`);
    }
  },

  // One database connection pool per worker, closed when the worker finishes.
  paymentsDb: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      const pool = createPool();
      await use(new PaymentsDb(pool));
      await pool.end();
    },
    { scope: "worker" },
  ],
});

export { expect } from "@playwright/test";
