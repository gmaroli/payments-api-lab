import { createPool } from "../db/payments-db";
import { env } from "../config/env";

// Runs once after all tests. Deletes the payments this run created.
// Set KEEP_TEST_DATA=true to keep them, for example to investigate a failure.
export default async function globalTeardown(): Promise<void> {
  if (process.env.KEEP_TEST_DATA === "true") {
    console.log(
      `Cleanup skipped (KEEP_TEST_DATA=true). Data prefix: pw-${env.runId}-`,
    );
    return;
  }
  if (!env.db.password) {
    console.log("Cleanup skipped: DB_PASSWORD is not set.");
    return;
  }

  const pool = createPool();
  try {
    const result = await pool.query(
      "DELETE FROM payments WHERE reference LIKE $1",
      [`pw-${env.runId}-%`],
    );
    console.log(
      `Cleanup: deleted ${result.rowCount ?? 0} payments created by run ${env.runId}`,
    );
  } finally {
    await pool.end();
  }
}
