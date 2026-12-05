// The detail pane's Split row (5 Dec, §15.17) as words. Pure, so it is tested (tests/overlaps).
//   "30m of 1h · interrupted by 아침 준비 (08:10), 통화 (09:00)"
//   "1h 5m of 2h · interrupted by 아침 준비 (08:10) · shared by 공부 봐주기 (09:20)"
//   "30m · interrupted 개발"   "0m of 15m · in the background behind 윤희 Swim Gala 참관"
//   "45m of 1h · shared with 아침 준비 (inferred)"   "Not in Time Use"
import { formatDuration } from '@/lib/format/duration';

export interface SplitFacts {
  counted: boolean; seconds: number; split: number;
  overlap: { choice: string; stored: boolean; with: string[] } | null;
  interruptedBy?: { name: string; hour: string }[];
  sharedBy?: { name: string; hour: string }[];
}

export function splitText(x: SplitFacts | null | undefined): string | null {
  if (!x) return null;
  if (!x.counted) return 'Not in Time Use';
  const whole = Math.abs(x.seconds - x.split) < 60;
  const verb = x.overlap?.choice === 'interrupt' ? 'interrupted' : x.overlap?.choice === 'background' ? 'in the background behind' : 'shared with';
  const how = x.overlap ? ` · ${verb} ${x.overlap.with.join(' + ')}${x.overlap.stored ? '' : ' (inferred)'}` : '';
  const list = (word: string, xs: { name: string; hour: string }[] = []) =>
    xs.length ? ` · ${word} ${xs.slice(0, 3).map(b => `${b.name} (${b.hour})`).join(', ')}${xs.length > 3 ? ` +${xs.length - 3} more` : ''}` : '';
  return `${formatDuration(x.split)}${whole ? '' : ` of ${formatDuration(x.seconds)}`}${how}${list('interrupted by', x.interruptedBy)}${list('shared by', x.sharedBy)}`;
}
