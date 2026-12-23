# Production Chain Tools

Unofficial static calculator hub for [productionchaintools.com](https://productionchaintools.com).

Launch verticals:

- Workers & Resources: Soviet Republic
- Victoria 3 (v1.15)
- Europa Universalis V (Patch 1.4.10)
- Captain of Industry (v0.8.8d)

## Cloudflare Pages

Deploy from the GitHub `main` branch with:

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Node version:** 22

The production build writes static HTML, `ads.txt`, `robots.txt`, and the sitemap into `dist/`.

## Local development

```bash
npm install
npm test
npm run build
npm run preview
```

## Data

Verified wiki extracts live in `src/data/`:

- `wr_sr_data.json` — Hooded Horse wiki buildings, resources, farms, and citizen food use
- `vic3_data.json` — Paradox wiki v1.15 buildings, production methods, goods, and Economy of Scale
- `eu5_data.json` — Paradox wiki Patch 1.4.10 proximity, control, combat, population, and loan formulas
- `coi_data.json` — Captain of Industry v0.8.8d items, machines, recipes, and featured chains

Numeric values are unchanged from the verified extracts. MediaWiki storage templates in W&R display fields are sanitized for readability.

## Disclaimer

This is an unofficial fan-made community tool. It is not affiliated with 3Division, Hooded Horse, Paradox Interactive, or MaFi Games.
