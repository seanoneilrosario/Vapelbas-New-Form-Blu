/** Application-wide, non-secret configuration. */

export const DEFAULT_CURRENCY = "AUD";
export const DEFAULT_LOCALE = "en-AU";

export function formatCurrency(
  amount: number,
  currency: string = DEFAULT_CURRENCY,
  locale: string = DEFAULT_LOCALE,
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  }).format(Number.isFinite(amount) ? amount : 0);
}

/** Money is rounded to 2dp everywhere so client and server totals agree. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
