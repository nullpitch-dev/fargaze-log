// src/lib/format/money.ts — amounts in the base currency (10 Dec 2026).
//
// Costs are stored in the user's BASE currency (cost.amountKRW keeps its old name; for
// Hyoje it holds won, for the demo pounds) — the name setting `baseCurrency`, default KRW.
// One place for the symbol and the units, instead of '₩' written into each page. Pure.

/** The currency's short symbol: ₩, £, €, $ … (the code itself if the browser has none). */
export function currencySymbol(code: string): string {
  try {
    const part = new Intl.NumberFormat('en-GB', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' })
      .formatToParts(0).find(p => p.type === 'currency');
    return part?.value ?? code;
  } catch {
    return code;
  }
}

/** Decimal places the currency uses (KRW 0, GBP 2); 2 when unknown. */
export function currencyDecimals(code: string): number {
  try {
    return new Intl.NumberFormat('en-GB', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

/** "₩85,000", "£12.50", "£12": whole numbers in a currency without decimals, else up to two. */
export function formatMoney(amount: number, code: string): string {
  const d = currencyDecimals(code);
  const shown = amount.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: d });
  return currencySymbol(code) + shown;
}

/** Spending's table unit: thousands for a currency without decimals (₩1,000, ¥1,000), else one. */
export function tableUnit(code: string): number {
  return currencyDecimals(code) === 0 ? 1000 : 1;
}

/** An amount in the table unit, whole: 85,000 won → "85"; £12.40 → "12". */
export function formatInUnit(amount: number, code: string): string {
  return Math.round(amount / tableUnit(code)).toLocaleString('en-GB');
}

/** The table's unit note: "Unit: ₩1,000" or "Unit: £1". */
export function unitNote(code: string): string {
  return `Unit: ${currencySymbol(code)}${tableUnit(code).toLocaleString('en-GB')}`;
}
