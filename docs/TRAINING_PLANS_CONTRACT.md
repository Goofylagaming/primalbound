# W41.11 — Exact training budgets

Parent: verified W41.10, 1eeffbbe9621765276a3f8fdcd4ff80b4d86c302. This remains private work in PR103's held W41 batch. No save fields, schema, prices, stats, purchases or Growth caps change.

## Evidence and purpose

The retained Future Feature Design Backlog (Notion page40202d9e2f9d81f58177cd94acc78bae, read-only snapshot edited 27 October) prefers connecting existing systems and avoiding mandatory breeding min-max or isolated currency grinds. Its design-only statuses are not current delivery evidence. Actual current source already provides Prime tiers through 100% natural plus100% Prime Growth. ENDGAME_BALANCE_REVIEW.md and CAMPAIGN_SWEEP_REVIEW.md retain prepared combat feasibility coverage, with explicit acquisition/pacing limitations; neither justifies a higher cap.

The planner addresses preparation visibility: quote the complete remaining budget to an existing natural milestone or Prime tier, show the funding gap and real remaining gates, and leave the existing purchase controls responsible for training. It makes no earning-time, acquisition-feasibility or guaranteed-victory claim.

## Contract

Targets come from the existing natural milestone catalogue plus four existing Prime Growth tier boundaries, through200% total. Only future targets for an exact owned individual are valid. Natural cost is accumulated through the actual one-level quote; hypothetical Prime cost uses the existing per-level Prime cost function. Every intermediate level counts. A future Prime target includes natural training to100% and one10-Essence awakening only if Prime has not already been saved. Dormant legacy awakenings do not pay again.

Projected cost is separate from eligibility. Current natural Growth, awakening, full-campaign and Trial-tier requirements remain visible. A funded future budget never opens a gate. The helper reads current balances/clock; it never calls a purchase, alters a save, reserves resources, rolls outcomes, changes a roster, or adds a queue. Same-name companions use their exact IDs. Selection resets appropriately when choosing a different companion and advances to a future target if training reaches the selected milestone. Targets are local view state, not saved training orders.

The panel loads with the optional Growth activity, includes a labelled target selector, cost breakdown, live shortfalls and expandable natural milestones. Existing +1%/+10% controls, unlocking and hold-to-grow behavior remain unchanged. The panel explicitly separates equipment/talent costs and does not estimate time from a single resource source.

## Verification

Six focused tests compare658 natural level/milestone forecasts and250 later Prime-tier forecasts with full actual purchases, including atomic cost deltas and source immutability. They cover combined future costs, blocked early-game gates, partial Trial unlocks, dormant Prime, exact same-name IDs, invalid targets/clocks, current funding gaps and complete-cap handling. The actual panel is rendered through Vite/React SSR to verify locked budget text and absence of purchase buttons. The normal reviewed build passes929 gameplay tests, zero failures/skips. Final exact-commit full build/cloud/CI are required before marking this private candidate verified.

Reference costs: natural1→100 is544500 Bones; Prime0→100 is1644500 Bones. A fresh unawakened companion's200% goal therefore totals2189000 Bones plus10 Prime Essence, excluding gear/talents. These are exact budgets, not evidence of how long earning them takes or permission to change progression prices.

Browser checks used the naturally earned localhost guest without injected/imported fixtures. Ragnar25% defaults to35%, costing32450 Bones with20526 shortfall from11924. Selecting200% shows511500 natural+1644500 Prime=2156000 Bones plus10 Essence, all four remaining gate messages and2144076 Bone shortfall. Switching to River Guardian1% resets to10%, costing4950; choosing25% shows33000 and21076 shortfall. Bones11924 and Prime211 remained unchanged. At390px viewport, panel scroll/client widths both320, page375; no browser errors. Final screenshot and exact-commit smoke evidence are stored separately. Mature/Prime funded states were covered by actual-purchase tests/SSR, not fabricated into the browser guest.

All workstreams are now consolidated under this chat's one active goal. Desktop and publishing handoffs remain unfinished, with former standalone goals paused. PR103 stays HOLD. Do not infer release permission from green tests or elapsed time. Retain the shared daily/six-hour cadence, private source, API-before-client checks and visible HerbyBot verification before any eligible public release.
