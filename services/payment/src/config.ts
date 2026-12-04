import { readFileSync } from 'node:fs';

export type Currency = { decimals: number; maxAmount: number };

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const port = Number(required('PORT'));

// Edit config/currencies.json and restart the service to change what is accepted.
export const currencies: Record<string, Currency> = JSON.parse(
  readFileSync(required('CURRENCIES_FILE'), 'utf8'),
);
