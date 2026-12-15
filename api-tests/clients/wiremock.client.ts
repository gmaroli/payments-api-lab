import { APIRequestContext, APIResponse } from "@playwright/test";
import { env } from "../config/env";

// What the fake fraud service should do. All fields are optional.
export type FraudStub = {
  status?: number; // HTTP status, default 200
  jsonBody?: object; // answer sent as JSON
  body?: string; // answer sent as plain text (for unreadable answers)
  delayMs?: number; // wait this long before answering
};

// Talks to the WireMock admin API. The URLs are absolute, so they ignore the payment service baseURL.
export class WiremockClient {
  constructor(private readonly request: APIRequestContext) {}

  // Priority 1 beats the default "approve" stub, which has priority 10.
  async stubFraud(stub: FraudStub): Promise<APIResponse> {
    return this.request.post(`${env.wiremockUrl}/__admin/mappings`, {
      data: {
        priority: 1,
        request: { method: "POST", url: "/fraud/check" },
        response: {
          status: stub.status ?? 200,
          jsonBody: stub.jsonBody,
          body: stub.body,
          fixedDelayMilliseconds: stub.delayMs,
        },
      },
    });
  }

  // Back to the default stubs, and an empty list of recorded calls.
  async reset(): Promise<void> {
    await this.request.post(`${env.wiremockUrl}/__admin/mappings/reset`);
    await this.request.delete(`${env.wiremockUrl}/__admin/requests`);
  }

  // Every call the payment service made to the fraud service since the last reset.
  async fraudCalls(): Promise<FraudCall[]> {
    const response = await this.request.post(
      `${env.wiremockUrl}/__admin/requests/find`,
      { data: { method: "POST", url: "/fraud/check" } },
    );
    const { requests } = (await response.json()) as {
      requests: { body: string; headers: Record<string, string> }[];
    };
    return requests.map((r) => ({
      body: JSON.parse(r.body) as object,
      requestId: r.headers["x-request-id"],
    }));
  }
}

export type FraudCall = { body: object; requestId: string | undefined };
