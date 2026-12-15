import { expect } from "@playwright/test";
import Ajv from "ajv";
import addFormats from "ajv-formats";

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);

// Fails the test, listing every problem, if the data does not match the schema.
export function expectToMatchSchema(data: unknown, schema: object): void {
  const validate = ajv.compile(schema);
  const valid = validate(data);
  expect(valid, `Schema errors: ${ajv.errorsText(validate.errors)}`).toBe(true);
}
