import test from 'node:test';
import assert from 'node:assert/strict';
import { getCurrentReportDate } from './reportDate.ts';

test('getCurrentReportDate formats the date as day/month/year', () => {
  assert.equal(getCurrentReportDate(new Date(2026, 11, 5)), '05/12/2026');
});
