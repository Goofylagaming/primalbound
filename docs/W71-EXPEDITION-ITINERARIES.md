# W71.1 — Expedition itinerary comparison

Development candidate based on verified LIVE W70 `5ebfccaaad8d0751e16c1d1b61d1664836732999`. This is the first W71 slice, not W71–W80 complete and not a new live release.

## Implemented player flow

Open **Expedition Operations → Operations**, choose the existing region, crew and supplies, then **Compare generated routes**. Survey Trail and Recovery Trail have three encounters. The W72 Adapted Trail adds a fourth choice with three biome-adjusted encounters. Deep Hunt has five, uses Predator Density and requires Logistics I. Each card is calculated by the existing canonical seeded `operationReview` engine, not a separate reward model.

Inspect generated encounters, stage and threat, exact potential Bones for completing the route, fossil count, rare specimen chance and supply costs. Unavailable cards explain the actual research, crew or resource requirement. These are live previews, not reserved rewards; changing setup/resources/frontier may regenerate their terms.

**Prepare** updates only the staging form's route type and condition, clearing any unrelated fossil target. It does not dispatch, move companions, spend supplies or award currency. Review the final terms below and use **Dispatch Crew** to freeze the operation. Only cleared cargo can be extracted; abandoning before a win gives no reward. Ordinary dispatch, stale-review checks, snapshots, rewards and extraction code are reused unchanged.

W70 Legacy/mastery/genome bonuses are retained in new snapshots. Existing operations, save format 32, inventory, economy and cloud contracts are unchanged. Web and World saves stay separate.

## Verification boundary

Local checks passed: **20 focused route tests**, **39 biome tests**, **1,646 full Web tests**, Vite build and the unchanged startup budgets. Native browser acceptance and cloud/production-build results must be recorded from the actual candidate run, not inferred. Browser tests cover preparation without spending, blocked Deep Hunt, exact dispatch terms, reload/retreat, and W70 bonuses on desktop and two phone widths.

This first slice makes existing procedural itineraries comparable and prepares real operations. It does not add arbitrary rerolls, mid-run branching, world events, seasons or multiplayer. The companion W72 slice adds optional biome hazards, documented separately. Those remain later work. Do not publish this guide as a live W71 feature until a verified release is deployed.
