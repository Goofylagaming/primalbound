# Journey Journal — permanent milestones

Built on the live Weekly Fieldwork release `44c4c9ae5baf77651b24787e661151e43ee02813`. The alternate, superseded Skills branch is not used.

## Included

Thirty permanent milestones across five six-goal chapters: Into the Wilds, A Living Sanctuary, Life at the Outpost, Tools of the Trade and Against the Ancients. Goals cover campaign stages, distinct owned species, fully grown creatures, hatched offspring, completed gathering/crafting actions, skill levels, equipment upgrades and locks, dungeon clears, distinct Titans, playable hybrids and a complete equipped set.

The responsive Journey Journal has chapter/status filters, name search, exact Bones/Prime/Shards rewards, individual claims, an explicit bulk claim and direct activity shortcuts. A pinned goal is shown on the Outpost and retained in the save. The navigation badge shows ready rewards. Daily and weekly contracts, biome mastery and tier caches remain separate.

Existing recorded progress qualifies. There is no invented historical progress based on currency balances. Pending gathering or uncollected crafting orders do not count. Repeated species hatchlings do not inflate species counts; duplicates do not inflate gear or creature counts. All rewards are once per save. Claims revalidate every selected goal and all resource balances against the current save before paying any reward.

A milestone is recorded in the same state transition as the triggering action. Once earned, it stays earned even if equipment is unequipped/unlocked later. Claiming, importing, local backup restoration and cloud save selection use the existing save pathway. The optional version-1 `journey` field is additive to the existing version-7 game save; no database changes, new services, paid features or player-account writes are introduced.

## Clearer cloud access

The old external "CLOUD PREVIEW" link is replaced by "DEVICE SAVE" with expandable save guidance. It explains that cloud saving is unavailable or could not be reached, that this is not a confirmed cloud backup, and that saves do not automatically transfer between website addresses. Moving to the separate cloud game is an explicit link, not an automatic redirect. The existing acknowledged-save badge and account/authentication logic are unchanged.

## Validation

239 game/domain tests passed locally (214 existing plus 25 Journey tests), as did seven account-core tests and the Vite production build. CI additionally installs the existing server dependency and runs the entire server test suite before release.

Chromium exercised the compiled production JavaScript and CSS at 1440, 820, 390 and 360 pixels across all 16 activities. Tests verified individual/bulk claims, duplicate-claim prevention, pinning, JSON-save restoration, search/empty results and the cloud access guidance. Screenshots were visually reviewed. No page errors or document-width overflow remained.

The browser environment blocks URL navigation, so these were isolated-document tests with synthetic saves, test storage/fetch doubles, and unavailable external fonts/art excluded. They are not authenticated production cloud-save tests. A first CSS-test setup error was corrected and all browser checks rerun with explicit computed-style assertions. The build emits a >500 KB JavaScript chunk warning; code splitting and performance work remain pending.

## Not included

No new portraits, human character conversion, multiplayer/clans, server-authoritative economy or blanket campaign rebalance. Milestone records are client-calculated and are not an anti-cheat guarantee. Existing game balance, breeding, skills, workshop orders and equipment-set rules are retained.
