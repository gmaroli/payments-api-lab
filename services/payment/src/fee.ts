// Rounds half up to a whole minor unit. Uses whole numbers only, so there is no floating point error.
export function calculateFee(amount: number, basisPoints: number): number {
  return Math.floor((amount * basisPoints + 5000) / 10000);
}
