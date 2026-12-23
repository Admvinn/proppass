import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, simulateOne, mulberry32, optimizeRisk } from '../src/engine.mjs';

const base = {
  accountSize: 100000, profitTargetPct: 10, maxDailyLossPct: 5, maxTotalLossPct: 10,
  minTradingDays: 4, maxTradingDays: 0, winRate: 0.5, rr: 1, riskPct: 1, tradesPerDay: 1, drawdown: 'static',
};

test('deterministic for a given seed', () => {
  const a = simulate(base, 500, 7);
  const b = simulate(base, 500, 7);
  assert.deepEqual(a.pass, b.pass);
  assert.equal(a.passRate, b.passRate);
});

test('rates add up to 1', () => {
  const r = simulate(base, 1000, 1);
  assert.ok(Math.abs(r.passRate + r.failDailyRate + r.failMaxRate + r.timeoutRate - 1) < 1e-9);
});

test('zero daily limit never fails daily', () => {
  const r = simulate({ ...base, maxDailyLossPct: 0 }, 500, 3);
  assert.equal(r.failDaily, 0);
});

test('certain wins pass (if min days met)', () => {
  const r = simulate({ ...base, winRate: 1, minTradingDays: 4, riskPct: 3 }, 50, 2);
  assert.equal(r.passRate, 1);
  assert.ok(r.medianDays >= 4);
});

test('certain losses fail immediately', () => {
  const r = simulate({ ...base, winRate: 0 }, 50, 2);
  assert.equal(r.passRate, 0);
  assert.ok(r.failMaxRate + r.failDailyRate === 1);
});

test('oversizing hurts: very high risk passes less often (daily limit dominates)', () => {
  const cfg = { ...base, winRate: 0.45, rr: 2, tradesPerDay: 2 };
  const low = simulate({ ...cfg, riskPct: 0.5 }, 2000, 11).passRate;
  const high = simulate({ ...cfg, riskPct: 3 }, 2000, 11).passRate;
  assert.ok(low > high + 0.2, `expected low risk (${low}) to beat high risk (${high})`);
});

test('trailing drawdown is never easier than static', () => {
  const s = simulate({ ...base, winRate: 0.55, rr: 1.5, riskPct: 1.5 }, 3000, 5);
  const t = simulate({ ...base, winRate: 0.55, rr: 1.5, riskPct: 1.5, drawdown: 'trailing' }, 3000, 5);
  assert.ok(t.passRate <= s.passRate + 0.02);
});

test('time limit produces timeouts', () => {
  const r = simulate({ ...base, maxTradingDays: 3, minTradingDays: 4 }, 200, 9);
  assert.equal(r.timeoutRate, 1);
});

test('optimizeRisk picks a risk with a high pass rate', () => {
  const sweep = optimizeRisk(base, 400, 1, 0.5);
  assert.ok(sweep.length >= 8);
  const best = sweep.reduce((a, b) => (b.passRate > a.passRate ? b : a));
  assert.ok(best.passRate > 0.5);
  assert.ok(best.riskPct > 0 && best.riskPct <= 5);
});

test('mulberry32 is uniform-ish', () => {
  const rnd = mulberry32(123);
  let s = 0; const N = 20000;
  for (let i = 0; i < N; i++) s += rnd();
  assert.ok(Math.abs(s / N - 0.5) < 0.01);
});
