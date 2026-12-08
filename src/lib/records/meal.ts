// The record form's meal total (8 Dec). Pure: the form page imports it, so no models here
// (form.ts reaches the models through the migration code).

/** The foods' amounts added up, for the form with the Whole meal tick off (Hyoje, 8 Dec):
 *  "Total 1.5 인분"; mixed units → "Total 1 인분 + 200 g". Empty with fewer than two foods,
 *  or when an amount is missing or not a number. */
export function mealTotalText(foods: { amount: unknown; unit: string }[]): string {
  if (foods.length < 2) return '';
  const sums = new Map<string, number>();
  for (const x of foods) {
    const text = String(x.amount ?? '').replace(/,/g, '').trim();
    const n = Number(text);
    if (text === '' || !Number.isFinite(n)) return '';
    const u = (x.unit ?? '').trim();
    sums.set(u, (sums.get(u) ?? 0) + n);
  }
  return 'Total ' + [...sums].map(([u, n]) => `${Math.round(n * 1000) / 1000}${u ? ` ${u}` : ''}`).join(' + ');
}
