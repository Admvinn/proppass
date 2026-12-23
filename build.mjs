import { mkdirSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { FIRMS, DEFAULT_CONFIG } from './src/firms.mjs';
import { AFFILIATES } from './src/affiliates.mjs';
import { GUIDES } from './src/guides.mjs';
import { simulate } from './src/engine.mjs';

const BASE = (process.env.BASE_URL || 'https://admvinn.github.io/proppass').replace(/\/$/, '');
const DIST = process.env.DIST || 'docs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function simBlock(preset, opts = {}) {
  const firmsJson = JSON.stringify(FIRMS.map((f) => ({ slug: f.slug, name: f.name, config: f.config })));
  const defaultsCfg = { ...DEFAULT_CONFIG, winRate: DEFAULT_CONFIG.winRate / 100, ...(preset ? preset.config : {}) };
  const presetJson = preset ? JSON.stringify({ slug: preset.slug, name: preset.name, config: preset.config }) : 'null';
  const swatch = preset ? preset.config : DEFAULT_CONFIG;
  return `
<div class="layout">
  <div class="card">
    <h2>Challenge rules</h2>
    <label for="preset">Firm preset</label>
    <select id="preset">
      <option value="">Custom / start from scratch</option>
      ${FIRMS.map((f) => `<option value="${f.slug}"${preset && f.slug === preset.slug ? ' selected' : ''}>${esc(f.name)} — ${esc(f.product)}</option>`).join('')}
    </select>
    <div class="grid2">
      <div><label for="accountSize">Account size ($)</label><input id="accountSize" type="number" min="100" step="1000" value="${swatch.accountSize}"></div>
      <div><label for="profitTargetPct">Profit target (%)</label><input id="profitTargetPct" type="number" min="0.1" step="0.5" value="${swatch.profitTargetPct}"></div>
      <div><label for="maxDailyLossPct">Max daily loss (%)</label><input id="maxDailyLossPct" type="number" min="0" step="0.5" value="${swatch.maxDailyLossPct}"></div>
      <div><label for="maxTotalLossPct">Max total loss (%)</label><input id="maxTotalLossPct" type="number" min="0.1" step="0.5" value="${swatch.maxTotalLossPct}"></div>
      <div><label for="minTradingDays">Min trading days</label><input id="minTradingDays" type="number" min="0" step="1" value="${swatch.minTradingDays}"></div>
      <div><label for="maxTradingDays">Time limit (days, 0 = none)</label><input id="maxTradingDays" type="number" min="0" step="1" value="${swatch.maxTradingDays}"></div>
      <div><label for="drawdown">Drawdown type</label><select id="drawdown"><option value="static"${swatch.drawdown === 'static' ? ' selected' : ''}>Static (from initial balance)</option><option value="trailing"${swatch.drawdown === 'trailing' ? ' selected' : ''}>Trailing (follows equity peak)</option></select></div>
      <div><label for="tradesPerDay">Trades per day</label><input id="tradesPerDay" type="number" min="1" step="1" value="${DEFAULT_CONFIG.tradesPerDay}"></div>
      <div><label for="winRate">Win rate (%)</label><input id="winRate" type="number" min="1" max="99" step="1" value="${DEFAULT_CONFIG.winRate}"></div>
      <div><label for="rr">Reward : risk (R)</label><input id="rr" type="number" min="0.05" step="0.1" value="${DEFAULT_CONFIG.rr}"></div>
      <div><label for="riskPct">Risk per trade (%)</label><input id="riskPct" type="number" min="0.05" step="0.1" value="${DEFAULT_CONFIG.riskPct}"></div>
    </div>
    <button class="btn" id="run" type="button">Run simulation</button>
    <button class="btn secondary" id="share" type="button">Copy shareable link</button>
    <p class="note">10,000 Monte Carlo attempts per run. Your win rate, R and risk per trade are assumptions — the result is only as good as they are.</p>
  </div>
  <div>
    <div id="results">
      <div class="stats" id="stats"></div>
      <p class="note" id="interpretation"></p>
      <div class="card" style="margin-top:14px">
        <h2>Sample equity paths</h2>
        <canvas id="paths" aria-label="Sample equity paths"></canvas>
      </div>
    </div>
    <div class="card" id="risk-block" style="margin-top:14px">
      <h2>Pass probability vs risk per trade</h2>
      <canvas id="risk" aria-label="Pass probability by risk per trade"></canvas>
      <table style="margin-top:10px">
        <thead><tr><th>Risk per trade</th><th>Pass probability</th><th>Avg days</th></tr></thead>
        <tbody id="sweep-body"></tbody>
      </table>
    </div>
  </div>
</div>
<script>window.PROPPASS_DEFAULTS_CONFIG=${JSON.stringify(defaultsCfg)};window.PROPPASS_PRESET=${presetJson};window.PROPPASS_FIRMS=${firmsJson};</script>
<script type="module" src="${opts.root || '.'}/app.js"></script>`;
}

