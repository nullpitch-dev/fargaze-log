// The base currency (10 Dec): symbols, units and the setting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currencyDecimals, currencySymbol, formatInUnit, formatMoney, tableUnit, unitNote } from '@/lib/format/money';
import { DEFAULT_NAMES, ROLES, mergeNames } from '@/lib/names/names';

test('symbols and decimals', () => {
  assert.equal(currencySymbol('KRW'), '₩');
  assert.equal(currencySymbol('GBP'), '£');
  assert.equal(currencySymbol('XYZ'), 'XYZ');          // unknown: the code
  assert.equal(currencyDecimals('KRW'), 0);
  assert.equal(currencyDecimals('GBP'), 2);
});

test('amounts: whole won, pence when there are any', () => {
  assert.equal(formatMoney(85000, 'KRW'), '₩85,000');
  assert.equal(formatMoney(12.5, 'GBP'), '£12.5');
  assert.equal(formatMoney(12, 'GBP'), '£12');
  assert.equal(formatMoney(10.625, 'GBP'), '£10.63');
});

test("Spending's table unit: ₩1,000 for won, £1 for pounds", () => {
  assert.equal(tableUnit('KRW'), 1000);
  assert.equal(tableUnit('GBP'), 1);
  assert.equal(formatInUnit(85400, 'KRW'), '85');
  assert.equal(formatInUnit(1234.6, 'GBP'), '1,235');
  assert.equal(unitNote('KRW'), 'Unit: ₩1,000');
  assert.equal(unitNote('GBP'), 'Unit: £1');
});

test('the setting: KRW by default (Hyoje\'s site as before), saved value wins', () => {
  assert.equal(DEFAULT_NAMES.baseCurrency, 'KRW');
  assert.equal(mergeNames({}).baseCurrency, 'KRW');
  assert.equal(mergeNames({ baseCurrency: 'GBP' }).baseCurrency, 'GBP');
  assert.ok(ROLES.some(r => r.key === 'baseCurrency' && r.source === 'currency'));
});
