// Monte Carlo engine for prop-firm style trading challenges.
// Pure functions, deterministic given a seed. No dependencies.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Normal-ish draw from sum of uniforms (fast, good enough for trade P&L noise).
function randn(rnd) {
  let s = 0;
  for (let i = 0; i < 12; i++) s += rnd();
  return s - 6;
}

/**
 * Simulate one challenge attempt.
 * All percentages are in percent units (5 means 5%).
 */
export function simulateOne(cfg, rnd) {
  const size = cfg.accountSize;
  const target = size * (1 + cfg.profitTargetPct / 100);
  const maxLossAmt = size * (cfg.maxTotalLossPct / 100);
  const dailyLossAmt = size * (cfg.maxDailyLossPct / 100);
  const riskAmt = size * (cfg.riskPct / 100);
  const winAmt = riskAmt * cfg.rr;

  let balance = size;
  let peak = size;
  let days = 0;
  const maxDays = cfg.maxTradingDays > 0 ? cfg.maxTradingDays : 3650;
  const equity = [size];

  // Optional variance in outcomes: win rate noise (fixed win/loss size, Bernoulli outcomes)
  while (days < maxDays) {
    days++;
    const dayStart = balance;
    const dailyFloor = cfg.maxDailyLossPct > 0 ? dayStart - dailyLossAmt : -Infinity;

    for (let t = 0; t < cfg.tradesPerDay; t++) {
      // P&L of the trade: fixed risk, win pays rr * risk.
      const isWin = rnd() < cfg.winRate;
      balance += isWin ? winAmt : -riskAmt;

      // Trailing drawdown uses end-of-day peaks by default (flag: trailingIntraday)
      if (cfg.trailingIntraday && balance > peak) peak = balance;
      const totalLossLine = cfg.drawdown === 'trailing' && cfg.trailingIntraday
        ? Math.max(size - maxLossAmt, peak - maxLossAmt)
        : 0; // computed below for other modes

      if (balance <= dailyFloor) return { outcome: 'fail_daily', days, equity: pushCapped(equity, balance) };
      if (cfg.drawdown === 'trailing') {
        const line = cfg.trailingIntraday
          ? Math.max(size - maxLossAmt, peak - maxLossAmt)
          : Math.max(size - maxLossAmt, peak - maxLossAmt);
        if (balance <= line) return { outcome: 'fail_max', days, equity: pushCapped(equity, balance) };
      } else {
        if (balance <= size - maxLossAmt) return { outcome: 'fail_max', days, equity: pushCapped(equity, balance) };
      }
      if (balance >= target && days >= cfg.minTradingDays) {
        return { outcome: 'pass', days, equity: pushCapped(equity, balance) };
      }
    }

    if (balance > peak) peak = balance; // end-of-day peak
    equity.push(balance);

    if (cfg.drawdown === 'trailing') {
      // Some firms stop trailing once the loss line reaches the initial balance.
      const line = cfg.lockTrailingAtBreakeven
        ? Math.min(size, Math.max(size - maxLossAmt, peak - maxLossAmt))
        : Math.max(size - maxLossAmt, peak - maxLossAmt);
      if (balance <= line) return { outcome: 'fail_max', days, equity };
    }
    if (balance >= target && days >= cfg.minTradingDays) return { outcome: 'pass', days, equity };
  }
  return { outcome: 'timeout', days, equity };
}

function pushCapped(eq, b) { eq.push(b); return eq; }

/**
 * Run n attempts and aggregate.
 * Returns counts, rates, days stats, and a sample of equity paths.
 */
export function simulate(cfg, n = 10000, seed = 42, samples = 24) {
  const rnd = mulberry32(seed);
  let pass = 0, failDaily = 0, failMax = 0, timeout = 0;
  const passDays = [];
  const paths = [];
  for (let i = 0; i < n; i++) {
    const r = simulateOne(cfg, rnd);
    if (r.outcome === 'pass') { pass++; passDays.push(r.days); }
    else if (r.outcome === 'fail_daily') failDaily++;
    else if (r.outcome === 'fail_max') failMax++;
    else timeout++;
    if (paths.length < samples && i < samples * 3) paths.push(r);
  }
  passDays.sort((a, b) => a - b);
  const avgDays = passDays.length ? passDays.reduce((a, b) => a + b, 0) / passDays.length : 0;
  const medianDays = passDays.length ? passDays[Math.floor(passDays.length / 2)] : 0;
  return {
    n,
    pass, failDaily, failMax, timeout,
    passRate: pass / n,
    failDailyRate: failDaily / n,
    failMaxRate: failMax / n,
    timeoutRate: timeout / n,
    avgDays: avgDays,
    medianDays,
    paths,
  };
}

/** Sweep risk per trade to find the value with the highest pass probability. */
export function optimizeRisk(baseCfg, n = 2000, seed = 42, step = 0.25) {
  const out = [];
  for (let r = step; r <= 5.0001; r += step) {
    const cfg = { ...baseCfg, riskPct: Math.round(r * 100) / 100 };
    const res = simulate(cfg, n, seed);
    out.push({ riskPct: cfg.riskPct, passRate: res.passRate, avgDays: res.avgDays, failDailyRate: res.failDailyRate, failMaxRate: res.failMaxRate });
  }
  return out;
}