function layout({ title, description, canonical, body, jsonld, root = '.' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="${root}/styles.css">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%233ddc97'/><path d='M7 21l6-7 4 4 6-8' stroke='%230b0f14' stroke-width='3' fill='none' stroke-linecap='round' stroke-linejoin='round'/></svg>">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
<script defer src="https://proppass-analytics.adm-vinn.workers.dev/hit.js"></script>
</head>
<body>
<header><div class="wrap">
  <a class="logo" href="${root}/index.html"><span class="mark"></span>PropPass</a>
  <nav>
    <a href="${root}/index.html">Simulator</a>
    ${FIRMS.slice(0, 4).map((f) => `<a href="${root}/firms/${f.slug}/index.html">${esc(f.name)}</a>`).join('')}
  </nav>
</div></header>
<main class="wrap">${body}</main>
<footer><div class="wrap">
  PropPass is a free Monte Carlo simulator for educational purposes. It is not financial advice and is not affiliated with any prop firm.
  Firm rules change — always verify them on the firm's website. <a href="${root}/about/index.html">About</a> · <a href="${root}/privacy/index.html">Privacy</a>
</div></footer>
</body>
</html>`;
}

const faq = [
  ['Is this prop firm simulator free?', 'Yes. PropPass runs entirely in your browser and is free to use, with no sign-up.'],
  ['How does the Monte Carlo simulation work?', 'Each attempt starts at your account size. Every trade risks a fixed percentage and wins with your assumed win rate at your assumed reward:risk ratio. The attempt fails if you breach the daily loss limit or the maximum loss (static or trailing), and passes once you reach the profit target after the minimum number of trading days. PropPass repeats this 10,000 times and reports the share of attempts that pass.'],
  ['What win rate and reward:risk should I use?', 'Use your own trading statistics — ideally from at least 50–100 trades. A common example is a 45% win rate with a 2R reward:risk ratio, which has positive expectancy (0.45 × 2 − 0.55 = 0.35R per trade).'],
  ['Does risk per trade change my chance of passing?', 'Yes, a lot. Higher risk reaches the target faster when you win, but a smaller risk per trade makes the daily loss limit far less likely to be hit first. The "pass probability vs risk per trade" chart shows the sweet spot for your assumptions.'],
  ['What is the difference between static and trailing drawdown?', 'Static drawdown is measured from your initial balance. Trailing drawdown follows your highest balance (or equity), so profits raise the failure threshold — it punishes giving back open profit.'],
  ['Is the result a prediction of my real results?', 'No. It is a probability model based on the assumptions you enter: fixed risk, fixed reward:risk, independent trades with a constant win rate. Real trading has streaks, slippage, news events and changing volatility. Use it to compare rule sets and sizing, not to predict outcomes.'],
];
const faqJsonLd = {
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
};

function faqHtml() {
  return `<section class="section faq"><h2>FAQ</h2><dl>${faq.map(([q, a]) => `<dt>${esc(q)}</dt><dd>${esc(a)}</dd>`).join('')}</dl></section>`;
}

// ---------- home ----------
const homeBody = `
<h1>Prop firm challenge simulator</h1>
<p class="sub">What are your real odds of passing a prop firm evaluation? Enter the rules and your trading stats — PropPass runs 10,000 Monte Carlo attempts and shows your pass probability, the most likely failure mode, and the risk per trade that gives you the best chance.</p>
${simBlock(null, { root: '.' })}
<section class="section">
  <h2>Why use a Monte Carlo simulator?</h2>
  <p class="muted">A prop firm challenge is a path-dependent problem: whether you pass depends on the order of wins and losses, not just your average expectancy. A strategy can be profitable on average and still fail most challenges because an early losing streak hits the daily loss limit or trails the maximum loss. Simulating thousands of attempts shows the distribution — not one lucky or unlucky path.</p>
</section>
<section class="section">
  <h2>Firm presets</h2>
  <p class="muted">Load a preset and change any input. Rules are updated as firms change them — check the firm's site before buying a challenge.</p>
  <div class="chips">${FIRMS.map((f) => `<a class="chip" href="./firms/${f.slug}/index.html">${esc(f.name)} — ${esc(f.product)}</a>`).join('')}</div>
</section>
<section class="section">
  <h2>Guides</h2>
  <p class="muted">Simulation-backed answers to the questions traders ask before buying a challenge.</p>
  ${GUIDES.map((g) => `<p><a href="./guides/${g.slug}/index.html"><strong>${esc(g.h1)}</strong></a> — ${esc(g.description)}</p>`).join('')}
</section>
${faqHtml()}`;

mkdirSync(DIST, { recursive: true });
rmSync(join(DIST, 'firms'), { recursive: true, force: true });
writeFileSync(join(DIST, 'index.html'), layout({
  title: 'Prop Firm Challenge Simulator — Monte Carlo Pass Probability (Free)',
  description: 'Free Monte Carlo simulator for prop firm challenges. Enter profit target, daily loss, max loss and your win rate to see your pass probability, likely failure mode and optimal risk per trade.',
  canonical: `${BASE}/`,
  body: homeBody,
  jsonld: [faqJsonLd, { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'PropPass', applicationCategory: 'FinanceApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }],
}));

// ---------- firm pages ----------
for (const f of FIRMS) {
  const c = f.config;
  const aff = AFFILIATES[f.slug] || { url: f.url, label: `Open a ${f.name} challenge`, sponsored: false };
  const body = `
<h1>${esc(f.name)} challenge simulator — pass probability</h1>
<p class="sub">${esc(f.tagline)} Model your odds of passing the ${esc(f.product)} with 10,000 Monte Carlo attempts. Adjust the rules, your win rate, reward:risk and risk per trade.</p>
${simBlock(f, { root: '../..' })}
<section class="section">
  <h2>${esc(f.product)} rules used in the simulator</h2>
  <table>
    <tbody>
      <tr><th>Account size</th><td>$${c.accountSize.toLocaleString()}</td></tr>
      <tr><th>Profit target</th><td>${c.profitTargetPct}% ($${Math.round(c.accountSize * c.profitTargetPct / 100).toLocaleString()})</td></tr>
      <tr><th>Max daily loss</th><td>${c.maxDailyLossPct ? c.maxDailyLossPct + '% ($' + Math.round(c.accountSize * c.maxDailyLossPct / 100).toLocaleString() + ')' : 'None'}</td></tr>
      <tr><th>Max total loss</th><td>${c.maxTotalLossPct}% ($${Math.round(c.accountSize * c.maxTotalLossPct / 100).toLocaleString()}) · ${c.drawdown}</td></tr>
      <tr><th>Minimum trading days</th><td>${c.minTradingDays}</td></tr>
    </tbody>
  </table>
  <p class="note">${esc(f.rulesNote)} <a href="${f.url}" rel="noopener nofollow" target="_blank">Check current ${esc(f.name)} rules →</a></p>
  <p style="margin:18px 0 0"><a class="btn" style="width:auto;padding:11px 18px" href="${aff.url}" target="_blank" rel="${aff.sponsored ? 'sponsored ' : ''}noopener nofollow" data-aff="${f.slug}">${esc(aff.label)} →</a>${aff.note ? ` <span class="note" style="margin-left:10px">${esc(aff.note)}</span>` : ''}</p>
</section>
<section class="section">
  <h2>How to read your ${esc(f.name)} result</h2>
  <p class="muted">The big number is the share of simulated attempts that reached the profit target before breaking a loss rule. “Fail — daily loss” and “Fail — max loss” split the failures by cause; if one dominates, fix that rule first (usually by risking less per trade). “Median days to pass” tells you the typical time to finish, and the risk chart at the bottom shows which risk per trade maximises your pass probability under your assumptions.</p>
</section>
${faqHtml()}`;
  const dir = join(DIST, 'firms', f.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), layout({
    title: `${f.name} Challenge Simulator — Pass Probability Calculator`,
    description: `${f.name} ${f.product} pass probability calculator: ${f.tagline} Free Monte Carlo simulator with your win rate, reward:risk and risk per trade.`,
    canonical: `${BASE}/firms/${f.slug}/`,
    body,
    jsonld: faqJsonLd,
    root: '../..',
  }));
}

// ---------- about / privacy ----------
mkdirSync(join(DIST, 'about'), { recursive: true });
writeFileSync(join(DIST, 'about', 'index.html'), layout({
  title: 'About PropPass', description: 'About PropPass, a free Monte Carlo simulator for prop firm trading challenges.',
  canonical: `${BASE}/about/`,
  body: `<h1>About PropPass</h1><p class="sub">PropPass is a free, browser-only Monte Carlo simulator for prop firm challenges.</p>
  <section class="section"><p class="muted">The model makes deliberately simple assumptions: every trade risks a fixed percentage of the account, wins with a constant probability and pays a fixed reward:risk multiple; trades are independent; limits are checked after each trade. That is enough to show how rule sets interact with position sizing, and why a profitable strategy can still fail most challenges. Real results will differ. Nothing here is financial advice.</p></section>`,
  root: '..',
}));
mkdirSync(join(DIST, 'privacy'), { recursive: true });
writeFileSync(join(DIST, 'privacy', 'index.html'), layout({
  title: 'Privacy Policy — PropPass', description: 'PropPass privacy policy: everything runs in your browser, no accounts, no tracking cookies.',
  canonical: `${BASE}/privacy/`,
  body: `<h1>Privacy Policy</h1><p class="sub">Short version: PropPass runs entirely in your browser. No account, no cookies, no personal data leaves your device.</p>
  <section class="section"><p class="muted">The simulator computes everything client-side in JavaScript. Settings are stored in the page URL so you can share a configuration; nothing is sent to a server. If analytics or affiliate links are added in the future, this page will say so. Contact: use the GitHub repository's issues page.</p></section>`,
  root: '..',
}));


