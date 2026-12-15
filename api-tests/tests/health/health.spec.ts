import { test, expect } from "../../fixtures";
import { HealthClient } from "../../clients/health.client";
import { REGRESSION, SMOKE } from "../../helpers/tags";

test.describe("GET /health", { tag: [SMOKE, REGRESSION] }, () => {
  test("Service is able to reach its database", async ({ request }) => {
    const health = new HealthClient(request);
    const response = await health.get();

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", database: "up" });
    expect(response.headers()["x-request-id"]).toBeDefined();
  });
});
