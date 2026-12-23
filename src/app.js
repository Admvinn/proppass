import { simulate, optimizeRisk } from './engine.mjs';

const FIT = new URLSearchParams(location.search).get('fit');

const $ = (id) => document.getElementById(id);
const DEFAULT_CFG = { ...(window.PROPPASS_DEFAULTS_CONFIG || {}), winRate: (window.PROPPASS_DEFAULTS_CONFIG && window.PROPPASS_DEFAULTS_CONFIG.winRate) ?? 0.45, rr: 2, riskPct: 1, tradesPerDay: 2, drawdown: 'static' };
const num = (id) => Number($(id).value);

function readCfg() {
  return {
    accountSize: Math.max(100, num('accountSize')),
    profitTargetPct: Math.max(0.1, num('profitTargetPct')),
    maxDailyLossPct: Math.max(0, num('maxDailyLossPct')),
    maxTotalLossPct: Math.max(0.1, num('maxTotalLossPct')),
    minTradingDays: Math.max(0, Math.round(num('minTradingDays'))),
    maxTradingDays: Math.max(0, Math.round(num('maxTradingDays'))),
    winRate: Math.min(99, Math.max(1, num('winRate'))) / 100,
    rr: Math.max(0.05, num('rr')),
    riskPct: Math.max(0.05, num('riskPct')),
    tradesPerDay: Math.max(1, Math.round(num('tradesPerDay'))),
    drawdown: $('drawdown').value,
  };
}

function writeCfg(cfg) {
  $('accountSize').value = cfg.accountSize;
  $('profitTargetPct').value = cfg.profitTargetPct;
  $('maxDailyLossPct').value = cfg.maxDailyLossPct;
  $('maxTotalLossPct').value = cfg.maxTotalLossPct;
  $('minTradingDays').value = cfg.minTradingDays;
  $('maxTradingDays').value = cfg.maxTradingDays;
  $('winRate').value = Math.round(cfg.winRate * 100);
  $('rr').value = cfg.rr;
  $('riskPct').value = cfg.riskPct;
  $('tradesPerDay').value = cfg.tradesPerDay;
  $('drawdown').value = cfg.drawdown || 'static';
}

function syncURL(cfg) {
  const p = new URLSearchParams();
  p.set('a', cfg.accountSize); p.set('t', cfg.profitTargetPct); p.set('d', cfg.maxDailyLossPct);
  p.set('m', cfg.maxTotalLossPct); p.set('n', cfg.minTradingDays); p.set('w', Math.round(cfg.winRate * 100));
  p.set('rr', cfg.rr); p.set('r', cfg.riskPct); p.set('tp', cfg.tradesPerDay); p.set('dd', cfg.drawdown);
  history.replaceState(null, '', `${location.pathname}?${p.toString()}`);
}

function readURLConfig(base) {
  const p = new URLSearchParams(location.search);
  const cfg = { ...base };
  const map = { a: 'accountSize', t: 'profitTargetPct', d: 'maxDailyLossPct', m: 'maxTotalLossPct', n: 'minTradingDays', w: 'winRate', rr: 'rr', r: 'riskPct', tp: 'tradesPerDay' };
  for (const [k, f] of Object.entries(map)) if (p.has(k) && p.get(k) !== '' && !Number.isNaN(Number(p.get(k)))) cfg[f] = Number(p.get(k));
  if (p.has('w')) cfg.winRate = Number(p.get('w')) / 100;
  if (p.has('dd') && ['static', 'trailing'].includes(p.get('dd'))) cfg.drawdown = p.get('dd');
  return cfg;
}

const pct = (x) => (100 * x).toFixed(1) + '%';

function stat(label, value, cls = '', big = false) {
  return `<div class="stat${big ? ' big' : ''}"><div class="k">${label}</div><div class="v ${cls}">${value}</div></div>`;
}

