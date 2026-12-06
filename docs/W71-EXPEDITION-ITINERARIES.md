# W71.1 — Expedition itinerary comparison

Development candidate based on verified LIVE W70 `5ebfccaaad8d0751e16c1d1b61d1664836732999`. This is the first W71 slice, not W71–W80 complete and not a new live release.

## Implemented player flow

Open **Expedition Operations → Operations**, choose the existing region, crew and supplies, then **Compare generated routes**. Survey Trail and Recovery Trail have three encounters. The W72 Adapted Trail adds a fourth choice with three biome-adjusted encounters. Deep Hunt has five, uses Predator Density and requires Logistics I. Each card is calculated by the existing canonical seeded `operationReview` engine, not a separate reward model.

Inspect generated encounters, stage and threat, exact potential Bones for completing the route, fossil count, rare specimen chance and supply costs. Unavailable cards explain the actual research, crew or resource requirement. These are live previews, not reserved rewards; changing setup/resources/frontier may regenerate their terms.

**Prepare** updates only the staging form's route type and condition, clearing any unrelated fossil target. It does not dispatch, move companions, spend supplies or award currency. Review the final terms below and use **Dispatch Crew** to freeze the operation. Only cleared cargo can be extracted; abandoning before a win gives no reward. Ordinary dispatch, stale-review checks, snapshots, rewards and extraction are reused, with the companion W72 validator applying to new adapted expeditions.

W70 Legacy/mastery/genome bonuses are retained in new snapshots. Existing operations and save format 32 are preserved. Web and World saves stay separate.

## Verification boundary

Native combined run **42737356355** verified source `7b1ba6235ef4690e62d8015c4502d7faf89a3d09`: **1,654 Web tests, 61 cloud tests and 118 desktop/mobile browser cases passed**, with the unchanged startup budgets and committed gameplay fingerprint. This includes 20 focused itinerary tests, 39 biome tests and eight actual-combat/race tests. See `W71-W72-VERIFICATION.md` for evidence, final-head checks and release boundaries.

This first slice makes existing procedural itineraries comparable and prepares real operations. It does not add arbitrary rerolls, mid-run branching, world events, seasons or multiplayer. The companion W72 slice adds optional biome hazards, documented separately. Do not publish this guide as a live W71 feature until a verified release is deployed.
