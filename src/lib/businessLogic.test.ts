import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendBookkeepingIdempotent,
  buildBookkeepingCsv,
  calculateFinancialSummary,
  calculateOrderTotals,
  computeInventoryAlerts,
  computeRecipeDeductions,
  hasReservationConflict,
  sanitizeCsvCell,
} from './businessLogic';
import {
  SEED_BOOKKEEPING,
  SEED_INGREDIENTS,
  SEED_MENU_ITEMS,
  SEED_RECIPES,
  SEED_RESERVATIONS,
} from './seedData';

test('calculateOrderTotals recomputes prices strictly from catalog', () => {
  const res = calculateOrderTotals(
    [
      { menuItemId: 'menu-ayam-penyet', quantity: 2 },
      { menuItemId: 'menu-es-teh', quantity: 3 },
    ],
    SEED_MENU_ITEMS,
    0.1,
    'ord-test',
  );
  assert.equal(res.subtotal, 2 * 25000 + 3 * 6000);
  assert.equal(res.taxAmount, 6800);
  assert.equal(res.totalAmount, 74800);
  assert.equal(res.items.length, 2);
});

test('calculateOrderTotals rejects unavailable or unknown items', () => {
  assert.throws(() => {
    calculateOrderTotals([{ menuItemId: 'non-existent', quantity: 1 }], SEED_MENU_ITEMS);
  });
});

test('hasReservationConflict blocks double-booking active slots only', () => {
  const active = SEED_RESERVATIONS[0];
  assert.equal(
    hasReservationConflict(SEED_RESERVATIONS, active.tableId, active.date, active.timeSlot),
    true,
  );
  assert.equal(
    hasReservationConflict(SEED_RESERVATIONS, active.tableId, active.date, active.timeSlot, active.id),
    false,
  );
  assert.equal(
    hasReservationConflict(SEED_RESERVATIONS, active.tableId, active.date, '20:00'),
    false,
  );
});

test('computeRecipeDeductions aggregates ingredients and flags negative projection', () => {
  const result = computeRecipeDeductions(
    [{ menuItemId: 'menu-ayam-penyet', quantity: 100 }],
    SEED_RECIPES,
    SEED_INGREDIENTS,
  );
  assert.ok(result.deductions.length > 0);
  assert.equal(result.hasNegativeStock, true);
});

test('computeInventoryAlerts finds low-stock and expiring ingredients', () => {
  const alerts = computeInventoryAlerts(SEED_INGREDIENTS, new Date('2026-12-30T10:00:00'), 7);
  assert.ok(alerts.lowStock.length >= 2);
  assert.ok(alerts.expiringSoon.length >= 1);
});

test('calculateFinancialSummary subtracts COGS, waste, and operating expenses', () => {
  const summary = calculateFinancialSummary(SEED_BOOKKEEPING);
  assert.ok(summary.revenue > 0);
  assert.equal(
    summary.grossProfit,
    summary.revenue - summary.cogsPurchases - summary.wasteLosses,
  );
  assert.equal(
    summary.netOperatingProfit,
    summary.grossProfit - summary.operatingExpenses,
  );
  assert.notEqual(summary.netOperatingProfit, summary.revenue);
});

test('appendBookkeepingIdempotent prevents duplicate entries', () => {
  const sample = SEED_BOOKKEEPING[0];
  const attempt = appendBookkeepingIdempotent(SEED_BOOKKEEPING, sample);
  assert.equal(attempt.added, false);
  assert.equal(attempt.entries.length, SEED_BOOKKEEPING.length);
});

test('sanitizeCsvCell neutralizes spreadsheet formula injection', () => {
  assert.equal(sanitizeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  const csv = buildBookkeepingCsv(SEED_BOOKKEEPING.slice(0, 1));
  assert.ok(csv.includes('Dedupe Key'));
});
