// Step 3a of the names (4 Dec): the Bowel widget's colours and order come from the user's
// values by position — with Hyoje's names they must be exactly the old fixed ones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_NAMES } from '@/lib/names/names';
import { bowelHowColours, bowelQualityColours } from '@/app/insights/_lib/names';

test('Bowel quality: the same order and colours as before', () => {
  const { order, colors } = bowelQualityColours(DEFAULT_NAMES.bowelQuality);
  assert.deepEqual(order, ['좋음', '보통', '무름', '묽음', '설사', '가늠', '푸석함', '딱딱함', '토끼똥']);
  assert.deepEqual(colors, {
    좋음: '#3b82f6', 보통: '#93c5fd', 무름: '#fca5a5', 묽음: '#f87171', 설사: '#dc2626',
    가늠: '#fde68a', 푸석함: '#fbbf24', 딱딱함: '#d97706', 토끼똥: '#92400e',
  });
});

test('Bowel how it went: the same colours as before', () => {
  assert.deepEqual(bowelHowColours(DEFAULT_NAMES.bowelHow), { 편하게: '#3b82f6', 급하게: '#f87171', 힘들게: '#fbbf24' });
});

test('another list: colours follow position; another length gets none', () => {
  const en = ['Pellets', 'Hard', 'Dry', 'Unsure', 'Good', 'Normal', 'Soft', 'Loose', 'Diarrhoea'];
  assert.equal(bowelQualityColours(en).colors.Good, '#3b82f6');
  assert.equal(bowelQualityColours(en).order[0], 'Good');
  assert.deepEqual(bowelQualityColours(['a', 'b']).colors, {});
});
