import { randomUUID } from "node:crypto";
import dotenv from "dotenv";
import environments from "./environment.json";

// Load .env before anything reads process.env, so every process sees the same values.
dotenv.config({ quiet: true });

// One ID per test run. Test data is tagged with it, so cleanup removes only this run's data.
// Worker processes inherit it from the process that started the run.
process.env.TEST_RUN_ID ??= randomUUID().slice(0, 8);

const name = process.env.TEST_ENV ?? "local";

if (!(name in environments)) {
  throw new Error(
    `Unknown TEST_ENV '${name}'. Choose from: ${Object.keys(environments).join(", ")}`,
  );
}

const chosen = environments[name as keyof typeof environments];

export const env = {
  name,
  runId: process.env.TEST_RUN_ID,
  baseUrl: process.env.BASE_URL || chosen.baseUrl,
  wiremockUrl: process.env.WIREMOCK_URL || chosen.wiremockUrl,
  db: {
    ...chosen.db,
    // The password is a secret, so it comes from the environment, never from a file in git.
    password: process.env.DB_PASSWORD,
  },
};
