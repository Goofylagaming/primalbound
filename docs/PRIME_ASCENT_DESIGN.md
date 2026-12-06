# Prime Ascent — private design candidate

## Purpose and evidence

Add optional, readable endgame challenges after the existing five Frontier hunts. The 20-earned-campaign study found the current Frontier fights ended in one round, while raising unchanged-gear Growth from125 to200 changed little. Flat gear dominates those endgame statistics. Keep the200% cap; do not make a higher cap the entry fee for new content.

The subsequent formation probe ran3600 copied encounters: three earned campaign seeds, two paid preparation cohorts, all six permutations of the same three individuals, five mechanic families, two prototype settings and ten shared combat seeds. Among60 matched setting groups, formation changed minimum remaining Health in51, minimum survivors in8 and wins in2; maximum win spread was1/10. These aggregates are sensitivity evidence, not a live win rate or an optimal-pack claim. They do not isolate changing role composition, equipment or behaviour. Full results remain in the local formation-probe.json and formation-summary.json receipts.

## Player flow

Add Ascent as an optional Prime Forge workspace after Preparation. Preserve Awakening, Trials, Frontier and Mastery. Show five existing hunt families in the selection rail, with a selected challenge card and a separate current encounter/report region. The original Frontier board and its rewards stay available.

Each family has three named challenge ranks: Initiate, Veteran and Apex. These names are progression labels, not additional creature growth forms. Unlock Initiate after all five original Frontier trophies; unlock each later rank only after that family's preceding rank. No retroactive Ascent clears are inferred from existing trophies. Other families progress independently.

The selected card presents enemy mechanic, warning lead, targeted positions, rank record and the current party's position bonuses. A Preview action shows the current owned team, equipped sets and relevant existing Preparation destinations without changing the pack. An explicit Start review freezes the selected rank, exact formation, individual equipment/behaviours and encounter terms. A changed save, team, rank or relevant ledger invalidates the review.

## Fight readability

Display the named warning and expected strike round, with affected positions highlighted. Keep warning, actual strike and recovery distinct in the combat report; a stale warning never counts as a later successful telegraph. Position information must use text as well as colour. Reduced-motion mode keeps every mechanic readable.

The first prototype should teach one existing signature per family: Sunder, Faultline, Verdict, Lunge or Chorus. Rank transitions may strengthen that family but must not silently replace its targeting rule. Do not ship three ranks differentiated only by a larger Health bar.

Before selecting multipliers, compare actual earned alternative packs and legal behaviour choices. Keep position-only comparisons separate from composition changes. For substitutions, retain exact individual gear ownership or report every paid transfer/upgrade; do not normalise all teams to invented equal stats. Record missing preparation, failed purchases, defeats and timeouts.

## State and transaction contract

Use stable family/rank identifiers, separate from the original five-bit Frontier trophy ledger. Persist only validated Ascent clear records and an active reviewed encounter snapshot through the existing battle-save contract. New saves and migrations begin with no Ascent clears. Version migration must preserve the full prior save and require compatible cloud validation before client cutover.

Opening, selecting, previewing or cancelling never spends resources. Entry price and rewards remain unresolved design decisions until repeat-play and economy checks; no live currency values are selected by this document. The first implementation can expose internal free practice previews without awards, but that is not completion of the progression feature. A shipped progression mode needs an explicit reviewed price/reward table and one atomic start/claim path.

Completion requires the matching frozen battle identity and a verified victory. Duplicate resolution/collection cannot pay twice, unlock two ranks or overwrite a newer record. Defeat, retreat and timeout do not clear a rank. Recovery after reload preserves the encounter state or reports a safe recovery path; it must never grant a victory as compensation. Original Frontier first-clear rewards cannot be claimed through Ascent.

Prefer visible rank trophies and encounter mastery records as the initial reward direction. Any currency, gear or permanent stat reward needs a separate economy evaluation; do not add a mandatory stat grind to justify the feature. Existing trophies and companion histories remain intact.

## Acceptance gates

- Earned composition study includes Support/guard/hunter alternatives actually available in the generated campaign, with explicit purchase and equipment ledgers. Report coverage gaps rather than editing species roles.
- Each family/rank has a selected, justified encounter definition and complete entry/reward table. Test warning/strike timing, targeting, survival and loss cases with multiple earned teams and seeds; diagnostic thresholds alone do not prove enjoyment.
- Exercise the full real UI start, cancel, stale review, victory, defeat, reload and duplicate-claim paths on desktop and320px phones, with keyboard focus and no menu overlap.
- Validate new and migrated saves, server acceptance, old-cloud-revision protection, separate-process reload and frozen in-progress terms. No user saves used in tests.
- Keep normal bundle limits, full gameplay/cloud regression, accurate combined notes and source-bound built verification. Release in a later meaningful batch; W42 is already published and must not be repackaged for this design-only work.