function renderStats(cfg, res) {
  const el = $('stats');
  const cls = res.passRate >= 0.7 ? 'pos' : res.passRate >= 0.4 ? 'warn' : 'neg';
  el.innerHTML =
    stat('Pass probability', pct(res.passRate), cls, true) +
    stat('Fail — daily loss', pct(res.failDailyRate), res.failDailyRate > 0.5 * res.passRate ? 'neg' : '') +
    stat('Fail — max loss', pct(res.failMaxRate), res.failMaxRate > 0.5 * res.passRate ? 'neg' : '') +
    stat('Not finished', pct(res.timeoutRate), '') +
    stat('Median days to pass', res.medianDays ? String(res.medianDays) : '—', '') +
    stat('Avg days to pass', res.avgDays ? res.avgDays.toFixed(1) : '—', '');

  const target = cfg.accountSize * (1 + cfg.profitTargetPct / 100);
  const maxLoss = cfg.accountSize * (1 - cfg.maxTotalLossPct / 100);
  $('interpretation').textContent =
    `Starting from $${cfg.accountSize.toLocaleString()}: target $${Math.round(target).toLocaleString()}, ` +
    `max daily loss $${Math.round(cfg.accountSize * cfg.maxDailyLossPct / 100).toLocaleString()}, ` +
    `max total loss $${Math.round(cfg.accountSize - maxLoss).toLocaleString()}. ` +
    `Across ${res.n.toLocaleString()} simulated attempts, ${Math.round(res.passRate * res.n).toLocaleString()} reached the target` +
    (res.passRate > 0 ? `, in a median of ${res.medianDays} trading days.` : '.') +
    (res.failDailyRate > 0.5 * res.passRate && cfg.maxDailyLossPct > 0 && cfg.maxDailyLossPct < cfg.profitTargetPct * 0.9
      ? ' The daily loss limit is the main killer here — try a smaller risk per trade.'
      : '');
}

