import { Pool } from "pg";
import { env } from "../config/env";

export type PaymentRow = {
  id: string;
  amount: number;
  fee_amount: number;
  net_amount: number;
  currency: string;
  reference: string | null;
  status: string;
  created_at: Date;
};

// pg returns bigint columns as text, so they are converted to numbers here.
type RawPaymentRow = Omit<
  PaymentRow,
  "amount" | "fee_amount" | "net_amount"
> & {
  amount: string;
  fee_amount: string;
  net_amount: string;
};

export function createPool(): Pool {
  if (!env.db.password) {
    throw new Error("DB_PASSWORD is not set. Copy .env.example to .env.");
  }
  return new Pool({ ...env.db, max: 2 });
}

export class PaymentsDb {
  constructor(private readonly pool: Pool) {}

  async findByReference(reference: string): Promise<PaymentRow[]> {
    const { rows } = await this.pool.query<RawPaymentRow>(
      "SELECT * FROM payments WHERE reference = $1",
      [reference],
    );
    return rows.map((row) => ({
      ...row,
      amount: Number(row.amount),
      fee_amount: Number(row.fee_amount),
      net_amount: Number(row.net_amount),
    }));
  }
}
