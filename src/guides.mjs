// Guide pages. `ctx` provides precomputed tables from the engine at build time.
export const GUIDES = [
  {
    slug: 'prop-firm-pass-rates',
    title: 'Prop Firm Pass Rates: What the Math Actually Says',
    h1: 'Prop firm pass rates: what the math actually says',
    description: 'How hard is it to pass a prop firm challenge? Monte Carlo pass probabilities for FTMO, Apex, Topstep, FundedNext and The5ers at typical trader statistics, and why headline pass rates are so low.',
    sub: 'Firms advertise challenge rules, rarely their pass rates. Here is what a straightforward Monte Carlo model gives for the major rule sets — and why real-world pass rates are lower still.',
    body: (ctx) => `
<p>Prop firms rarely publish their pass rates. Industry estimates usually land in the single digits to low teens — around 5–10% of challenge purchases end in a funded account. You can sanity-check that number by simulating the rules against a typical trader’s statistics.</p>
<h2>Passing probability by firm rules</h2>
<p>Assumptions in the table below: a trader who wins 45% of trades with a 2:1 reward-to-risk ratio, risks 1% of the account per trade and takes 2 trades per day. Each cell is the share of 10,000 simulated attempts that reach the profit target before breaking a loss rule.</p>
${ctx.firmTable}
<p class="note">Computed with PropPass from each firm’s published evaluation rules (see the individual firm pages for the inputs). Rules change — verify on the firm’s site.</p>
<h2>Why 45% / 2R is already a good trader</h2>
<p>A 45% win rate with a 2R payoff gives a positive expectancy of 0.45 × 2 − 0.55 = 0.35R per trade. Most retail traders are below that. Drop the win rate to 40% or the payoff to 1.5R and pass probabilities fall quickly, because the loss limits start to bite before the profit target is reached.</p>
${ctx.winRateTable}
<h2>Model results vs real pass rates</h2>
<p>Two things push real results below the model: retail traders are typically worse than the assumptions above (fewer than 50% winners, payoff below 2R, inconsistent sizing), and a challenge is one attempt — a 60% probability still means 4 failures in 10. Firms also count a challenge as failed when it is abandoned or expires. So a model pass probability in the 40–90% range is entirely consistent with reported firm-wide pass rates of 5–10%.</p>
<h2>What this means if you are buying a challenge</h2>
<ul>
<li><strong>Rule set matters as much as your trading.</strong> Compare the same statistics across firms — the difference between a 3% daily limit and a 5% daily limit is often tens of percentage points of pass probability.</li>
<li><strong>Position size is a dial you control.</strong> On several rule sets, risking 0.5% per trade passes more often than risking 2%, because the daily loss limit is hit far less often.</li>
<li><strong>Respect the daily limit.</strong> In most simulations it causes more failures than the maximum loss.</li>
</ul>
<p>Run your own numbers in the <a href="../index.html">simulator</a> or pick a firm: ${ctx.firmLinks}</p>`,
  },
  {
    slug: 'risk-per-trade',
    title: 'How Much to Risk per Trade in a Prop Firm Challenge',
    h1: 'How much should you risk per trade in a prop firm challenge?',
    description: 'Simulated pass probabilities versus risk per trade for popular prop firm rules. Why risking 0.5–1% often beats 2–3% when a daily loss limit is in play.',
    sub: 'Most prop-firm advice says “risk 1%”. The right number depends on the daily loss limit, the profit target and your win rate — and a simulator can show it in seconds.',
    body: (ctx) => `
<p>Every challenge has three numbers that interact: the profit target, the daily loss limit and the maximum loss. Your risk per trade decides how many losing trades you can absorb before one of the limits ends the attempt. Too small and you run out of time or patience; too large and a normal losing streak breaks a rule.</p>
<h2>The trade-off in one table</h2>
<p>FTMO Challenge (Normal): 10% profit target, 5% daily loss limit, 10% maximum loss, minimum 4 trading days. Trader statistics: 45% win rate, 2R payoff, 2 trades per day. Each row is a different risk per trade.</p>
${ctx.ftmoRiskTable}
<p class="note">At these assumptions the pass probability peaks at the smallest risk tested and collapses above 2.5%: two 3% losses in a day (six trades) breach the 5% daily loss limit before the 10% target can compound.</p>
<h2>Why the sweet spot is usually lower than you expect</h2>
<p>With a positive-expectancy strategy, the probability of reaching the target grows with the number of trades you get to take. Larger risk per trade shortens the path to the target but raises the chance that a cluster of losses hits the daily limit — and the daily limit resets, so it is hit over and over across thousands of attempts. In the simulation above, 0.5% per trade passes far more often than 2%, even though it takes several times as many days.</p>
<h2>How to find your number</h2>
<ol>
<li>Open the <a href="../index.html">simulator</a> and load your firm’s preset.</li>
<li>Enter your real win rate and reward:risk from at least 50–100 trades.</li>
<li>Read the “Pass probability vs risk per trade” chart: the peak is your best risk per trade for that rule set.</li>
<li>Sanity-check the median days to pass against the firm’s time limit, if it has one.</li>
</ol>
<p>Remember the model assumes your edge stays constant. If larger size makes you trade worse (it usually does), lean towards the lower end of the range.</p>`,
  },
  {
    slug: 'trailing-vs-static-drawdown',
    title: 'Trailing vs Static Drawdown in Prop Firm Challenges',
    h1: 'Trailing vs static drawdown: what it costs you',
    description: 'The difference between trailing and static maximum drawdown, with simulated pass probabilities showing how much trailing drawdown lowers your chance of passing.',
    sub: 'Two challenges can have identical targets and limits on paper and very different pass probabilities. Trailing drawdown is why.',
    body: (ctx) => `
<p>A <strong>static</strong> maximum loss is measured from your starting balance: with a 10% limit on a $100,000 account, the attempt fails at $90,000 no matter how high the account climbed first. A <strong>trailing</strong> maximum loss follows your highest balance: if you run the account to $106,000, a 5% trailing limit now sits at $100,700 — giving back profit can fail you even though you are still above where you started.</p>
<h2>Simulated difference</h2>
<p>Same account, same target, same trader (45% win rate, 2R, 1% risk, 2 trades per day). Only the drawdown type changes.</p>
${ctx.trailingTable}
<p class="note">Trailing drawdown also moves the failure line up as you win, so the last stretch to the target becomes the most dangerous. Some firms stop trailing once the line reaches your starting balance; check the firm’s rules.</p>
<h2>What to do about it</h2>
<ul>
<li>Prefer challenges with static drawdown when everything else is equal — the simulator usually shows a higher pass probability.</li>
<li>If the drawdown trails, consider banking profit less aggressively: giving back open profit is what raises the failure line.</li>
<li>Adjust the “Drawdown type” in the <a href="../index.html">simulator</a> to see the difference on your own numbers.</li>
</ul>
<p>Firm pages: ${ctx.firmLinks}</p>`,
  },
  {
    slug: 'how-to-pass-a-prop-firm-challenge',
    title: 'How to Pass a Prop Firm Challenge (According to the Math)',
    h1: 'How to pass a prop firm challenge, according to the math',
    description: 'A practical, simulation-backed guide to passing prop firm evaluations: sizing, daily loss limits, rule selection, number of trades and the mistakes that fail most attempts.',
    sub: 'The rules decide most of your odds before you place a trade. These are the levers that matter in thousands of simulated attempts.',
    body: (ctx) => `
<p>Prop firm challenges are pass/fail problems with strict loss limits. A strategy that makes money over a year can still fail most evaluations, because a challenge ends the moment a limit is breached. Simulating thousands of attempts shows which levers actually move your pass probability.</p>
<h2>1. Risk less than feels natural</h2>
<p>In most rule sets the daily loss limit is the number-one killer. Lower risk per trade means a normal losing streak stays inside the daily limit and the maximum loss. In our FTMO example, 0.5% per trade passed far more often than 2%. The exact sweet spot depends on the firm — the risk chart in the <a href="../index.html">simulator</a> finds it for your assumptions.</p>
${ctx.riskPeakTable}
<h2>2. Choose the rule set, not just the fee</h2>
<p>Compare the same trading statistics across firms. A 3% daily limit is a very different game from 5%; a trailing drawdown is harder than a static one; a 4-day minimum trading requirement forces patience even if you reach the target on day one.</p>
${ctx.firmTable}
<h2>3. Protect the daily limit first, target second</h2>
<p>Simulations typically show more attempts failing on the daily loss limit than on the maximum loss. A day that starts with two losses is a day to stop — the model assumes you take a fixed number of trades, so only risk what the limit allows.</p>
<h2>4. Fewer, better trades help if your edge is real</h2>
<p>Trade frequency cuts both ways. More trades per day means more chances to reach the target, but more chances to breach the daily limit too. If your win rate and payoff are solid, one good trade a day often passes as reliably as two or three marginal ones.</p>
<h2>5. Do not size for the payout, size for survival</h2>
<p>The target feels far away, so traders risk more to get there faster. The math says the opposite: with a positive-expectancy system, the target is reached eventually by compounding small wins, and the biggest risk is an early stop-out. Take the slow path.</p>
<p><strong>Bottom line:</strong> enter your real numbers, pick the firm whose rules fit them best, keep risk per trade small enough that the daily limit is rarely hit — and expect that even a 70% pass probability fails three times in ten.</p>`,
  },
];
