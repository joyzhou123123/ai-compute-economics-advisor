# AI Compute Economics Advisor

An independent V1 prototype for comparing Local, Cloud, and Hybrid AI workload economics. It borrows selected catalog records from AI Compute Advisor through an explicit data bridge, but it does not share that product's UI or decision logic.

## V1 surface

- bilingual English / Chinese calculator
- workload sliders and live usage summary
- scenario, model, quantization, context, local product, and cloud comparator selectors
- memory and context screening with explicit benchmark gaps
- Cloud / Local / Hybrid economic cards
- recommendation reasons and workload sensitivity analysis
- searchable, categorized source registry

## Data and calculation files

- `app/catalog.ts` — normalized model, product, cloud price, and source records
- `app/engine.ts` — pure workload, memory, capacity-screening, and economics functions
- `app/page.tsx` — bilingual interactive product surface
- `tests/rendered-html.test.mjs` — rendered-page and CAPEX guardrail checks

The bridged Lenovo products deliberately store whole-system CAPEX as `not_provided`. All dependent Local and Hybrid values propagate to `Pending CAPEX`; GPU list prices are never substituted for system price.

## Run locally

```bash
npm install
npm run dev
```

Use `npm test` to build and verify the rendered page and missing-CAPEX safeguards.
