import test from 'node:test';
import assert from 'node:assert/strict';
import { computeEstimates, effectiveServers } from '../src/queue_engine/estimator.js';

const farmer = (i, status = 'arrived') => ({ id: String(i), status, quantity: 20, unit: 'quintal', startedAt: null });
const queue = (n) => Array.from({ length: n + 1 }, (_, i) => farmer(i)); // n farmers ahead of the last

test('8 ahead, 10 min each, 2 machines = 40 minutes', () => {
  const est = computeEstimates({ entries: queue(8), baseMinutes: 10, servers: 2 });
  assert.equal(est.get('8'), 40);
});

test('one machine breaks: 80 minutes', () => {
  const est = computeEstimates({ entries: queue(8), baseMinutes: 10, servers: 1 });
  assert.equal(est.get('8'), 80);
});

test('first in queue waits 0', () => {
  assert.equal(computeEstimates({ entries: queue(3), baseMinutes: 10, servers: 2 }).get('0'), 0);
});

test('larger load takes longer than a standard one', () => {
  const entries = [{ ...farmer(0), quantity: 60 }, farmer(1)];
  assert.equal(computeEstimates({ entries, baseMinutes: 10, servers: 1 }).get('1'), 30);
});

test('a farmer being processed counts only their remaining time', () => {
  const now = new Date('2026-12-22T10:10:00Z');
  const entries = [{ ...farmer(0, 'processing'), startedAt: new Date('2026-12-22T10:04:00Z') }, farmer(1)];
  assert.equal(computeEstimates({ entries, baseMinutes: 10, servers: 1, now }).get('1'), 4);
});

test('completed, cancelled and missed farmers are ignored', () => {
  const entries = [farmer(0, 'completed'), farmer(1, 'cancelled'), farmer(2, 'missed'), farmer(3)];
  assert.equal(computeEstimates({ entries, baseMinutes: 10, servers: 1 }).get('3'), 0);
});

test('zero servers never divides by zero', () => {
  assert.throws(() => computeEstimates({ entries: queue(2), baseMinutes: 10, servers: 0 }));
  assert.equal(effectiveServers({ operationalMachines: 3, availableStaff: 0 }), 0);
});

test('staff limit machines', () => {
  assert.equal(effectiveServers({ operationalMachines: 3, availableStaff: 2 }), 2);
  assert.equal(effectiveServers({ operationalMachines: 3, availableStaff: null }), 3);
});