// ---------- guides (data tables computed at build time) ----------
const TRADER = { winRate: 0.45, rr: 2, riskPct: 1, tradesPerDay: 2 };
const tbl = (head, rows) => `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const pctf = (x) => (100 * x).toFixed(0) + '%';

const firmRows = FIRMS.filter((f) => f.slug !== 'ftmo-swing').map((f) => {
  const r = simulate({ ...DEFAULT_CONFIG, ...f.config, ...TRADER }, 3000, 7);
  const link = `<a href="../../firms/${f.slug}/index.html">${f.name}</a>`;
  return [link, ...TRADER ? [`${f.config.profitTargetPct}%`, f.config.maxDailyLossPct ? f.config.maxDailyLossPct + '%' : 'none', `${f.config.maxTotalLossPct}% ${f.config.drawdown}`, pctf(r.passRate), String(r.medianDays || '—')] : []];
});
const firmTable = tbl(['Firm', 'Target', 'Daily loss', 'Max loss', 'Pass probability', 'Median days'], firmRows);

const wrRows = [];
for (const w of [0.35, 0.4, 0.45, 0.5, 0.55]) {
  wrRows.push([`${Math.round(w * 100)}%`, ...[1.5, 2, 2.5].map((rr) => pctf(simulate({ ...DEFAULT_CONFIG, ...FIRMS[0].config, winRate: w, rr, riskPct: 1, tradesPerDay: 2 }, 2000, 7).passRate))]);
}
const winRateTable = tbl(['Win rate', 'Payoff 1.5R', 'Payoff 2R', 'Payoff 2.5R'], wrRows);

const riskRows = [0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4].map((r) => {
  const res = simulate({ ...DEFAULT_CONFIG, ...FIRMS[0].config, ...TRADER, riskPct: r }, 3000, 7);
  return [`${r}%`, pctf(res.passRate), pctf(res.failDailyRate), pctf(res.failMaxRate), res.medianDays ? String(res.medianDays) : '—'];
});
const ftmoRiskTable = tbl(['Risk per trade', 'Pass probability', 'Fail — daily loss', 'Fail — max loss', 'Median days to pass'], riskRows);

const trRows = ['static', 'trailing'].map((dd) => {
  const res = simulate({ ...DEFAULT_CONFIG, ...FIRMS[0].config, ...TRADER, drawdown: dd }, 3000, 7);
  return [dd === 'static' ? 'Static (from starting balance)' : 'Trailing (follows your peak)', pctf(res.passRate), pctf(res.failDailyRate), pctf(res.failMaxRate), res.medianDays ? String(res.medianDays) : '—'];
});
const trailingTable = tbl(['Drawdown type', 'Pass probability', 'Fail — daily loss', 'Fail — max loss', 'Median days'], trRows);

const peakRows = FIRMS.filter((f) => f.slug !== 'ftmo-swing').map((f) => {
  const base = { ...DEFAULT_CONFIG, ...f.config, ...TRADER };
  const one = simulate({ ...base, riskPct: 1 }, 2000, 7);
  const risks = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4];
  let best = { riskPct: 1, passRate: -1 };
  for (const r of risks) { const res = simulate({ ...base, riskPct: r }, 1500, 7); if (res.passRate > best.passRate) best = { riskPct: r, passRate: res.passRate }; }
  return [`<a href="../../firms/${f.slug}/index.html">${f.name}</a>`, pctf(one.passRate), `${best.riskPct}%`, pctf(best.passRate)];
});
const riskPeakTable = tbl(['Firm', 'Pass at 1% risk', 'Best risk tested', 'Pass at best'], peakRows);

const ctx = { firmTable, winRateTable, ftmoRiskTable, trailingTable, riskPeakTable, firmLinks: FIRMS.filter((f) => f.slug !== 'ftmo-swing').map((f) => `<a href="../../firms/${f.slug}/index.html">${f.name}</a>`).join(' · ') };

for (const g of GUIDES) {
  const dir = join(DIST, 'guides', g.slug);
  mkdirSync(dir, { recursive: true });
  const body = `<h1>${esc(g.h1)}</h1>\n<p class="sub">${esc(g.sub)}</p>\n<section class="section guide">${g.body(ctx).replace(/href="\.\.\/index\.html"/g, 'href="../../index.html"')}</section>\n${faqHtml()}`;
  writeFileSync(join(dir, 'index.html'), layout({
    title: g.title, description: g.description, canonical: `${BASE}/guides/${g.slug}/`, body, jsonld: faqJsonLd, root: '../..',
  }));
}

// link guides from the home page and firm pages
const guideChips = `<div class="chips">${GUIDES.map((g) => `<a class="chip" href="./guides/${g.slug}/index.html">${esc(g.h1.length > 46 ? g.title : g.h1)}</a>`).join('')}</div>`;

// ---------- sitemap, robots ----------
const urls = [`${BASE}/`, ...FIRMS.map((f) => `${BASE}/firms/${f.slug}/`), ...GUIDES.map((g) => `${BASE}/guides/${g.slug}/`), `${BASE}/about/`, `${BASE}/privacy/`];
writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`);

// ---------- assets ----------
copyFileSync('src/styles.css', join(DIST, 'styles.css'));
copyFileSync('src/app.js', join(DIST, 'app.js'));
copyFileSync('src/engine.mjs', join(DIST, 'engine.mjs'));
writeFileSync(join(DIST, '.nojekyll'), '');


// ---------- llms.txt: a compact map for AI crawlers ----------
const llms = [
  '# PropPass', '', '> Free Monte Carlo simulator for prop firm trading challenges.', '',
  '## Pages', '',
  `- [Simulator](${BASE}/): enter rules, win rate, reward:risk and risk per trade; get pass probability across 10,000 simulated attempts.`,
  ...FIRMS.map((f) => `- [${f.name} simulator](${BASE}/firms/${f.slug}/): ${f.product}. ${f.tagline}`),
  ...GUIDES.map((g) => `- [${g.h1}](${BASE}/guides/${g.slug}/): ${g.description}`),
  '', '## Notes', '', '- Probe firm rules live on firm pages; solver is deterministic given its seed.', '- Rules change: verify with each firm. Not affiliated with any prop firm.', '',
].join('\n');
writeFileSync(join(DIST, 'llms.txt'), llms);

console.log('built', urls.length, 'pages into', DIST);
