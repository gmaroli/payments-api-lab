import { APIRequestContext, APIResponse } from "@playwright/test";

export class CreatePaymentClient {
  constructor(private readonly request: APIRequestContext) {}

  // Sends the body as JSON.
  async create(body: object): Promise<APIResponse> {
    return this.request.post("/v1/payments", { data: body });
  }

  // Sends any text with any content type, for testing what the API does with bad input.
  async createRaw(body: string, contentType: string): Promise<APIResponse> {
    return this.request.post("/v1/payments", {
      data: Buffer.from(body), // a Buffer is sent exactly as written; a string may be re-encoded as JSON
      headers: { "content-type": contentType },
    });
  }
}
