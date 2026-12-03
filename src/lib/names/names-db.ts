// Loads a user's names (src/lib/names/names.ts) from name_settings. Server only.
// Kept a minute in this server instance: nearly every Insights call reads them, and they
// change only on the settings page (which calls forgetNames).

import NameSettings from '@/models/NameSettings';
import { mergeNames, type Names } from './names';

const KEEP_MS = 60_000;
const kept = new Map<string, { at: number; names: Names }>();

export async function loadNames(userId: string): Promise<Names> {
  const k = kept.get(userId);
  if (k && Date.now() - k.at < KEEP_MS) return k.names;
  const doc: any = await NameSettings.findOne({ userId }).select('values').lean();
  const names = mergeNames(doc?.values);
  kept.set(userId, { at: Date.now(), names });
  return names;
}

export function forgetNames(userId: string) {
  kept.delete(userId);
}
