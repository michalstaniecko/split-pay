/** `formatted` (an absolute amount) with the sign of `amount`, as the balance drawer writes it. */
export const signedAmount = (amount: number, formatted: string) =>
  amount > 0 ? `+${formatted}` : amount < 0 ? `−${formatted}` : formatted;
