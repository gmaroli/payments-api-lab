import { APIRequestContext, APIResponse } from "@playwright/test";

export class HealthClient {
  constructor(private readonly request: APIRequestContext) {}

  async get(): Promise<APIResponse> {
    return this.request.get("/health");
  }
}
