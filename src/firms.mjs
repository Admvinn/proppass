// Firm rule presets. Rules change often — every page links out and tells users to verify.
// amounts are derived from accountSize in the UI.
export const FIRMS = [
  {
    slug: 'ftmo',
    name: 'FTMO',
    product: 'FTMO Challenge — Normal (2-step)',
    tagline: '10% target, 5% daily loss, 10% max loss, 4 minimum trading days.',
    config: { accountSize: 100000, profitTargetPct: 10, maxDailyLossPct: 5, maxTotalLossPct: 10, minTradingDays: 4, maxTradingDays: 0, drawdown: 'static' },
    rulesNote: 'FTMO Normal: Phase 1 target 10%, Phase 2 target 5%. Max daily loss 5% of the balance at the start of the day; max total loss 10% of the initial balance. Minimum 4 trading days per phase. No time limit. The simulator uses the Phase 1 target; swap the target to 5% to model Phase 2.',
    url: 'https://ftmo.com/',
  },
  {
    slug: 'apex',
    name: 'Apex Trader Funding',
    product: 'Apex 50K Evaluation',
    tagline: '6% target, 5% trailing drawdown, no daily loss limit, 7 minimum trading days.',
    config: { accountSize: 50000, profitTargetPct: 6, maxDailyLossPct: 0, maxTotalLossPct: 5, minTradingDays: 7, maxTradingDays: 0, drawdown: 'trailing' },
    rulesNote: 'Apex 50K evaluation: profit target $3,000 (6%), trailing drawdown $2,500 (5%), no daily loss limit, minimum 7 trading days. Trailing drawdown stops trailing once the threshold reaches your starting balance. Rules differ by account size and can change — verify on Apex’s site.',
    url: 'https://apextraderfunding.com/',
  },
  {
    slug: 'topstep',
    name: 'Topstep',
    product: 'Topstep 50K Trading Combine',
    tagline: '$3,000 target, $2,000 max loss, $1,000 daily loss limit, 5 minimum trading days.',
    config: { accountSize: 50000, profitTargetPct: 6, maxDailyLossPct: 2, maxTotalLossPct: 4, minTradingDays: 5, maxTradingDays: 0, drawdown: 'trailing' },
    rulesNote: 'Topstep 50K Trading Combine: profit target $3,000, maximum loss limit $2,000 (trailing, based on end-of-day balance), daily loss limit $1,000, minimum 5 winning days of $200+. Rules vary by product — verify on Topstep’s site.',
    url: 'https://www.topstep.com/',
  },
  {
    slug: 'fundednext',
    name: 'FundedNext',
    product: 'FundedNext Stellar 2-Step 50K',
    tagline: '8% target in Phase 1, 5% daily loss, 10% max loss, 3 minimum trading days.',
    config: { accountSize: 50000, profitTargetPct: 8, maxDailyLossPct: 5, maxTotalLossPct: 10, minTradingDays: 3, maxTradingDays: 0, drawdown: 'static' },
    rulesNote: 'FundedNext Stellar 2-step 50K: Phase 1 profit target 8%, Phase 2 target 5%; maximum daily loss 5%, maximum overall loss 10%, minimum 3 trading days per phase, no time limit. Verify current rules on FundedNext’s site.',
    url: 'https://fundednext.com/',
  },
  {
    slug: 'the5ers',
    name: 'The5ers',
    product: 'The5ers High Stakes 100K',
    tagline: '6% target, 3% daily loss, 6% max loss, 3 minimum trading days.',
    config: { accountSize: 100000, profitTargetPct: 6, maxDailyLossPct: 3, maxTotalLossPct: 6, minTradingDays: 3, maxTradingDays: 0, drawdown: 'static' },
    rulesNote: 'The5ers High Stakes: profit target 6% per phase, max daily loss 3%, max total loss 6%, minimum 3 trading days per phase. The5ers changes program details often — check their site.',
    url: 'https://the5ers.com/',
  },
  {
    slug: 'ftmo-swing',
    name: 'FTMO (Swing)',
    product: 'FTMO Swing — 2-step',
    tagline: 'Same 10% / 5% / 10% limits, positions may be held over the weekend.',
    config: { accountSize: 100000, profitTargetPct: 10, maxDailyLossPct: 5, maxTotalLossPct: 10, minTradingDays: 4, maxTradingDays: 0, drawdown: 'static' },
    rulesNote: 'FTMO Swing has the same numerical limits as Normal (10% target in Phase 1, 5% daily loss, 10% max loss, 4 minimum trading days) but allows holding positions over the weekend. Verify on FTMO’s site.',
    url: 'https://ftmo.com/',
  },
  {
    slug: 'alpha-capital',
    name: 'Alpha Capital Group',
    product: 'Alpha Pro 8% (2-step)',
    tagline: '8% then 5% target, 4% daily loss, 8% static max loss, 3 minimum trading days per phase.',
    config: { accountSize: 50000, profitTargetPct: 8, maxDailyLossPct: 4, maxTotalLossPct: 8, minTradingDays: 3, maxTradingDays: 0, drawdown: 'static' },
    rulesNote: 'Alpha Pro 8% variant: Phase 1 profit target 8%, Phase 2 profit target 5%. Static maximum drawdown 8%, fixed from the starting balance (never trails). Daily loss limit 4%, balance-based. Minimum 3 trading days per phase, no maximum trading days. 80% performance split as standard. Verify on Alpha Capital Group’s site before buying.',
    url: 'https://alphacapitalgroup.uk/',
  },
];

export const DEFAULT_CONFIG = {
  accountSize: 100000,
  profitTargetPct: 10,
  maxDailyLossPct: 5,
  maxTotalLossPct: 10,
  minTradingDays: 4,
  maxTradingDays: 0,
  winRate: 45,
  rr: 2,
  riskPct: 1,
  tradesPerDay: 2,
  drawdown: 'static',
};

export const TRADER_DEFAULTS = { winRate: 45, rr: 2, riskPct: 1, tradesPerDay: 2 };
