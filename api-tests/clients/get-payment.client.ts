import { APIRequestContext, APIResponse } from "@playwright/test";

export class GetPaymentClient {
  constructor(private readonly request: APIRequestContext) {}
  async get(id: string): Promise<APIResponse> {
    return this.request.get(`v1/payments/${id}`);
  }
}
