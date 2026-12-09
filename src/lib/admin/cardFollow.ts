// How Often and Since Then cards after an activity rename, move or merge (9 Dec, Hyoje: cards
// kept the old category after he moved 식사 준비 … to 가사, found nothing and showed "–").
// Pure: rename.ts reads and writes insight_settings around it.
//
//   - category rename / merge: every card under the old category takes the new one;
//   - activity rename / move: cards of that activity take its new name and category;
//   - activity merge: cards follow to the activity merged into (its records are there now);
//   - a card that ends up the same as one already kept is dropped (kept once, first wins).

/** The parts of a rename plan the cards need (rename.ts's Plan has these). */
export type CardPlan =
  | { mode: 'category'; from: string; to: string }
  | { mode: 'row'; from: { key: string; cat: string }; to: { key: string; cat: string } };

type Card = { kind: string; category?: string; name?: string; [k: string]: unknown };

// What a card is, without the _id the database gives each one.
const keyOf = (c: Card) => JSON.stringify(Object.keys(c).filter(k => k !== '_id').sort().map(k => [k, String(c[k] ?? '')]));

export function cardsAfter<T extends Card>(cards: T[], p: CardPlan): T[] {
  const out: T[] = [];
  const seen = new Set<string>();
  for (const c of cards) {
    let x: T = c;
    if (p.mode === 'category') {
      if (c.category === p.from) x = { ...c, category: p.to };
    } else if (c.name === p.from.key && (c.category === p.from.cat || c.category == null)) {
      // A title card saved before 28 Nov may hold no category: it follows by name alone.
      x = { ...c, name: p.to.key, ...(c.category == null ? {} : { category: p.to.cat }) };
    }
    const k = keyOf(x);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
  }
  return out;
}
