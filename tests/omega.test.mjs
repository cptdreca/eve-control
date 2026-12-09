import test from 'node:test';
import assert from 'node:assert/strict';
import {validOmegaDate, omegaStatus} from '../app/lib/omega.ts';
test('validates calendar dates, leap years and input types without throwing', () => {
  for (const date of ['2028-02-29', '2026-12-31']) assert.equal(validOmegaDate(date), true);
  for (const date of [null, 123, '', '2026-02-29', '2026-02-30', '2026-13-01', '2026-12-00', '2026-1-01', '2026-12-09T12:00:00Z']) assert.equal(validOmegaDate(date), false);
});
test('UTC midnight cutoff, partial days, warning thresholds and unknown status', () => {
  const expiry = '2026-12-31';
  const atDays = days => omegaStatus(expiry, Date.parse(expiry + 'T00:00:00Z') - days * 86400000);
  assert.equal(omegaStatus(null).tone, 'unknown');
  assert.equal(atDays(31).tone, 'active');
  assert.equal(atDays(30).tone, 'warning');
  assert.equal(atDays(8).tone, 'warning');
  assert.equal(atDays(7).tone, 'urgent');
  assert.equal(atDays(.01).label, 'Noch 1 Tag');
  assert.equal(atDays(0).tone, 'expired');
  assert.equal(atDays(-1).tone, 'expired');
});
