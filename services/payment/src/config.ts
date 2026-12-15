import { readFileSync } from 'node:fs';

export type Currency = { decimals: number; maxAmount: number };

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const port = Number(required('PORT'));
// The address clients use, shown in the OpenAPI document.
export const publicUrl = required('PUBLIC_URL');

// The fee rate in basis points: 290 means 2.9%.
export const feeBasisPoints: number = JSON.parse(readFileSync(required('FEES_FILE'), 'utf8')).rateBasisPoints;
if (!Number.isInteger(feeBasisPoints) || feeBasisPoints < 0 || feeBasisPoints > 10000) {
  throw new Error('rateBasisPoints must be a whole number from 0 to 10000');
}

// Edit config/currencies.json and restart the service to change what is accepted.
export const currencies: Record<string, Currency> = JSON.parse(
  readFileSync(required('CURRENCIES_FILE'), 'utf8'),
);

// The fraud service is called before a payment is stored.
export const fraudUrl = required('FRAUD_URL');
export const fraudTimeoutMs = Number(process.env.FRAUD_TIMEOUT_MS ?? 2000);