// ---------- charts (plain canvas, DPR-aware) ----------
function setupCanvas(cv, h) {
  const dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth || 600;
  cv.width = w * dpr; cv.height = h * dpr;
  cv.style.height = h + 'px';
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

function drawPaths(cfg, res) {
  const cv = $('paths');
  if (!cv) return;
  const { ctx, w, h } = setupCanvas(cv, 260);
  const pad = { l: 62, r: 12, t: 12, b: 24 };
  const target = cfg.accountSize * (1 + cfg.profitTargetPct / 100);
  const lower = cfg.accountSize * (1 - cfg.maxTotalLossPct / 100);
  const paths = res.paths.slice(0, 14);
  let minV = lower, maxV = target, maxD = 1;
  for (const p of paths) {
    maxD = Math.max(maxD, p.days);
    for (const v of p.equity) { minV = Math.min(minV, v); maxV = Math.max(maxV, v); }
  }
  const span = maxV - minV || 1;
  minV -= span * 0.05; maxV += span * 0.07;
  const X = (d) => pad.l + (d / maxD) * (w - pad.l - pad.r);
  const Y = (v) => pad.t + (1 - (v - minV) / (maxV - minV)) * (h - pad.t - pad.b);

  ctx.strokeStyle = '#1e2a38'; ctx.lineWidth = 1; ctx.font = '11px ui-sans-serif,system-ui';
  ctx.fillStyle = '#8b9bb0';
  for (let i = 0; i <= 4; i++) {
    const v = minV + (i / 4) * (maxV - minV);
    ctx.beginPath(); ctx.moveTo(pad.l, Y(v)); ctx.lineTo(w - pad.r, Y(v)); ctx.stroke();
    ctx.fillText('$' + Math.round(v).toLocaleString(), 4, Y(v) + 4);
  }
  // target + max loss lines
  ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#3ddc97'; ctx.beginPath(); ctx.moveTo(pad.l, Y(target)); ctx.lineTo(w - pad.r, Y(target)); ctx.stroke();
  ctx.strokeStyle = '#ff6b6b'; ctx.beginPath(); ctx.moveTo(pad.l, Y(lower)); ctx.lineTo(w - pad.r, Y(lower)); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#3ddc97'; ctx.fillText('target', w - 60, Y(target) - 5);
  ctx.fillStyle = '#ff6b6b'; ctx.fillText('max loss', w - 70, Y(lower) - 5);

  for (const p of paths) {
    const color = p.outcome === 'pass' ? 'rgba(61,220,151,.75)' : p.outcome === 'timeout' ? 'rgba(139,155,176,.5)' : 'rgba(255,107,107,.5)';
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.beginPath();
    p.equity.forEach((v, i) => { const x = X(i), y = Y(v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.stroke();
  }
}

function drawRisk(cfg, sweep) {
  const cv = $('risk');
  if (!cv) return;
  const { ctx, w, h } = setupCanvas(cv, 240);
  const pad = { l: 44, r: 12, t: 14, b: 28 };
  const maxR = sweep[sweep.length - 1].riskPct;
  const X = (r) => pad.l + (r / maxR) * (w - pad.l - pad.r);
  const Y = (p) => pad.t + (1 - p) * (h - pad.t - pad.b);
  ctx.strokeStyle = '#1e2a38'; ctx.lineWidth = 1; ctx.fillStyle = '#8b9bb0'; ctx.font = '11px ui-sans-serif,system-ui';
  for (let i = 0; i <= 4; i++) {
    const p = i / 4;
    ctx.beginPath(); ctx.moveTo(pad.l, Y(p)); ctx.lineTo(w - pad.r, Y(p)); ctx.stroke();
    ctx.fillText(Math.round(p * 100) + '%', 6, Y(p) + 4);
  }
  for (let r = 1; r <= maxR; r += 1) ctx.fillText(r + '%', X(r) - 8, h - 8);
  ctx.strokeStyle = '#5aa9ff'; ctx.lineWidth = 2; ctx.beginPath();
  sweep.forEach((pt, i) => { const x = X(pt.riskPct), y = Y(pt.passRate); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.stroke();
  const best = sweep.reduce((a, b) => (b.passRate > a.passRate ? b : a));
  ctx.fillStyle = '#e6edf3';
  ctx.beginPath(); ctx.arc(X(best.riskPct), Y(best.passRate), 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillText(`best: ${best.riskPct}% risk → ${Math.round(best.passRate * 100)}%`, Math.min(X(best.riskPct) + 8, w - 190), Math.max(Y(best.passRate) - 8, 12));
}

function renderSweepTable(sweep) {
  const rows = sweep.filter((_, i) => i % 2 === 0).map((r) =>
    `<tr><td>${r.riskPct}%</td><td class="${r.passRate >= 0.5 ? 'pos' : r.passRate < 0.25 ? 'neg' : 'warn'}">${pct(r.passRate)}</td><td>${r.avgDays ? r.avgDays.toFixed(0) : '—'}</td></tr>`).join('');
  $('sweep-body').innerHTML = rows;
}

async function run() {
  const cfg = readCfg();
  syncURL(cfg);
  const btn = $('run'); btn.disabled = true; btn.textContent = 'Simulating…';
  await new Promise((r) => setTimeout(r, 10));
  const res = simulate(cfg, 10000, 1337, 20);
  renderStats(cfg, res);
  drawPaths(cfg, res);
  $('results').style.display = '';
  const sweep = optimizeRisk(cfg, 1200, 1337, 0.5);
  drawRisk(cfg, sweep);
  renderSweepTable(sweep);
  $('risk-block').style.display = '';
  btn.disabled = false; btn.textContent = 'Run simulation';
}

function init() {
  const preset = window.PROPPASS_PRESET || null;
  // trader defaults first, then firm preset overrides
  const cfg = readURLConfig({ ...DEFAULT_CFG, ...(preset ? preset.config : {}) });
  writeCfg(cfg);
  if (!$('preset').value && preset) $('preset').value = preset.slug;
  $('preset').addEventListener('change', () => {
    const f = (window.PROPPASS_FIRMS || []).find((x) => x.slug === $('preset').value);
    if (f) { writeCfg({ ...DEFAULT_CFG, ...f.config, winRate: num('winRate') / 100, rr: num('rr'), riskPct: num('riskPct'), tradesPerDay: num('tradesPerDay') }); run(); }
  });
  $('run').addEventListener('click', run);
  $('share').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); $('share').textContent = 'Link copied ✓'; setTimeout(() => ($('share').textContent = 'Copy shareable link'), 1500); } catch {}
  });
  run();
}


if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

// outbound affiliate-link click tracking (fire-and-forget beacon)
document.addEventListener('click', (e) => {
  const a = e.target && e.target.closest && e.target.closest('a[data-aff]');
  if (!a) return;
  try {
    const body = JSON.stringify({ p: 'click:' + a.dataset.aff, r: location.pathname, w: 0 });
    if (navigator.sendBeacon) navigator.sendBeacon('https://proppass-analytics.adm-vinn.workers.dev/h', new Blob([body], { type: 'text/plain' }));
    else fetch('https://proppass-analytics.adm-vinn.workers.dev/h', { method: 'POST', body, keepalive: true });
  } catch {}
}, true);
