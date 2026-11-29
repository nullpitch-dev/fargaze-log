// src/app/insights/_lib/time-use-colours.ts
// Time Use's colours (Hyoje, 29 Nov): ranked by the seconds AS IF 수면 and 일상 업무 were both
// on (the server's colourSeconds), so turning a switch off doesn't move them.

export type ColourSeconds = { categories: Record<string, number>; activities: Record<string, number> };

/** Keys ranked by their as-if-both-on seconds; any key missing there goes last. */
export function colourOrder(seconds: Record<string, number> | undefined, keys: string[]): string[] {
  const ranked = Object.entries(seconds ?? {}).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  return [...ranked, ...keys.filter(k => !ranked.includes(k))];
}