This document selects a product structure and verification contract. It does not deliver Ascent gameplay or choose difficulty, prices, rewards or a save schema number.


## Earned role coverage check

Three independently generated earned campaigns (seeds2654435761,1013904226,3668339987) completed the Frontier path with Rex/Apex, Triceratops/Tank and Veilstalker/Ambusher active; their inactive Raptor/Striker remains owned, trained and equipped. No Support, Hunter, Guardian or Defender was acquired by this policy. Thus the earlier formation-only probe cannot validate those roles or all formation synergies. Generated roster receipts are retained under .release-evidence/prime-formation/; no player saves were accessed.

Next comparison must first call the existing recruitDinosaur action for eligible missing roles, pay natural Growth and any chosen Prime awakening/training, then build packs through actual membership/order actions. Track new recruitment and training costs separately from existing earned equipment; require legal gear transfers or paid upgrades, never manufactured equivalent gear. Compare the existing pack, an owned Raptor substitution, and actually acquired Support/Hunter alternatives on shared combat seeds. This is a required coverage expansion before choosing live Ascent values.

## Selected entry and rewards contract (2026-10-30)

The implementation will use free entry for all fifteen family/rank challenges. Reviewing, starting, retrying, retreating and replaying cost zero stamina, Bones, Prime Essence, Mutation Shards and materials. This is an optional mastery challenge after all original Frontier trophies, not another resource source. Existing Frontier costs and rewards are unchanged.

Every first verified victory awards exactly one named family/rank trophy and unlocks that family's next rank. Repeat victories update personal records only: best completed round count, greatest surviving companion count, and clear count capped at 1,000,000. These records have no combat effect and grant no currency, equipment, growth, permanent stats or original Frontier rewards. Defeat, retreat and timeout award nothing. There are fifteen trophies total, with no weekly reset or repeat payout. The UI states these terms before Start.

Use ranks `initiate`, `veteran`, `apex` under the five stable existing Frontier family IDs. Record the ranks independently from the Frontier bitmask. Historical Frontier clears unlock access, never manufacture Ascent trophies. A family cannot clear Veteran without Initiate or Apex without Veteran. Missing state starts empty; unsupported state versions must not be silently accepted as a successful migration.

Claiming must consume the matching active encounter identity and update its rank record in the same saved transaction. A repeated claim is a no-op, never a second clear-count increment or companion chronicle entry. Keep at most one active Ascent encounter. Persist its exact mechanics, party snapshot, RNG state and turn state so reload cannot reroll or substitute a weaker opponent. Changing the selected rank after review invalidates Start; changing live formation during an active challenge cannot replace its frozen party.

These decisions supersede the earlier unresolved entry-price/reward paragraph. They select implementation terms, not shipped functionality. Difficulty and differentiated rank mechanics still require calibration; the existing candidate cells are not a final ladder. In particular, free entry does not excuse an unreadable or unreachable rank. Client and server save validation, full transaction/reload tests and complete UI remain required before release.

## Persistence architecture correction

The existing dungeon loader marks started floors interrupted; it does not provide general mid-battle continuation. Ascent must add its own validated checkpoint rather than assuming an existing resumable battle-save contract. `ascentResumeContract.test.mjs` proves an isolated frozen encounter plus combat state and explicit RNG state continues identically across a separate Node process for three seeds. The test uses synthetic durable combatants and is not balance evidence. It does not yet validate hostile checkpoint inputs, version changes, duplicate claims or UI reload.

Persist the derived combat state instead of copying the entire campaign and inventory. The frozen state already contains individual derived stats, behaviours, equipment effects, formation and mechanic terms. Pin an engine/checkpoint version: future formula changes require explicit compatibility/recovery handling rather than silently replaying under new rules. The completed contract test is a prerequisite, not completion of this new save path.

Checkpoint groundwork now includes a bounded JSON reader and an explicit resumable random stream (`primeAscentCheckpoint.js`). It checks envelope version, family/rank IDs, unique ordered units, health totals, terminal flags, turn bounds and random-state bounds without mutating the source. This is not yet a production save validator: full nested effect/encounter allowlists, rank-to-encounter binding, engine version compatibility and claim ownership remain required before campaign/cloud integration. It must not be used as victory authority merely because a stored victory flag passes structural checks.

Turn advancement now has ephemeral single-use prepare/apply tokens. Applying checks the complete current checkpoint, consumes stale/used reviews and returns a detached result. The caller must apply it inside the existing save owner's synchronous update/compare-and-set path; this helper alone does not coordinate browser tabs or persist an atomic campaign write. Tokens are deliberately not serializable and are regenerated after reload. Trophy claims remain a separate unimplemented transaction.
