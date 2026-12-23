# PropPass — prop firm challenge simulator

A free, browser-only Monte Carlo simulator that estimates your probability of passing a prop firm trading challenge.

**Live:** https://admvinn.github.io/proppass/

## What it does

Enter a firm's rules (profit target, daily loss limit, max loss, minimum trading days, static or trailing drawdown) plus your own assumptions (win rate, reward:risk, risk per trade, trades per day). PropPass simulates 10,000 attempts and reports:

- pass probability and the split of failure causes (daily loss vs max loss vs timeout)
- median and average trading days to pass
- the risk per trade that maximises your pass probability for those assumptions

## Structure

- `src/engine.mjs` — seeded Monte Carlo engine (pure, dependency-free)
- `src/firms.mjs` — firm rule presets
- `src/app.js` — browser UI, canvas charts, shareable URL state
- `src/styles.css`
- `build.mjs` — static site generator → `docs/` (GitHub Pages serves `main:/docs`)
- `test/engine.test.mjs` — unit tests (`npm test`)

## Build

```bash
npm test
npm run build
# serve locally
python3 -m http.server 8765 --directory docs
```

## Disclaimer

Educational tool, not financial advice. Not affiliated with any prop firm. Firm rules change — verify on the firm's website.
