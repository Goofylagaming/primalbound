# Primalbound Web — Complete Player Guide

**Latest verified Web Preview: W82.1 — Stone & Wild UI.** The official **primalboundgame.com/web/** game serves the verified Stone & Wild interface at Web build **f5c57b5c588e0bd7bf20b3ca1a75bbabd3e80cdf**, published on **18 November 2026**. W82 Season Challenges shipped separately at **22fca6ae6ae9a8a9755440d2c7949ad4ae209e1c** earlier the same day. W82.1 adds the first UI integration; W83 remains the next planned gameplay milestone.

**Current save compatibility: Web format 34.** W82 preserves supported older progress and held expeditions; the UI keeps that same format. Season Zero remains unscheduled unless the operator explicitly announces and configures its start. Web and World/Desktop saves remain separate. Read [W82 challenge instructions](#newer-web-preview-features-w82-season-challenges-and-saved-rewards) and the [W82.1 interface guide](#newer-web-preview-features-w82-1-stone-and-wild-ui) below. Historical versions and save-format statements are retained as historical records.


**Previously verified Web Preview: W81.1 — Safer Packs, Reports and Private Invitations.** The approved Web Render service reached **LIVE on 11 November 2026 at 11:16 AEST** (11 November 01:16 UTC), at [deployed commit `066d29b7`](https://github.com/Goofylagaming/primalbound/blob/066d29b7427ef500f297e60b2f69c9b04f90ad55/web/update-notes.json). Its successful production build generated the Web assets, passed the bundle budget and attached **four player notes** from that exact commit to the gameplay manifest SHA-256 `4572e18e0f2893d93f370578a07816dc5808af71458b93d978affdea60e864b5`. These are safety improvements to the **enabled Web Community**, not a release of W81 Season Zero or an addition to the separate Godot World/Desktop game.

**W81.1 save and availability boundary:** The deployed [Web save version](https://github.com/Goofylagaming/primalbound/blob/066d29b7427ef500f297e60b2f69c9b04f90ad55/web/src/saveVersion.js) remains **format 33**. Existing solo campaigns, cloud/device backups, pack memberships and roles, clan lodge/treasury, earned co-op records, and committed shared-dungeon settlements remain intact. Pack reports, restriction states and private invitation settings are additive server-owned community safety records, **not** a new solo-save migration. Save a Web recovery export before manually importing older progress; do not open format-33 saves in an older build. **World/Desktop M36.7 schema-330 local profiles are entirely separate**, with no Web↔World save transfer. **Season Zero is still unscheduled.** [Complete historical Web release archive](https://primalboundgame.com/patch-notes/web/).

## W81.1 — Safer Packs, Reports and Private Invitations

### Invite people to your pack without publishing their profile

1. Sign in to **Primalbound Web → Community → My Profile**. Choose **Allow pack invitations, including while my profile is private**, then review and save. This is separate from the **Private / Unlisted / Public** discoverability setting: accepting an invitation does **not** make your profile or biography public.
2. Once opted in, copy the **Private invitation code** and give it to a trusted pack owner or officer. That person chooses **Invite by profile ID or private invitation code** in the pack-invitation flow. Treat this code as private; it is **not** the public/unlisted profile-sharing link.
3. To stop invitations, turn the option **off** and save. This revokes the code and cancels pending invitations; opting in later generates a **different code**. Revoked or expired invitations cannot be reused. **Privacy & Safety → Review hiding my profile** also revokes both sharing and invitation codes and cancels pending invitations. Existing unrelated Community settings and solo progression remain unchanged.

### Report a pack and understand moderation

1. On a listed pack or under **Community → My Pack**, choose **Report pack** and submit a genuine private concern. Reports are reviewed by configured moderators; submitting one does **not** immediately delete, restrict or disband the pack.
2. The report preserves the pack name/text **as displayed when the report was filed**, even if someone edits it later. Changed material can be reported again without erasing the earlier evidence; duplicate reports of unchanged material are rejected. Moderator review distinguishes historical evidence from current content.
3. A configured moderator may **restrict** or **restore** a pack. Restriction removes its listing/discovery and rankings visibility and prevents **new pack activity**. It does **not** delete memberships, clan lodge, treasury, solo saves, personal earned honours or previous successful expeditions. Members can still leave; already-committed shared-dungeon runs must be allowed to complete/catch up safely. Ordinary approved cancellation and settlement rules remain in effect.
4. Only appropriately configured moderator accounts can use moderation controls. No report grants the reporter moderator power or access to another player's private save, password or inventory.

### Dissolve your own pack safely

1. The **pack owner** opens **My Pack → Review pack dissolution**. Read the confirmation and type the **exact current pack name** to confirm. A changed/renamed name requires a new review.
2. Cancelling leaves the pack unchanged and clears the typed confirmation. Dissolution ends memberships and unfinished ordinary pack expeditions, **but cannot bypass an active shared-dungeon settlement**; allow that run to finish or catch up first.
3. Keep personal Web solo saves, legitimate permanent co-op honours and earned personal rewards; pack dissolution is **not** an account, campaign or World/Desktop reset.

**Scope:** W81.1 adds no dinosaur-selection or Journey-profile display badges, private messaging, cashable trading, premium purchases or Season Zero launch. The W76–W80 community, shared-dungeon and Clan Lodge guides below remain the detailed instructions for those existing activities. W27.1–W31.2 Prime Trials, operations, formations, Growth and Frontier Hunts instructions, all previous patch notes and historical save-compatibility explanations are preserved.

---

**Previously verified Web Preview: W80.1 — Safer Community Activation.** Render LIVE **11 November 2026, 07:33 AEST** (10 November, 21:33 UTC), at [exact deployed commit c3a0433c](https://github.com/Goofylagaming/primalbound/blob/c3a0433ce091ef32cc7b5b2cad56ab516c6e568e/web/update-notes.json). Its successful build attached **three reviewed player notes** and retained gameplay manifest SHA-256 `33644798351d93e0f5348a93961910bfe92972714e5e87c2cf074517acb3ab98`. Community configuration can safely resolve an owner-approved existing username to a moderator account ID; missing or invalid usernames prevent activation. Owner-approved Community, Shared Dungeons and Clan Lodge activation was recorded **11 November 2026 at 07:34 AEST**; Season Zero remains unscheduled. **Web save format 33 is unchanged** and World/Desktop saves remain separate. [Patch-note archive](https://primalboundgame.com/patch-notes/web/).

**Previously verified Web Preview: W80 — Discoveries, Relic Hunts & Community Foundations (W73–W80 and Shared Dungeons/Lodge code bundled in one release).** Render LIVE **10 November 2026 at 22:40 AEST**, at [deployed commit f47a466e](https://github.com/Goofylagaming/primalbound/blob/f47a466e94d2916dcd53d7c03e98829e923980cb/web/update-notes.json). Its production build attached **27 reviewed player notes** to the same gameplay manifest. Release-candidate verification passed **1,714 Web, 164 server, eight PostgreSQL and 178 native-browser cases**. W73–W80 were feature increments bundled in W80, not eight independently LIVE versions.

**Availability and access:** **W73 discoveries and W74 relic hunts are playable** in the combined cloud Web game. **W76–W80 Community, shared dungeons and Clan Lodge were enabled following owner-approved moderation setup on 11 November 2026.** Sign in and open **Community** to choose an opt-in profile, join a pack and play server-verified co-op. Open **Community → Shared Dungeons & Lodge** for Ironroot Depths and the clan vault; controls respect account identity, roles and pack membership. **W75 Season Zero is implemented but unscheduled** and cannot be joined until explicitly launched. No cash prizes, premium purchases or Web↔World save migration are included.

**Save compatibility: Web format 33.** Supported earlier Web saves, campaign progress, held operations, collection records, genomes, habitats, eggs, currencies and cloud backups are retained. Discovery evidence, relic claims and season records are protected from ordinary stale cloud overwrites. Community co-op rewards/credits and companions are server-owned and are not an import from editable solo saves. Back up before manual imports and avoid writing a format-33 campaign using an older tab. **World/Desktop M36.7 uses separate schema-330 local profiles; do not import between games.**

---

## Newer Web Preview features: W82 — Season Challenges and Saved Rewards

W82 shipped on **18 November 2026** at Web build **22fca6ae6ae9a8a9755440d2c7949ad4ae209e1c**. It adds daily and weekly challenges to the existing optional Season Zero pilot. Shipping these controls does not schedule or launch a season. W83 event controls remain a future update.

### W82 challenge access and enrollment

Open **Expedition Operations → Discoveries & Relics → Season Zero**. When an operator has scheduled Season Zero and its enrollment window is open, review and confirm its free enrollment. The **Season challenges** section shows eligible daily and weekly discovery goals, progress, rewards and exact dispatch windows in AEST. An unscheduled season has nothing to enroll in; opening the board gives no rewards.

| Challenge | Requirement | Explicit reward | New period begins |
|---|---|---|---|
| Daily discoveries | Fully extract three eligible world discoveries | 300 Bones and 3 Herbs | Every day at 00:00 AEST |
| Weekly discoveries | Fully extract twelve eligible world discoveries | 1,200 Bones, 3 Prime Essence and 2 Shards | Monday at 00:00 AEST |

One eligible discovery advances both goals. Win all three encounters and extract the cargo. Ordinary operations, partial extraction, pre-enrollment dispatches and discoveries dispatched after the season closes do not earn challenge progress. Existing discovery eligibility and region/window duplicate protections still apply.

### W82 dispatch windows and saved rewards

The dispatch time determines the day and week. A discovery dispatched on Sunday at 23:59 AEST still belongs to Sunday's daily goal and the ending week if extracted on Monday. An eligible held expedition can also finish after the season closes. The server calendar determines dispatch eligibility; changing the device clock does not select a new challenge period.

Completed rewards remain under **Earned rewards from previous periods** or **Saved rewards ready to claim** after a reset or season close. Review a reward and confirm it once. Claimed records remain in challenge history. No login streak is required, and unfinished past periods only accept eligible expeditions already dispatched during those periods.

The existing 3-, 9- and 18-point Season Zero milestone rewards remain separate. Eligible discoveries can continue advancing the daily and weekly goals after the milestone-point cap. Challenge rewards do not backfill from lifetime discovery totals or existing season points.

If the server calendar is unavailable or stale, refresh it before relying on the current period. Saved earned rewards remain reviewable offline. A confirmed unscheduled season is shown separately from a failed calendar request. If the server's season configuration changes, saved rewards are retained and the board asks for a refresh.

### W82 save compatibility

**Web save format 34** preserves supported older progress, currencies, held expeditions and the existing Season Zero ledger. An eligible held format-33 discovery can earn its first challenge evidence when fully extracted after upgrading. Plain and compact backups retain evidence and claim history. Normal cloud synchronization protects recorded challenge evidence and claims against erased receipts, changed period assignment and older-format uploads; explicit archived recovery retains the displaced save in history.

Export a recovery copy before manually importing or replacing progress, and avoid using a format-34 save in an older tab. The interface update below keeps format 34 and adds no further migration. These checks protect save consistency and duplicate claims within the existing local-save progression model. World/Desktop profiles remain separate.

## Newer Web Preview features: W82.1 — Stone & Wild UI

**Release status:** The Stone & Wild interface is verified live at the official **primalboundgame.com/web/** game address on **18 November 2026**, at Web build **f5c57b5c588e0bd7bf20b3ca1a75bbabd3e80cdf**. W82 Season Challenges shipped separately earlier that day. W82.1 is the first UI integration; W83 remains the next planned gameplay milestone.

This first pass adds forest colours, parchment panels, painted portraits and a field-journal layout to the shared shell, Sanctuary, companion records, DNA Lab and selected encounters. Other activities use the shared styling and navigation while retaining their existing page structure. Later page redesigns and W83 event controls are not included.

### W82.1 finding every activity

Use the quick navigation for **Outpost**, **Expedition**, **Sanctuary**, **DNA Lab**, **Expedition Operations** and **Expedition Journal**. Choose **Open navigation** in the header, or **Browse all activities** in the desktop rail, to open **All activities**. The complete drawer retains all 23 activities and their existing availability requirements on desktop and phones.

Tab and Shift+Tab move within the open drawer. **Close navigation**, Escape, or the backdrop returns to the game; focus returns to the opening control. If activity content cannot load, use **Try loading activities again** or **Return to game**. Opening the drawer does not change the selected activity, spend resources or alter your save.

### W82.1 Sanctuary and individual companion records

Search, filter or sort the Sanctuary portrait gallery, then choose a companion to inspect it. Browsing remains limited to 24 cards per page. Choose **View [name] companion record** to open the larger individual dossier. Existing favourite, name, growth, training, talents, family, behaviour, bonds, history and retirement controls retain their normal rules.

Companions with the same species or name remain separate owned individuals. The selected record shows its **Individual ID**; renaming one companion does not rename another or change family relationships. Close the record or press Escape to return to its opening control. Mission and habitat views remain available.

### W82.1 DNA Lab dossiers and artwork

Choose one of the six existing hybrid blueprints in **DNA Lab** to see its portrait, lineage, role, base stats, signature ability, source guardian and exact DNA/material requirements together. All six hybrids remain available: **Veilstalker, Tidefang, Ironhide, Bicephalon, Nightfall and Frostbane**. Requirements and progression locks come from the game catalog; the new artwork does not change costs, abilities or Bicephalon's Apex role.

Review your current DNA, Bones, Shards and unlock requirements before using the existing evolution control. Successful evolution still deducts the real costs and creates the actual hybrid. Selecting a blueprint or inspecting its artwork does not evolve it or spend anything.

Choose **View artwork** for a larger view of the selected blueprint. Use **Close artwork** or Escape to close it and return focus to the opener. Tab and Shift+Tab remain inside the artwork dialog. Account and battle dialogs take precedence, so navigation or artwork does not remain open behind them.

### W82.1 portrait coverage and encounters

| Painted portrait | Where it is used |
|---|---|
| Velociraptor | Existing Velociraptor species and owned companions |
| Triceratops | Existing Triceratops species and owned companions |
| Ankylosaurus | Existing Ankylosaurus species and owned companions |
| Veilstalker | Its hybrid blueprint, owned hybrid and matching mutant encounter |
| Tidefang | Its hybrid blueprint, owned hybrid and matching mutant encounter |
| Ironhide | Its hybrid blueprint, owned hybrid and matching mutant encounter |
| Bicephalon | Its hybrid blueprint, owned hybrid and matching mutant encounter |

**Nightfall and Frostbane retain their existing composite artwork.** The selected Expedition encounter uses the correct creature or mutant identity, alongside its existing briefing, loot and active-pack controls. Matching mutant battle portraits use the same identity. Artwork is presentation only; it does not change enemy strength, combat, loot, recruitment or progression.

If a portrait fails to load, the companion or blueprint remains identifiable and its existing controls stay available. Existing saves, earned records, named companions, equipment and resources remain intact. This UI pass retains W82's **save format 34** and makes no World/Desktop changes.

## Newer Web Preview features: W73–W75 — Discoveries, Relic Hunts & Season Zero (verified W80 Web release)

### W73 — Find, review and complete regional discoveries

1. In the *combined cloud Web game*, open **Expedition Operations → Discoveries & Relics → World Events**. Choose an unlocked region, eligible crew and kit using **Operations**, then return to the discovery board. This is a server-calendar feature; the old static-only game preview cannot provide the endpoint.
2. Each of the **20 regions** has one seeded discovery in a **six-hour UTC window**: **Lost Survey** (Survey/clear weather), **Predator Migration** (Hunt/Predator Density), or **Exposed Ruins** (Recover/optional biome adaptation). The board refreshes from the server, not the computer clock; a calendar preview expires after one minute.
3. Inspect **three actual encounters**, the final threat, frozen Bones potential, Herbs/Stone cost and any W72 biome counter. The final confirmation rechecks the server calendar, route, crew, resources and current save. A changed or expired review **spends nothing**.
4. **Dispatch** freezes the real battle and resource terms and deducts only the reviewed supplies. Win **all three** encounters and **extract** to record discovery evidence once for that region/window. Partial/interrupted runs still pay ordinary cleared cargo but **not** discovery, relic-clue or season evidence. Unsuccessful attempts may retry during the window.
5. Window expiry prevents *new dispatches*, not completion or extraction of a held run. Already earned cargo and credit remain safe. This is separate from ordinary expeditions and previous weekend events.

### W74 — Track and claim three collection relics

From **Discoveries & Relics → Relic Hunts**, choose an eligible chain before the discovery you want to count. Each **fully cleared and extracted** matching discovery supplies the *next ordered clue*, not all clues at once.

| Permanent collection relic | Three ordered discoveries | Explicit one-time claim |
| --- | --- | --- |
| **Wayfinder Compass** | Lost Survey → Exposed Ruins → Predator Migration | 500 Bones, 2 Prime Essence, 1 Shard |
| **Guardian Seal** | Predator Migration → Lost Survey → Exposed Ruins | 650 Bones, 3 Prime Essence, 1 Shard |
| **Firstlight Tablet** | Exposed Ruins → Predator Migration → Lost Survey | 800 Bones, 4 Prime Essence, 2 Shards |

Find the next needed discovery in an available region or later window. After three clues, review and **claim** the reward explicitly. Without a selected chain, a successful discovery still records normal evidence but does not invent relic progress. Already claimed relics cannot pay twice. These are **permanent collection records**, *not* equippable weapons, tradeable assets or replacements for existing crafted relics.

### W75 — Season Zero is NOT running

A single **28-day** pilot exists but **has no scheduled start**. Until an operator explicitly sets a valid UTC start on the combined game service, there is nothing to enroll in; visiting the board grants nothing. If a season is later scheduled, the board shows the Queensland-local start/end and free opt-in. Only full discoveries dispatched *after enrollment and inside the season window* count; each adds one point on extraction, up to **18**. Qualified held runs may finish after the end date. Ordinary/partial expeditions do not earn points.

| Points | Permanent season record | Explicit one-time reward |
| --- | --- | --- |
| 3 | Trail Seeker | 200 Bones, 1 Shard |
| 9 | Discovery Keeper | 600 Bones, 2 Prime Essence, 2 Shards |
| 18 | Season Zero Pathfinder | 1,500 Bones, 5 Prime Essence, 3 Shards |

Eligible earned tiers remain claimable after closing. There is **no progression reset**, generic season rotation, ranked cash economy or automatic enrollment. Season Zero's implementation should not be confused with an announced start.

## Newer Web Preview features: W76–W80 — Community Foundations (enabled with W80.1)

**Getting started:** Sign in to your Primalbound Web account, open **Community** and choose a privacy level in **My Profile** before posting or joining social activities. The profile begins Private: changing it to Unlisted or Public is optional. Use the pack invitation flow to join a clan; only eligible members can start or contribute to co-op expeditions. Owner-approved moderation setup enables the W76–W80 screens; missing or invalid moderator usernames fail safely and do not authorize the wrong account. Community XP, clan materials and credit are server-managed, separate from solo Bones/gear and from World/Desktop.

### W76 — Privacy-first explorer profiles

**Community → My Profile** starts **Private**. An existing signed-in Primalbound account can choose Private, **Unlisted** (opaque share link only) or **Public** (directory/feed), and review a display name, optional biography and selected shared fields. Only selected summaries are derived from the stored cloud save; the full save, account identifiers, equipment IDs and credentials are not published. Returning to Private revokes an old share link and hides associated posts. Solo-save records are labelled distinctly from verified server-run co-op honours. Avoid personal contact details in public text.

### W77 — Player packs and invitations

A signed-in account may join **one** pack of up to **24 members** via targeted seven-day invitations. A pack uses a unique **2–6 character alphanumeric tag** and has an owner, officers and members. Rosters stay private even when a pack opts into listings. The owner controls officer roles, ownership transfers, removals and dissolution. Officers can invite regular members and manage eligible expeditions/objective claims, but cannot administer owners or other officers. Expired/revoked invites and stale membership slots cannot be reused.

### W78 — Asynchronous co-op expeditions

An eligible pack owner/officer starts one of **Ironroot Relay, Delta Rescue or Rift Survey**, limited to **one pack launch per UTC day**, with at least two members. Entry is open 24 hours. Four successful assignments by **at least two different participants** complete a run, with at most two contributions per person and six attempts total; an already-started assignment can finish within its 20-minute deadline.

Choose a standardized **Balanced**, **Guardian** or **Scout** expedition role. Server-resolved **Guard vs Charge**, **Scout vs Ambush** and **Assault vs Exposed** counters determine outcomes. This **does not** import a solo creature's attack/health/equipment or spend solo items. The server, not browser-supplied wins or currencies, records verified permanent Pathfinder honours (one per route) on completion.

### W79 — Weekly objectives and listings

Weekly boundaries are **Monday 00:00 UTC**. Server-verified assignments award 10 pack points, expedition completions award 30, and the three explicitly claimed objectives award another 30 each: complete a co-op expedition; finish six assignments; involve three explorers. Points credit to the launch week even when eligible work ends later. Only opted-in/listed packs appear in rankings; solo-save claims and balances do not count. Repeat claims cannot duplicate points.

### W80 — Moderated community showcases

An explorer with a **Public profile** may explicitly review and share up to **five cards per UTC day**: companions, saved builds, collected relics or verified co-op achievements. Cloud-sourced solo-save achievements are labelled separately from server-earned honours. Authors can delete posts; signed-in people may block or privately report content. Reports do not automatically take it down. Only configured moderators may hide, restore or dismiss reports and inspect an audit history. This implementation does **not** include private messaging, open chat, user-uploaded images or a marketplace.

## Newer Web Preview features: Shared Dungeons & Clan Lodge — ENABLED WITH W80.1

The separate server-owned cooperative loop is under **Community → Shared Dungeons & Lodge** for signed-in eligible pack members. Register a named creature from the latest cloud account save, but its dungeon experience, gear and strength come from **server-side co-op records**, not imported editable solo stats. Changing the registered creature does not wipe earned co-op experience or alter a solo-save revision.

**Prepare Ironroot Depths:** A pack party of **two or three** players joins a shared lobby; each participant explicitly chooses offline behaviour and 0–2 personal rations/tonics. The leader/officer begins only after everyone is ready and the server atomically rechecks provision balances. Reservations last 30 minutes; up to six prepared lobbies per UTC day and one active lobby/run per pack. A zero-provision run is allowed.

**Fight and recover:** All companions face the same **Rootbound Hunter → Ironroot Sentinel → Heartwood Guardian** sequence. Server time advances shared combat in **15-second rounds**, up to 40. **Guard** protects allies, **Scout** exposes enemies, **Recover** helps weak allies, and **Assault** deals damage. Each ration supplies +15 starting Health; a committed tonic heals 35 when below half. Offline catch-up occurs on an authenticated refresh/reopen, not by a promised always-on worker. A departed member loses control but keeps previously committed personal checkpoint rewards.

**Rewards and treasury:** Each cleared room grants committed participants **1 Ironroot timber, 1 Guardian stone and 1 co-op XP**. Full sheltered clear grants the pack **10 Clan Credits, 6 timber, 3 stone**; hazardous full clear grants **14 Credits, 8 timber, 3 stone**. Partial clears keep earned personal checkpoints but do not give full-clear treasury bonuses. All settlement effects are atomic and idempotent; overflow is protected. Co-op XP raises level at one level per six XP to level 10. None of these items or credits can be manufactured by importing a solo Web save.

**Vault and Lodge:** Treasury credits fund shared upgrades, not individual cash-out. Donate only *server-earned* items, never imported solo items. Ordinary members may withdraw at most **four** common supplies per UTC day; materials and facility purchases require the owner or explicitly appointed **quartermaster** (officer rank alone is insufficient). Vault starts at **24 stacks**, expands to **48/72/120** with Storehouse levels; excess automatic rewards wait in protected overflow. Workshop level one costs **10 Credits + 6 timber**, unlocking recipes: 2 rations for 1 timber + 1 stone; a tonic for 2 timber + 1 stone; personal Fang Charm for 3 timber + 2 stone (+2 Attack); personal Hide Wrap for 2 timber + 3 stone (+10 Health). Storehouse levels cost **20/40/80 Credits** plus **6/12/24 timber** respectively. Facilities and donated materials are clan property and not refundable on departure.

**Limits:** Community, shared dungeons and Clan Lodge were activated with configured moderation; role, membership, contribution and cooldown limits still apply. There is no real-money transfer, paid premium product, shared equipment loan market, World/Desktop integration or automatic clan-reward payout. The World/Desktop handbook remains independent.

---

**Previously verified Web Preview: W72.1 — Expedition Itineraries & Biome Adaptation (first W71.1–W72.1 candidate slice)**, successfully LIVE on **10 November 2026, 21:16 AEST** (11:16 UTC), commit [`a39af80e`](https://github.com/Goofylagaming/primalbound/blob/a39af80e476f8baf5cb8d703bb4393a63a29e75d/web/update-notes.json). The exact deployed build passed **1,654 Web tests (zero failures)**, met the startup bundle budget and attached **eight reviewed notes** to gameplay manifest SHA-256 `5fe5f7cbb597f1f090431dfa42d34fac42207a646b08bf1fc346780594fe962b`. W71.1 and W72.1 are two features in **one** LIVE candidate deployment, not separate public releases or completion of W71–W80.

**Save safety through W72.1:** Web save format remains **32** (unchanged from W70). Existing campaigns, older expeditions, held operations, eggs, creatures, balances, genetics, habitats, milestone claims and cloud recovery remain compatible. New optional biome terms are saved in the frozen operation record in raw/compact saves; original routes without a biome receipt retain their rules. A receipt is an integrity check, not proof of server-authoritative anti-cheat. Device/Account campaigns and World/Desktop schema-330 saves stay independent; do not import one game's save into the other.

---

## W71.1–W72.1 — Expedition Itineraries & Biome Adaptation (verified LIVE candidate)

This is the **first playable W71/W72 implementation**, not all of W71–W80. In **Primalbound Web**, open **Expedition Operations → Operations**. Existing normal expeditions remain available; the new tools let you compare routes and opt into biome hazards. These controls do **not** appear in the separate World/Desktop Windows playtest.

### W71.1 — Compare and prepare expedition itineraries

1. Pick your **region, eligible crew and supply kit**, then select **Compare generated routes**. The generated route cards use the existing seeded operation rules, not a separate rewards system.
2. Compare **Survey Trail** and **Recovery Trail** (three encounters each), **Deep Hunt** (five encounters, requiring **Logistics I** and using Predator Density), and an **Adapted Trail** (three encounters with an optional biome hazard). An unavailable card explains which research, crew or resources are missing.
3. Inspect the **actual encounter sequence, stage, final threat, potential Bones, fossil count, rare specimen chance and exact supply cost**. These are estimates conditional on successful clears, not reserved payouts; changing crew, resources or frontier can invalidate them.
4. Use **Prepare** on a desired card. This changes only your operation form's route/condition and clears an unrelated fossil target if necessary. It **does not** move crew, charge supplies, dispatch, create an expedition or award currency.
5. Review the final operation terms and choose **Dispatch Crew** deliberately. Dispatch applies normal current-state eligibility and payment checks, deducts supplies once, then freezes the actual expedition. Fight and return via the existing expedition flow; **only cleared cargo** is awarded once when you extract.

### W72.1 — Optional biome hazards, counters and costs

Choose **Route condition → Biome adaptation · optional hazard**, or **Compare generated routes → Prepare Adapted Trail** to prepare the same Explore operation. Across the existing 20 regions, an Adapted Trail applies one of these five regional hazards. Their modifiers are **additive to existing kit costs**, and are shown before you spend:

| Hazard | Added threat | Bones modifier | Extra Herbs / Stone | Crew role counter | Supply kit counter |
| --- | ---: | ---: | ---: | --- | --- |
| Dense Cover | +16% | +10% | 1 / 0 | Scout | Survey |
| Scorching Ground | +20% | +12% | 1 / 1 | Support | Ration |
| Flooded Trail | +18% | +10% | 0 / 1 | Tank | Survey |
| Unstable Footing | +18% | +12% | 0 / 1 | Tank | Full field |
| Rift Interference | +20% | +14% | 1 / 1 | Debuffer | Full field |

A matching **crew role** lowers the displayed hazard threat by **four percentage points**; the matching **supply kit** subtracts **another four percentage points**. Duplicate matching roles do not stack. Existing dinosaur-type modifiers and a Full field kit's separate 6% reduction continue to apply. Full field kits still require **Craftsmanship I**. No new crafting recipe, research tier or premium currency is introduced. Always read the displayed final encounter threat and exact resource quote rather than assuming the maximum counter reduction.

### Dispatch, battle, extraction and save recovery

**Dispatch Crew** freezes the selected route, counters, encounters, bonuses, supply kit and cargo. Later changes to a companion, supplies, research or frontier do not rewrite that held run. Battles, settlement and extraction validate those frozen terms; edited or inconsistent biome receipts/encounters/cargo cannot award fabricated rewards. Interrupted runs retain already earned cargo for a **one-time extraction**, but you cannot replay an interrupted encounter after reload. Retreat without clearing an encounter does not pay cargo.

The optional version-1 biome receipt persists in **unchanged Web save format 32** across raw/compact save export/import and supported cloud saves. Existing operations lacking the marker remain valid and do not turn into adapted routes. W70 Legacy, mastery and genetic effects continue to enter new expedition snapshots. Ordinary cloud saving guards against regressive or inconsistent records; keep a current backup before import/recovery and avoid overwriting newer progress from a stale tab. The biome checksum is an **integrity check**, not a server-authoritative anti-cheat system.

**Release boundary:** This LIVE candidate covers only W71.1 itinerary comparisons and W72.1 optional biome adaptation. It does not deliver mid-run route branching, all future weather/terrain systems, W73–W80 events or clan/co-op mechanics. The eight official player notes are retained as a separate release-archive record; all W70 and earlier patch notes and instructions remain historical.

---

## W70 — Legacy, Mastery & Bloodlines (bundled W66–W70, verified LIVE)

**Where to begin:** Open **Expedition Journal → Legacy & Collections** for the new account-wide milestone board and searchable species collection. The release adds five connected Web systems below. These are **Primalbound Web** systems; World/Desktop has not received an equivalent new Windows release.

### 1. Legacy points and permanent milestone rewards (W66 scope)

The new **Legacy & Collections** board shows 15 permanent milestones grouped around legacy achievements, species mastery, habitat stewardship, generations and collection progress. Open a milestone to read its exact target and claim status. Complete the requirement, then **claim its reward**. An earned milestone pays at most once per save; simply opening, searching or planning cannot grant repeat currency. The collection counts **distinct owned species**, not duplicate copies of a species; the six playable hybrids have their own collection target.

Up to **15 Legacy points** can be earned from the new progression and invested into capped **Attack**, **Health** or **Nursery Knowledge** tracks. Read the available-point count and effect preview before choosing a track and confirming. **Respec is free**: use it to redistribute already earned points, not to mint additional points or duplicate milestone rewards. Legacy and mastery bonuses feed the real combat calculations without rewriting each dinosaur's saved base stats or equipment.

### 2. Species mastery branches (W67 scope)

Open the species mastery controls for an owned eligible species. Mastery is **shared by all individual companions of that species**, rather than allocated independently per creature. Recorded eligible wins grant ranks at **10, 25, 50, 100 and 250**. Each rank grants one spendable point, up to five points earned per species.

Review the **nine nodes** across the **Predator**, **Warden** and **Adaptation** branches, and spend only available points on the intended nodes. The game shows node limits and current effects; do not assume every branch can be fully completed at once. A mastery respec keeps recorded species wins/ranks and allows a different allocation. Hybrids are not regular species-mastery progress. Existing campaign wins/progress are not reset merely by opening this screen.

### 3. Habitat care and new egg incubation (W68 scope)

Open **Sanctuary → Habitats** to review **Forest, Wetlands, Plains, Desert and Alpine** care. Each habitat can receive up to **three paid care levels**. Inspect the exact **Bones and Stone** quote, eligible occupants and projected effect before confirming an upgrade; viewing it is free. Changes in the save, available balance, assignments or a conflicting activity can invalidate a previous review.

Assign **three eligible, currently available reserve companions** to a cared-for habitat to activate its new-egg incubation benefit. Reserve status matters: active, away, retired or otherwise committed crew do not qualify as available residents. The reduction applies **only when a new egg is created** and the eligibility conditions are met. It does not shorten the completion timestamp of an egg that already exists, reset an assignment or change a stored breeding result. The existing cosmetic habitat decoration and resident rules still apply.

### 4. Recessive genetics and family planning (W69 scope)

Open an individual companion's sequencing tools in the **Hatchery/Genetics** workflow once it has at least **25% Growth**. **Sequencing is free** and records a stable per-companion genotype for **Keen Instinct** and **Deep Vitality**; it is not a paid random reroll. A founder may be dominant or a carrier. The same saved individual retains its alleles when the game or page reloads.

Before breeding, inspect the parents' dominant/carrier/expressed forecast. Two inherited recessive copies produce an **expressed** trait: **Keen Instinct +2% innate Attack** or **Deep Vitality +3% innate Health**. One copy means the offspring is a **carrier**, not an expressed bonus. The preview is an actual inheritance probability, **not** a guarantee. Unsequenced parents must not be treated as confirmed carriers.

Use the breeding adviser to compare eligible partners for a chosen **offspring species**, **gene target/copies** and optional **recessive trait**. The adviser ranks potential matches and displays the current breeding requirements without creating an egg or charging resources. Commit a real Hatchery breeding review only after checking parent eligibility, cost, incubation time and expected outcomes. The child's genotype is fixed when the egg is created: hatching, reloading, moving the egg or opening a new preview cannot reroll it. Pre-existing standard genes and mutation inheritance remain part of the result.

### 5. Collection milestones and protected claims (W70 scope)

Use **Legacy & Collections** to filter the species collection, locate gaps, and see which milestone claims are ready. The board includes progression for distinct species ownership, recorded Hatchery generations and hatches, decorated habitats, mastery ranks and other earned activities. A target that is only displayed as ready does not pay until it is explicitly claimed. Claim receipts are persisted to prevent repeat claims or rewards from duplicate/stale confirmations.

Reviewed investments and habitat purchases revalidate the latest save state before spending. They are blocked during conflicting active battles, affected crew assignments or a prepared Offline Journey; resolving those activities is safer than trying to bypass a disabled action. Read the reason shown and retry with a fresh review if your state changed. No action here silently equips new gear, converts World files or pays for random-chance purchases.

### W70 save and cloud compatibility

The verified W70 package uses **Web save format 32**. Existing older Web saves are upgraded in place under the normal compatibility/recovery rules; old account progress, existing eggs and their timestamps are preserved. Newly recorded individual genomes, paid habitat levels, milestone claims and related progress persist through Web save export/import and supported cloud backups. Ordinary cloud saving is designed to reject older-tab changes that would erase earned new progress. Keep a current backup before importing, avoid playing simultaneously in stale tabs, and use the explicit recovery tools rather than overwriting a newer campaign.

**Release identity:** W66, W67, W68, W69 and W70 here are feature-scope names inside **one** LIVE W70 release at `5ebfccaaad8d0751e16c1d1b61d1664836732999`; no separate W66–W69 deploys or World releases are implied. The 14 official patch notes are preserved verbatim in the release archive, alongside older milestones.

---

**Previously verified Web Preview: W65 — Difficulty Ladder**, successfully LIVE on **9 November 2026, 20:38 AEST** (10:38 UTC), commit [`c4a89d4a`](https://github.com/Goofylagaming/primalbound/blob/c4a89d4a28fec23e1686b035491414f6b0655f77/web/update-notes.json). Render's successful production build passed **1,458 Web tests (zero failures; zero skipped)**, generated `dist/build-manifest.json`, passed the unchanged startup bundle budget and attached **eight reviewed gameplay notes** to manifest SHA-256 `ff3d6bf61f0efb1371619a0dce6df94dfea36a4f7faf8b57085abf7caa8d3402`. W65 adds opt-in, sequential Veteran and Apex challenge tracks to Expedition → Difficulty Ladder without changing the existing Normal campaign.

**Previously verified: W64 — Gear Forge**, LIVE 9 November 2026 at 19:23 AEST, commit [`7cd7f1d5`](https://github.com/Goofylagaming/primalbound/blob/7cd7f1d52d1a452d889d6925d3f1b5e3c38e431e/web/update-notes.json), 1,373 Web tests, seven ordered notes, gameplay manifest `9839b909f2258a2594db4751c439da2d2ae57dc9219677d56fb227050449ac7b`. Its detailed upgrading, duplicate, slot reforging and salvage instructions remain below.

**Earlier verified:** W62 Automation 2.0 + W63.1 Boss Tactics shipped **together** (not two separate LIVE releases), commit [`ab01ecd3`](https://github.com/Goofylagaming/primalbound/blob/ab01ecd3aab3c87639fb54c2231e4be7e0e903b2/web/update-notes.json), LIVE 9 November 2026 at 18:19 AEST; 1,283 Web tests and eight reviewed notes matched manifest `cb4ab4c65022e482507adac79212272fe82c67ca350ad26576642c1a1444f71d`. Earlier W27.1–W61.2 instructions and the full historical release archive are preserved.

**Historical W65 save safety:** Web save format stayed **30** through W65. The optional version-1 Veteran/Apex progress record is saved on first ladder completion; old saves are compatible. Ordinary cloud saving blocks outdated tabs from silently discarding earned ladder progress; explicit archived-history recovery remains available. Web device/account and World/Desktop schema-330 saves are **different and never interchangeable**. Export a recovery copy before imports.

---

## W65 — Difficulty Ladder (verified LIVE)

## Open the ladder

Open **Expedition → Difficulty Ladder**. Normal is the existing campaign: its stage, completion rewards, sweeps and Auto Journey are unchanged. There is no reset or automatic difficulty increase.

Veteran and Apex are parallel, sequential challenge tracks using the campaign encounters. Each starts at stage 1. Clear the matching stage in Normal before entering Veteran; clear it in Veteran before entering Apex. Clear each track in order. Returning players keep all Normal clears and can immediately begin Veteran stage 1; past Normal clears are not relabelled as Veteran victories.

| Track | Enemy Health | Enemy Attack | First-clear Bones / Prime |
| --- | --- | --- | --- |
| Normal | Unchanged | Unchanged | Existing campaign rules |
| Veteran | ×1.35 | ×1.20 | ×1.50 base encounter reward |
| Apex | ×1.80 | ×1.50 | ×2.50 base encounter reward |

Enemy multipliers stack with the existing encounter's boss/tier difficulty. Individual stats are rounded by the existing battle engine, and the preview shows the actual resulting numbers. Bones are rounded down; Prime is rounded up. No minimum Prime is invented where the base reward is zero.

## Review and fight

Select Veteran or Apex, use **Next Veteran/Apex stage**, or enter a previously cleared stage number. The panel shows the enemy, actual Health and Attack compared with Normal, your pack's starting stats, and the exact reward. Boss tactics retain their existing signatures and affinity information. Starting stats are not a victory prediction.

Choose **Review Veteran/Apex battle**, inspect the stage and pack, and explicitly confirm. Previewing, cancelling and changing the selected track spend nothing and do not start combat. A changed pack, gear, growth or ladder record invalidates the review. Wallet-only accrual is preserved. There is no entry cost or stamina charge.

The battle uses the current available formation and equipment. Existing battles, prepared Offline Journeys and affected mission, operation, dungeon, Ancient Hunt or Rift crews block entry. Normal fights and other activities do not silently become harder.

## Progress and rewards

A first victory advances only the selected ladder by one stage and awards the displayed Bones and Prime once. It does not advance Normal, award Normal first-clear bonuses, gear, DNA, Shards, daily/weekly battle credit or a second campaign win. The reward panel shows only the actual committed ladder receipt. Duplicate or stale claims cannot award again.

Previously cleared ladder stages are **practice replays with zero rewards**. Defeat or the 120-round limit changes neither ladder progress nor currency. There is no automatic next fight; return to the ladder and review another attempt. Auto Journey, Offline Journey and sweeps remain Normal-only.

Each ladder ends at stage 10,000. Completed stages remain available for no-reward replay. Switching to Normal returns to the existing campaign without changing its selected difficulty, equipment or save data.

## Save compatibility

Ladder progress is a small optional version-1 record within existing Web save format 30, written on the first successful clear. Old saves remain valid and start with no Veteran/Apex clears. Device export/import, compact saves and cloud backups preserve the two progress counters. Invalid or unsupported ladder records are rejected rather than silently reset and re-rewarded. Battle attempts are not persisted: reloading during a fight abandons that attempt with no cost or reward.

Ordinary cloud saving rejects a missing or regressed ladder record after a first clear, protecting it from older browser tabs. Reload the current game and cloud save before continuing. Deliberate cloud-history recovery remains available through the existing explicit, archived recovery flow; this is not an automatic merge of two campaigns.

World/Desktop saves remain separate. This W65 chapter describes the W65 ladder only; W70's separately verified features and format-32 compatibility are documented above.
---

## W64 — Gear Forge (verified LIVE)

Open **Armoury → Gear Forge**. Select a mode, choose exact owned items, review the price and result, then confirm. Choosing an item, reviewing and cancelling never spend resources or change equipment. The forge does not start battles or enable automation. Web and World saves remain separate.

### Upgrade levels

Choose any valid item and a target level above its current level, up to level 10. The total cost is exactly the sum of existing single-level costs: for each current level L, 120 × L Bones and 3 × L Stone. Going from level 1 to level 5 costs 1,200 Bones and 30 Stone. No surcharge or discount is added. Locked or saved-build items may be upgraded; their identities and protections remain. The review shows individual item stats and, when worn, the wearer's equipment contribution. Those values are not a predicted win chance.

### Use duplicate

Choose a set piece below level 10, then the exact spare to consume. The spare must be level 1, the same set, tier and equipment slot, unlocked, unequipped and absent from saved equipment builds. Clear the set tier's unlock stage first. The target gains one level at the normal Bones cost, without spending Stone. The spare is permanently removed only after acknowledgement and confirmation. The target UID and obtained date are preserved.

### Reforge set slot

An unused level-one set piece can be converted to another slot in the **same set and tier**. The outcome is chosen, not random. Reforging costs **600 Bones and 15 Stone per tier**: for example, a Tier 2 piece costs 1,200 Bones and 30 Stone. The relevant unlock stage must already be cleared. A Tier 2 piece cannot become Tier 3 or change sets.

The item retains its UID, obtained date and level 1, and occupies the same inventory space. Upgraded gear, standard non-set equipment and Ancient relics cannot be reforged. Locked, worn and saved-build pieces are blocked. This does not add affixes, random rerolls, paid chance rewards or a new save schema.

### Salvage spares

Select exact items, review their individual identities and the combined returns, acknowledge permanent consumption and confirm. Returns use the existing rarity/level salvage values. Quick selection includes only eligible level-one Common gear; selecting upgraded or higher-rarity items must be deliberate. Search and paging do not clear selections; the selected count includes all pages.

Equipped, locked and saved-build items are protected, including in the existing Bulk breakdown and duplicate-upgrade tools. To consume an item referenced by a saved build, replace or remove that saved preset first. Merely selecting or removing a preset never deletes equipment.

### Safety and save compatibility

The new forge rechecks the current state when committing. Missing, upgraded, newly protected or otherwise changed selected items invalidate the old review. Resource earnings do not invalidate a review and are not overwritten, but insufficient funds abort the entire action. No partial upgrades, partial salvage or duplicate rewards occur on a rejected action.

Close current/preparing battles and resolve or cancel prepared Offline Journeys first. Upgrading worn gear is blocked when its wearer belongs to an affected mission, operation, dungeon, Ancient Hunt or Rift assignment. Unrelated reserve work remains intact. Cancel returns without changes; Escape also cancels the focused review. Desktop and narrow mobile controls have the same confirmation rules.

No account API, campaign rewards, boss balance, Web save-version bump or World-save conversion is introduced. Existing presets and item identities remain compatible. These W64 gameplay instructions were verified against LIVE Web commit `7cd7f1d52d1a452d889d6925d3f1b5e3c38e431e` and its reviewed build notes.

---

## W62 Automation 2.0 + W63.1 Boss Tactics (bundled in one verified LIVE release)

This batch extends W61.2; Web save format remains 30. World/Desktop stays separate.

## W62 — profiles, limits and reliable continuation

Open **Expedition → Journey settings → Auto Journey 2.0**.

Choose a profile and read its preview, then select **Apply Journey profile**. Merely selecting a profile changes nothing. Applying one changes only the documented safety rules: it does not start a fight, turn on Auto Advance, move companions/equipment, spend Bones, change the target stage, or enable paid Growth.

| Profile | Mode | Power margin | Health stop | Stamina stop | Gear storage | Fight limit | Stops before bosses / tiers |
|---|---|---:|---:|---:|---:|---:|---|
| Safe | Cautious | 25% | 60% | 20 | 90% | 10 | Both |
| Balanced | Cautious | 10% | 30% | 10 | 90% | 20 | Tiers |
| Aggressive | Continuous | Off | Off | Off | 90% | 50 | Neither |
| Boss checkpoint | Continuous | Off | 30% | 10 | 90% | 20 | Both |
| Short session | Cautious | Normal cautious gate | 30% | 10 | 90% | 5 | Tiers |
| Gear care | Cautious | 15% | 50% | 20 | 75% | 10 | Tiers |

A custom edit is shown as **Custom** when it no longer matches a profile. The optional target stage is independent of profile matching.

**Stop after clearing stage** is an inclusive global stage from 1–10,000: target 250 allows the target fight but does not automatically enter 251. Zero disables it. Manually starting another battle is explicit player action; a prepared Offline Journey cannot begin beyond an already-cleared target.

**Maximum fights per Journey** includes the fight you start manually. A limit of five means no sixth automatic battle. The live counter belongs to that battle chain, not your permanent save; a new manual start begins a new chain. Offline runs start their own counter and retain the existing 20-fight/time ceiling. Zero removes only this additional limit.

**Required power margin** is strict: with a 25% margin, Pack Power must be greater than 1.25 times the next threat. It also applies to Continuous mode when nonzero. It is not a win prediction. Cautious with zero still requires Pack Power above threat; Continuous with zero has no power gate.

Health and stamina stops are inclusive: at or below the chosen value stops continuation. Health checks the surviving pack after a victory; this is not automatic healing. Campaign battles do not spend stamina, so the stamina rule preserves a chosen reserve for other activities. Gear storage thresholds count newly awarded drops, and zero uses the previous 90% default. No automatic salvage or item deletion is introduced.

The result screen explains why progression stopped. Before a delayed automatic fight launches, the game rechecks current Auto Advance settings, target, limit, Health, stamina, storage, power, frontier and crew. Cancelling or replacing the battle during loading cannot resurrect it. Manual battles also require prepared offline work to be resolved or cancelled first.

**Saved Journey setup** continues using the existing single Journey loadout. It now includes the optional limits. Old loadouts remain valid and clear newer limits they never recorded. Applying one is blocked for prepared Offline Journeys or affected frozen assignments. Equipment-only and combined Battlecraft gear builds are separate systems and are unchanged.

**Offline Journey** uses the same post-victory decisions and provides the actual stop reason after settlement. Existing prepared runs without new limits keep the legacy fingerprint. Prepared rules are locked in the UI; changing combat-relevant data elsewhere still causes the existing fingerprint check to reject settlement rather than silently using different terms. Cancelling does not award fights. A settled run cannot be claimed again.

**Auto Equip and paid Auto Growth** remain separate opt-ins under the expandable automation section. Profiles do not modify them. There are no new automatic purchases, potions, salvage rules, repeat-farming rewards or Rift automation in this batch.

## W63.1 — boss tactics and phase tracking

Select an Elite or boss on **Expedition → Route & encounter**, then open **Boss tactics & phase plan**. It shows the signature schedule, the existing phase thresholds, preparation advice and applicable Bleed/Poison affinity multipliers.

During a boss battle the same briefing includes the current phase and rounds until the next scheduled signature. A countdown is not a guaranteed hit: stun or defeating the enemy can prevent the strike. The phase helper is shared with the combat engine, with regression coverage at exact boundaries; this release does not rebalance attacks or create new boss encounters.

Ordinary boss enrage begins at or below 40% enemy Health. Apex bosses enter Ascended at or below 60%, then Enraged at or below 25%. The displayed attack multipliers precede mitigation and other encounter effects. A boss killed before a transition retains its last actual phase; finished fights have no upcoming strike.

Campaign practice remains free. Viewing a briefing starts no fight and changes no save.

---

## W61.2 — Buildcraft Comparisons: review starting combat stats before switching (verified LIVE)

1. Open **Armoury → Saved equipment builds → Manage equipment loadouts**. Choose an existing saved slot, then **Review gear + battle party**. The review loads a **current build vs saved build** comparison on demand; merely opening it does not apply gear, change formation or consume resources.
2. Read the **starting Attack** and **starting Health** totals shown for **Before (current)** and **After (saved)**. Signed positive/negative changes describe the difference between these builds according to the **existing campaign battle engine**. They are not generic sums of equipment numbers or a guaranteed battle result.
3. Inspect the **current and saved teams and their Frontline/Centre/Rear formation effects**. Expand each side to check its **companions, abilities, behaviours and active equipment-set bonuses**. Conditional effects are listed separately rather than falsely included in starting stat totals.
4. **Do not treat this read-only preview as a win prediction.** It does not forecast the outcome of fights or preview a crew already frozen into an Ancient Rift or expedition activity. An encounter may still apply conditional effects after battle starts.
5. If the comparison download **fails or is unavailable**, the existing equipment review and **Cancel** controls remain usable: no live battle state or saved preset is modified by the failed preview. You can cancel and retry after restoring connectivity; do not confirm a combined switch unless you have inspected the build you intend to apply.
6. Once ready, choose **Confirm gear and battle-party switch** to activate the saved gear, owned companions and formation together. W61.1's atomic validation still blocks incomplete switches when gear is missing, used outside the saved crew, or an affected mission, Offline Journey, battle or Rift crew is locked. **Review applying loadout** remains the separate **gear-only** option and does not switch the active party.

**Save and recovery compatibility (W61.2):** The verified release makes **no Web save-format change** (still **format 30**), currency-cost change, combat balance change or account API change. Your existing five named equipment presets, gear-only option and assignment safeguards remain compatible. Device and Account campaigns are separate: export a Web recovery copy before risky imports or account switches, never treat a comparison as a save backup, and **never import World/Desktop schema-330 saves into Web**.

---

## W61.1 — Buildcraft Foundations: saved gear and battle-party activation (verified LIVE)

Use **Armoury → Saved equipment builds → Manage equipment loadouts**. The five existing named slots remember the exact equipment of **one to three owned companions** and their **Frontline, Centre, Rear** order. You can rename a slot (up to 24 characters), or select another slot; merely selecting, saving or removing a preset never switches your active party or moves worn gear. Existing equipment builds continue working without recreation.

1. Arrange the current companions and gear as you want them saved. Open **Manage equipment loadouts**, choose a slot and name, then select **Review saving displayed gear → Confirm saving equipment loadout**. Saving records that crew and its currently equipped item identities, without spending Bones or creating equipment.
2. To **equip the saved items without changing party membership or formation**, choose the saved slot and **Review applying loadout**. Inspect the before/after item levels, Equipment Attack, Health and set effects for each affected companion; confirm only when correct.
3. To **switch the battle crew, Frontline/Centre/Rear formation and their equipment together**, choose **Review gear + battle party**. Read the **Before** and **After** formation and each companion's gear/stat comparison; in **W61.2**, also inspect the new on-demand starting Attack/Health comparison and its expanded team/set-bonus details. Then select **Confirm gear and battle-party switch**. This is one reviewed change; it does not apply one half of the build if the other half cannot proceed.
4. **Empty saved equipment slots** remove worn items from those equipment positions when applied; they do **not** destroy the items. Gear remains linked to its exact owned item, including when that item is upgraded. **Lock gear separately** if you want to protect an item from breakdown.
5. To clear just a named preset, choose **Review removing loadout** and confirm. The slot is forgotten without deleting gear or changing equipment already worn.

**Why an activation may be blocked:** An active/preparing battle, missing gear, unowned or retired companion, a saved item currently worn by someone **outside** that build, or a changed live loadout stops the entire change. Resolve or cancel a **prepared Offline Journey** first. Finish/collect an affected **Sanctuary Mission, Expedition Operation, Dungeon or Ancient Hunt**, or bank/finish an Ancient Rift run using that crew. An unrelated Rift crew is not switched. If a companion, item, battle or formation changes while the confirmation screen is open, review again; the result reports what actually committed, never a false success. Cancelling the review is safe, including with **Escape**. The mobile selectors have larger, clearer text.

**What does not change:** A gear-only apply keeps the existing battle party; a combined activation intentionally updates its membership and order. Neither activation changes Talents, abilities, Auto Journey automation/stop rules, currency balances, campaign stages or other activities. **Web save format remains 30** (not a new migration); existing saved equipment presets are compatible. Keep Device and Account campaigns separate, export a recovery JSON before risky import/account operations, and do not import World/Desktop schema-330 save files into Web. W61.1 introduces no World mechanic or save conversion.

---

## Web W51–W60: Beyond the Rift (bundled in verified W60)

These feature increments are documented individually because they change how you play, but only their combined **W60** build has been independently verified LIVE. Start with the activity listed for each feature; opening a preview does not itself claim rewards, spend resources, or merge campaigns.

### W51 — Rift Route Choices

Open Ancient Rift and read the outcome on each route button before choosing. Battle, Elite and Guardian routes hold the shown Bones on victory. Rest restores your pack. Fossil routes hold 60 Bones plus 5 per depth, up to 180, without a fight. Event routes grant the shown Fury, Ward or Renewal perk without a fight. Fossil and Event routes leave current Health as it is.

### W52 — Rift Guardian Encounters

Every fifth Rift depth is a Guardian fight. The route preview identifies the upcoming Guardian, its signature and its Bleed or Poison affinity. Faultkeeper uses Faultline, Sunderer uses Sunder Break, and Packbreaker uses Packbreaker Cleave.

The result keeps the most recent warning and signature strike, including damage to your companions, plus the number of signature strikes recorded. A fight that ends early may have no signature strike.

### W53 — World Map Discoveries

Open **Expedition → World Map**, select a tier and region, then check Landmark discoveries. Clear 10 stages in the selected region to reveal its Survey Camp and open local Operations. At 25 clears, the Fossil Bed opens the record of an eligible local fossil target. You need a known local species and the usual targeted recovery requirements. Regions with an Ancient Hunt reveal its trail after all 50 stages are cleared.

The map tracks each tier separately from your saved campaign progress. Opening a landmark takes you to its activity review without starting a fight or spending supplies.

### W54 — Regional Expeditions

Select a revealed **Survey Camp** on the World Map to open its local Survey Camp Expedition. The route requires Logistics I and ten campaign clears in that region. You can also select it from the Operation type menu.

Review the crew, supply cost and cargo before dispatch. Clear two local encounters and extract to collect Bones and fossils and earn one regional standing point. A partial extraction pays only its cleared cargo.

### W55 — Hatchling Development

Before breeding, check the Hatchery outcome preview for the hatchling Attack schedule. Bred companions earn +2% innate Attack every 10% natural Growth, plus another +5% at 75% and +5% at 100%. The total caps at +30% and applies before flat gear Attack. Prime Growth does not raise this cap.

Open an individual companion record in Sanctuary to see its earned hatchling bonus. Existing hatchlings qualify based on their saved natural Growth.

### W56 — Sanctuary Training Projects

Open an individual companion record in Sanctuary. Set a natural Growth target and the number of gear slots you want to fill. Save the training project to track both targets. Saving another project replaces the previous one.

Choose **Practise with this companion** to open Campaign and Prime Trial practice with that individual selected as a solo practice pack. Retired or away companions cannot practise. Training Grounds practice leaves the live pack, equipment and campaign progress intact.

### W57 — Gear Sets and Upgrade Paths

Open Armoury → Set Field Guide and choose a companion and reward tier. Expand **Piece sources and upgrade paths** to see each slot, the tier clear requirement and a level-one fitting preview, including equipment stat changes and set effects. The source list shows the Mutant Guardians that can drop the set.

When you have an identical, unlocked and unequipped level-one spare, choose **Review upgrade with spare**. Confirm to consume that copy and pay the usual Bones in place of the Stone requirement. The target gains one gear level.

### W58 — Auto Journey Loadout Rules

In Expedition → Journey, set your Guardian, tier, stamina, gear storage and remaining pack Health stops. The Health stop checks the pack after a victory and pauses before the next automatic fight when remaining Health is at or below the threshold. Zero disables it.

Save Journey loadout captures the current formation, Auto Advance setting, mode and those stops. Apply it to restore them when the saved companions are available.

Prepare **Offline Journey** with Auto Advance enabled. Return and choose **Resolve offline fights** after one minute. The run attempts one frontier fight per elapsed minute, up to 20, and uses the live stop rules between fights. Changes to the frontier, pack setup or rules require cancelling and preparing again.

### W59 — Expedition Chronicle

Open the Journal overview or Expedition Profile to see your discovered landmarks, campaign Guardian clears and best settled Ancient Rift depth. The standout companion is the owned companion with the most recorded Guardian battles.

In Expedition Profile, tick the achievements you want to include in a shareable text card and copy its contents. Nothing is included until you select it. Selecting the standout companion includes its display name.

### W60 — Beyond the Rift

Start with **Expedition → World Map** to follow regional clues to Survey Camps, Fossil Beds and Ancient Hunt trails. Track discoveries and Guardian clears in the Journal or Expedition Profile. After Stage 10,000, open **Ancient Rift** and review each branch and upcoming Guardian before choosing.

Existing campaigns retain their progression and equipment. If you prepare an Offline Journey and return after a contract period ends, its victories still advance your campaign. The daily and weekly objectives only count fights completed within their own periods.

### W51–W60 — Web save and account compatibility

The successfully deployed W60 source still sets `SAVE_FORMAT_VERSION=30`; **W51–W60 introduce no new integer Web save-format migration** beyond W50. Keep independent **Device** and **Account** campaigns distinct; there is no automatic account merge or Web↔World migration. Older supported saves are validated before loading; a future-format save is rejected rather than downgraded. The existing format-backup mechanism preserves original pre-update device bytes on the first write after a supported format upgrade. Before importing or switching accounts, use the in-game export/recovery controls and retain a JSON backup and a verified cloud revision where applicable. W60's Offline Journey can progress the campaign, but only fights actually completed during the current daily/weekly contract window count toward that contract. Existing pack equipment, unlocks, Guardians, operations, fossils, hatchlings, and Rift progress remain tied to their correct Web campaign; the newly documented features do not imply invented retroactive rewards.

---

## Newer Web Preview features: W44–W50 (bundled in W50)

**Release verification:** The latest successful Render deployment on the Web Preview service used [commit `da4a7c1`](https://github.com/Goofylagaming/primalbound/blob/da4a7c159cfe7241cd2361290a39bf1cea758668/web/update-notes.json), completed on **9 November 2026 at 07:14 AEST** (8 November 21:14 UTC). Its build passed **1,063 tests with zero failures**, generated `dist/build-manifest.json`, and attached the reviewed **28-note W50 gameplay manifest** after a SHA-256 equality check. The historical release archive retains W27.1 through W43 and the earlier full guide below. W44–W49 here are feature increments **bundled in W50**, not unverified standalone deployments. These instructions apply to **Primalbound Web**, never to the separate Godot World/Desktop game.

### W44 — Weekend event calendar and changing expedition rewards

1. Open **Expedition → Event Calendar** to review the active and upcoming event. The calendar uses **AEST year-round**, with events beginning **Saturday at midnight** and ending **Monday at midnight** on that clock. The event named on the calendar—not the current weekday alone—determines whether a bonus applies.
2. During **Supply Weekend**, dispatch a **Sanctuary Mission** while its boosted preview is active. Its **Bones, herbs and stones** are doubled after crew/mastery bonuses, and those dispatch terms remain locked even if you collect after the event ends. If the event expires while the review is open, review the mission again **before dispatch**.
3. **Homestead gathering** cycles that finish during Supply Weekend yield double resources, including qualifying offline cycles. The existing **eight-hour offline limit** still applies; skill XP and unrelated rewards are not silently multiplied. Collection after the event does not remove a correctly earned bonus.
4. During **Fossil Spotlight**, open **Operations → Targeted Fossil Recovery** and review a route. Eligible nodes may gain up to **10 percentage points** of rare-find chance, but never exceed the existing **42% cap**. The reviewed chances are locked on dispatch; re-review when a bonus expires before dispatch.
5. During **Species Spotlight**, put the featured species into the pack and win a **new campaign stage** with at least one of that species **still standing**. Eligible clears earn **25% more base Bones, rounded down**. Practice, replays and sweeps do not substitute for a new clear.
6. **Regional Invasion** and **Special Operation** weekends unlock tougher three-node **Hunt** or **Escort** routes in regions you have reached. Review threat and Bones cargo in **Operations → Route condition**. Dispatch while active; the run can finish after the calendar window closes. A **Guardian Outbreak** Hunt ends with a Guardian: clear all **three** nodes and extract for a **one-time 500 Bones bonus per campaign**, rather than expecting it on repeat or partial extracts.

### W45 — Expedition World Map and regional shortcuts

1. Open **Expedition → World Map** and use the tier selector to browse **20 regions**. Select a region to inspect its stage range, completed stages, current frontier marker and region unlock requirements.
2. For unlocked regions, inspect **local species discoveries**, outstanding fossil/species finds, **Regional Outlooks** and research progress. Locked regions display the stage required; the map does not bypass progression or award finds automatically.
3. From a selected region, open its campaign route or jump to **Operations, Fossil Archive, Regional Outlooks, Ancient Hunts** or **Outpost Research**. Named local Ancient Hunts open their normal prerequisites; eligible fossil targets appear only for known regional species and when the targeted recovery requirements have been met.

### W46 — Species Mastery and cosmetic Codex milestones

1. In **Creature Codex**, select a **natural species** and inspect its individual Species Mastery record. Each **played campaign victory** counts once for every participating natural species, even if multiple companions of that species took part or one fell during combat.
2. Played replay battles may count as played victories. **Sweeps, practice runs and previously completed historical fights do not retroactively grant mastery**. Mastery progress is not a new raw-stat training or purchased power multiplier.
3. Progress through cosmetic title/border milestones at **10, 25, 50, 100 and 250 victories**. At **50**, the Codex portrait gains a **gold frame**; at **250**, it gains a **Legend emblem** and enhanced frame. Verify the record in Codex after a qualifying battle.

### W47 — Five cosmetic Sanctuary habitats

1. Open **Sanctuary → Habitats**, then **Unassigned** or a specific habitat. Choose an available reserve companion and assign it to **Forest, Wetlands, Plains, Desert** or **Alpine**, or return it to **Unassigned**. Favourites appear first; the roster includes relevant **Prime, Hybrid and generation** labels.
2. Choose **View family** for a bred companion to jump to its Hatchery family record. Related residents sharing a habitat appear together in family groups; siblings may group even if a parent is away.
3. A habitat assignment is **cosmetic**, and does not add combat stats, new owned slots or new species. Assign **three available reserve residents to the same habitat** to unlock its **permanent decoration**. The decoration stays unlocked if companions move away.
4. A companion's saved assignment persists when it leaves reserve for an active pack or mission, or is retired. It is shown as a resident again when it becomes an available reserve companion; do not assume a temporarily unavailable companion still counts toward the three-present unlock.

### W48 — Family trees, mutation forecasts and Breeding Projects

1. Open **Hatchery → Family records**; search by companion/species, or filter by **generation**. Select an individual to inspect its saved **grandparents, parents, children and siblings**. Select any recorded relative to navigate their tree. Renaming a companion does not break its identity or relationship; ineligible close relatives are shown as **unable to breed together**.
2. Under **Hatchery → Breeding pair**, select the two intended parents and compare species, diet, growth, generation and mutations before spending. Open **Mutation inheritance** to see per-mutation probabilities and stat effects plus the expected **Attack/Health ranges from inheritance alone**. The **gene-combination chance is separate** from those mutation outcomes; a forecast is not a guarantee of the next egg.
3. In **Breeding Project**, save a desired species and **two genes**. Check which owned hatchlings already match and the selected pair's **per-egg chance**, when available. Saving or clearing this planning record costs nothing and does **not** breed an egg, alter the chosen parents or award a mutation.
4. Eggs can display a **rare cosmetic pattern**. A parental pattern has a **25% inheritance chance** where applicable; if no pattern was inherited, a **4% discovery chance** may apply. The result belongs to the egg, persists on its hatchling, and grants **no combat bonus**. Review it in Hatchery rather than assuming it will transfer to World/Desktop.

### W49 — Expedition Profile, share codes and safe formation import

1. Open **Expedition Profile** from the Web navigation to review campaign progress, favourites, rarest companion, active pack power, Codex collection and selected earned trophies from the **Trophy Hall**.
2. Choose **Copy Pack share code** to export a build description containing species, formation, behaviours, talent ranks, equipment **templates** and Prime mastery. Codes omit companion names, unique item IDs and account data. Previewing or sharing a code does **not** send the owner's live save to another player.
3. Paste another code and choose **Preview shared pack** first. Then select **Review formation import** to see which of **your already-owned and available** companions would fill each role. Confirming changes the **formation only**; it does **not** overwrite the matched companions' existing gear, training, talents, behaviours or Prime mastery, create companions or bypass availability rules.
4. In **Training Grounds**, paste a code in **Shared pack code** and choose **Compare current + shared pack**. Both builds fight the **same 20 practice samples**. Shared simulations use eligible matched companions, imported build behaviours/talents and **level-one copies** of equipment templates; Prime mastery is applied for Prime Trial practice. Practice changes neither campaign progression nor real inventory. Treat results as comparisons, not reward claims.

### W50 — Ancient Rift beyond Stage 10,000

1. **Clear all 10,000 Web campaign stages** to unlock **Ancient Rift** in the main navigation. Before entry, bring **three available companions**, review their equipment and formation and deliberately start the Rift run. The selected formation and equipment are **frozen for that run**; it is not an open-ended World/Desktop map.
2. At each **depth**, choose a **branching route**. **Battle** and **Elite** routes fight for held **Bones**; **Rest** restores the pack, while **Fossil** and **Event** routes provide smaller Bones cargo. A **Guardian** appears at **every fifth depth**. Difficulty grows with depth, with additional Elite/Guardian pressure.
3. The Rift uses Web campaign combat, but the party's **remaining Health carries between encounters** until a Rest route or another recovery effect restores it. After a victory, select a **temporary Fury, Ward or Renewal perk**; these are for the current run, not permanent companion training.
4. A run **saves after route and perk choices**. Return to **Ancient Rift** to resume after a reload rather than starting over by assumption. **Bank** the Bones you currently hold to settle safely; **defeat returns half**. Review the outcome before leaving, because a settled run updates weekly depth records.
5. A settled run begun in the relevant week records its **deepest settled depth** for that week. Settle runs at depths **5, 15 and 30** to unlock the cosmetic **Rift Delver, Rift Vanguard and Rift Legend** titles. The **Expedition Profile** shows your best depth and highest earned title. Reaching a depth without settling is not equivalent to a recorded settled finish.

### W50 Web save and compatibility guidance (format 30)

- The exact deployed W50 source still defines **`SAVE_FORMAT_VERSION=30`** in [`web/src/saveVersion.js`](https://github.com/Goofylagaming/primalbound/blob/da4a7c159cfe7241cd2361290a39bf1cea758668/web/src/saveVersion.js). **W50 did not introduce a new integer save format** beyond W43's 30. The new Rift/Expedition, habitat, mastery, breeding and sharing data live in Web's own campaign/save system. Earlier format-29 and older migration histories remain documented in the W43-and-earlier chapters.
- Before replacing a campaign, importing a file or changing devices, export a **Device Save** and, for signed-in campaigns, confirm an independent **Cloud History** recovery copy. A saved Rift run or earned records are not a reason to merge distinct **Device** and **Account** campaigns. Keep them separate unless the game's explicit review and confirmation flow says otherwise.
- A build that encounters an **unsupported future save format must stop without overwriting progress**. Do not assume an older Web build can interpret every W50 feature just because it accepts the same integer format. Do not manually edit or invent migration fields. **No Web save transfers into World/Desktop's separate local profiles and schema-330 system.**
- This W50 section supplements, and does not replace, the historical **W27.1–W31.2** substantive how-to/backfill, W42 format-29 guidance, W43 format-30 recovery steps or earlier archived patch notes.

## Newer Web Preview features: W27.1–W43

**Earlier verified Web Preview W38.0** was LIVE on Render at deployed commit `cd879109f7be66d6d600a16d5ed01cecf16b1974` (27 October 2026, 19:09 AEST). The successful Render build ran **728 gameplay tests**, wrote `build-manifest.json` and attached exact-commit `web/update-notes.json` through the required `release-info.mjs` matching gameplay manifest SHA-256 `3b3a5cd8b470bed5f9aa9e7e4d804607f3b6c3092af76deb27df7f167df9b2bf`; source candidate notes also record 33 cloud tests. The merged batch included W37 companion features but **no separate LIVE W37 release**. These **Web-only** rules remain independent of World/Desktop. This section documents W27.1–W43 gameplay and save compatibility, not just patch notes.

### W43 — Combat, Auto Journey & Prime Ascent

**Verified LIVE Web-only release.** Render deployed [W43 at commit `0331298fecaee1f2a35b71769021deaa3a3512b7`](https://github.com/Goofylagaming/primalbound/blob/0331298fecaee1f2a35b71769021deaa3a3512b7/web/update-notes.json) on **8 November 2026 at 22:08 AEST**. Its successful build ran **1,042 gameplay tests with zero failures**, generated `dist/build-manifest.json`, and attached **32 exact-deployed-commit gameplay notes** after the mandatory gameplay-manifest match (SHA-256 `22acae1c0670038f317aba2a969785147ec593591b65ceddd74e7774ea931726`). This is a **Web release only**. The preceding W42 instructions and W27.1–W31.2 history below remain in force except where W43 explicitly changes the flow.

#### Read status damage, Guardian warnings and battle replays

1. **Watch the enemy status panel in combat.** **Bleed** and **Poison** each inflict damage at the start of the following **three rounds**; they can coexist. Applying the *same* effect again refreshes its duration, rather than stacking extra copies. The enemy panel shows remaining rounds and the combat log records the ticks.
2. **Use Armour Break to apply Vulnerable** for the next **two rounds**. While the timer lasts, the pack deals **15% more strike damage**; this is separate from existing Bleed or Poison ticks. Look for named Armour Break events in the log.
3. **Check enemy affinities before relying on status damage.** **Iron Carapace** and **Frost Howl** enemies are weak to Poison and resist Bleed; **Venom Flood** enemies are weak to Bleed and resist Poison. A weakness increases matching status damage by **50%**, while a resistance halves it. These rules affect those status effects, not every ordinary strike.
4. **Read Guardian warning countdowns rather than assuming a strike already happened.** Warnings appear ahead of a scheduled signature strike and continue to count down, even when the Guardian is stunned. The battle log identifies companions actually hit and their damage; skipped Stun attacks are explained. Results report the rounds fought and, depending on outcome, surviving companions or remaining enemy Health.
5. **Replay safely in Training Grounds or dungeon practice.** New practice replays distinguish a warning for an *upcoming* signature attack from a recorded strike, including its round, affected companions and damage. Older replay records still display when detailed timing or targets were never saved. A replay does not retroactively change the campaign or award combat rewards.

#### Configure and stop Auto Journey deliberately

1. Open **Expedition → Journey settings** before enabling Auto Journey. Choose whether to **pause before a campaign Guardian** and/or **stop at the end of an Expedition Tier** so you can manually review the next fight or tier. Both Cautious and Continuous journeys still end on defeat.
2. Set a **minimum stamina stop threshold**. Auto Journey stops when available stamina is **at or below** the chosen amount; use **0** to turn this rule off. Optionally stop when **gear storage reaches 90%**, including gear earned from the most recent win. Confirm the selected conditions before starting.
3. With Auto Journey enabled, optionally turn on **Auto Equip after frontier victories**. It preserves active set bonuses and does **not** take equipment from another companion. **Auto Growth** can give participating companions **1% training after a frontier victory** only when the entire proposed Bones spend leaves the **Bones reserve you set** intact; no partial purchase bypasses that limit.
4. If the next encounter cannot safely start (for example, a mutant Guardian requires additional gear slots), automation returns to **Continue Journey**. Clear the underlying obstacle and start the next encounter manually as needed; already-earned victories remain saved. Replaying a **cleared stage** does not start frontier automation.
5. On a **previously cleared stage**, choose **Plan a sweep queue**. Schedule up to **five batches**, each **2×, 5× or 10×**, and review the **combined stamina quote** before confirming. If a batch is blocked, the entire queue is cancelled **without spending stamina or granting rewards**. Do not confuse repeat sweeps with fresh frontier progression.

#### Review offline work without claiming anything automatically

1. Open **Homestead → Offline activity** to review pending gathering, completed Workshop orders, eggs ready to hatch and Sanctuary Missions ready to collect. Use the linked activity to actually collect or hatch; being listed as ready is **not itself a claim**.
2. When this browser has a recorded earlier visit, the report distinguishes work completed **between visits**. Inspect gathering cycles, earned skill XP, the **eight-hour gathering cap**, and Workshop batch counts **by recipe**. A missing earlier-visit record is not evidence that rewards were lost.
3. New on-demand loading of gathering tools, Workshop or training actions reduces startup work; it does **not** change the existing prices, locks, queue rules or entitlement to rewards.

#### Enter optional Prime Ascent and protect your rank records

1. Complete **all five original Prime Frontier trophies**, then open **Prime Forge → Ascent**. It offers **15 optional challenges**: **Initiate, Veteran and Apex** for each of the five Frontier families. This is *after* Frontier, not a new campaign stage or a World/Desktop feature.
2. Before free entry, review each companion's **identity, role, position, Attack and Health** in the formation preview. The chosen formation and encounter are **frozen** for that attempt. The entry screen flags gear on reserve companions and links to the **Armoury**, but equipment transfers remain **manual**.
3. Progress the fight **round by round**. The attempt saves between rounds so you can resume or leave without erasing earlier trophies. **Veteran** introduces the family's mutation; **Apex** increases attack pressure and speeds up signature cycles. Warnings remain visible through Stun, so examine the next scheduled strike before continuing.
4. The **first victory** at each rank earns its rank trophy. **Repeat victories** improve your **clear count, rounds and survivor records**, but grant **no additional currency or stat rewards**. Prime Growth's existing cap is unchanged; Ascent is not another Growth tier.

**W43 save compatibility — Web format 30:** The deployed [`web/src/saveVersion.js`](https://github.com/Goofylagaming/primalbound/blob/0331298fecaee1f2a35b71769021deaa3a3512b7/web/src/saveVersion.js) sets `SAVE_FORMAT_VERSION=30` (up from W42's historical format **29**). Existing Web campaigns and prior trophies remain preserved; invalid Ascent records are rejected rather than silently reset or turned into rewards. Keep a downloaded **Device Save** and, for signed-in progress, a confirmed **Cloud History** copy before replacing or importing progress. Do not open **format-30** Web saves with older Web builds: unsupported future formats must be rejected without overwriting data. Device and Account campaigns remain separate, and **Web saves cannot be imported into World/Desktop's independent local profile/schema-330 system**. W27.1–W31.2 migrations, older patch notes, earned activity and save-safety instructions remain preserved below.

### W42 — Connected Workspaces & Frontier Preparation

**Verified LIVE Web-only release.** The successful [W42 Render deployment at commit `b4254da2a8fc229523c60751a60d05fc60c4ba74`](https://github.com/Goofylagaming/primalbound/blob/b4254da2a8fc229523c60751a60d05fc60c4ba74/web/update-notes.json) finished on **30 October 2026 at 22:38 AEST**, with **995 passing gameplay tests** and release notes attached by the required matching gameplay manifest SHA-256 `b713490b6385785c25bdb91f0becfd0f7d221f293bba0f12898c75b41973208c`. This is one published **W42 combined release**, including work developed under earlier W41 candidates; do not treat unverified intermediate W41 builds as separately LIVE. Existing W27.1–W40.5 instructions below remain valid unless an updated screen or review flow is specifically described here.

#### Navigate the connected Web workspaces

1. **Choose the activity from the named navigation rail** (or open the **navigation drawer** on a phone). The connected forest-and-bronze workspace keeps a list or browser, the selected item's detail and the current action apart. Selecting a record normally **opens its details**; it does not spend, collect, dispatch or change your save. Large resource totals are abbreviated in the header; hover/focus or use their accessible labels for exact amounts. A wallet shortcut opens the corresponding **Resource Guide**.
2. **Crafting, Gathering and Homestead:** Choose a recipe collection, then review the selected recipe's unlocks, real material shortfalls, batch size and any pending orders before confirming. Queue limits, refunds and previous orders still apply. Gathering preview and worker are separate; plots have their own Homestead workspace, with **one worker**, partial saved cycles and the existing **eight-hour cap**. Select a facility to see current effects, next upgrades and missing ingredients; an upgrade review does not commit materials.
3. **Codex and companion workspaces:** In **Creature Codex**, use group filters/search and browse **24 species per page**; select a species for its full record. Search owned companion names to open the **exact individual**, not another animal of the same species. In **Sanctuary**, browse **24 owned companions per page**; use separate collection, pack and mission views, without bypassing deployment restrictions. **Growth** separates natural training, Prime progression and collection upgrades. **Armoury** separates inventory, saved loadouts, breakdown and **Set Field Guide**: select the exact owned item and review locks, current gear and any replacement before applying.
4. **Activities and records:** **Resource Guide** and **Expedition Journal** retain searches, tier filters, pagination and their real destinations. **Field Contracts** separates objectives and rewards; **Journey** and **Trophy Hall** show selected progress/showcases. **Dungeons** has tier categories, route search, current run and report; **Titan Hunts** separates challenges, mastery and results. **Field Operations** separates route planning, searchable crew and the run log; fossil planning and evidence link into Journal. **Training Grounds** separates setup, prior reports and replay: the existing **20-sample practice is free**, can be cancelled and cannot accept a stale report.
5. **Outpost, Expedition and account:** **Outpost** separates pack/expedition, supplies/recovery, records/rewards and services. A ready badge is **not collection**; select the actual reward and collect it. The **Train** shortcut opens the particular companion you clicked. **Expedition** separates route selection, Journey settings and tier caches, and retains recorded battle returns and manual held-cargo collection. Outpost and Expedition rest controls now use the same **AEST day** as their associated rewards. **Legacy & Saves** separates progress, contracts, backup, recovery and reset; reset confirmations and critical save warnings still appear.

#### Earn Pack Bonds, choose a behaviour or field focus

1. **Build shared ventures.** Companions earn **Pack Bonds** only through genuine **shared first campaign clears** and **fully collected** Operations, Dungeons and victorious Ancient Hunts. Pair records have **Familiar at 3**, **Trusted at 10** and **Bonded at 25** shared ventures. An active crew's **strongest eligible pair** adds **1, 2 or 3 percentage points**, respectively, to *rare specimens on ordinary Operations*, subject to the unchanged **42% total cap**. The bonus is frozen at dispatch. It adds **no combat stats or currency**, and does not change Challenge or Prime Territory rates; old activities never fabricate past Bonds. Find each companion's Bond history in its record's **Pack Bonds** workspace.
2. **Review a free behaviour for an available individual** in the companion record. **Instinctive** is the baseline; **Bold** both deals and takes **5% more damage**; **Watchful** both deals and takes **5% less**. **Nurturing** directs an **existing** heal to the ally missing the most Health; it does not create healing. Apply only when the companion is not locked into an open battle or a still-uncollected assignment. Saved/held crews keep their frozen choice.
3. **At 25% natural Growth**, a compatible role can choose a specialisation **in the same behaviour slot** (not an additional stacked perk). **Sentinel** takes **10% less Frontline damage** but deals **5% less**; **Finisher** deals **12% more** when the enemy is at **35% Health or lower**, but **5% less** above that threshold; **Triage** improves an existing heal by **15%** on an ally below half Health and reduces it by **10%** otherwise. None adds raw stats, a Growth-cap increase, revives or inheritance bonuses. Read the in-game role availability and preview before confirming.
4. **Or choose a role-compatible field focus** in that same slot at **25% natural Growth** (support, guard and hunter roles). **Herbalist** changes Mission cargo **+10% Herbs / −10% Stone**; **Excavator** gives **+10% Stone / −10% Bones**; **Quartermaster** gives **+10% Bones / −10% Herbs**. Calculations round down after crew bonuses. Each focus counts **once per crew** and grants **no combat modifier**. Review the whole cargo tradeoff before Mission dispatch; existing sent and held missions keep their original terms.

#### Organise companions, saved breeding pairs and safe actions

1. **Favourite up to 12 companions.** The same shortlist follows you across Sanctuary, individual records, Hatchery and Mission filters. It is an organisational marker only, with no statistics or breeding benefit.
2. **Retire or return a reserve companion for free** from its individual record. A retired animal keeps ownership, identity, equipment, Growth, talents and history, but cannot be deployed, practised, bred or assigned until returned. It frees **no Nursery capacity** and generates **no rewards**. Active/assigned companions and resting parents cannot be retired.
3. **Save up to three named breeding pairs** with the **specific two owned parents in their exact order**. A plan can retain temporarily unavailable or undergrown parents and costs nothing; it is not a breeding action. Open the pair in **Hatchery**, review its current genes, eligibility, resting state, Nursery slots, price and hatch terms, and then explicitly confirm. Changed, duplicate or invalid confirmations cannot spend again, create extra eggs or reroll offspring.
4. **Review hatching and naming after selecting the actual egg or child.** The newborn keeps one distinct birth identity even if a page loads/retries, and the existing weekly hatch contract is credited **once**. Recruitment and Mission starts also recheck available companions and resources before commitment; failed optional loading reports a retry rather than silently modifying the campaign. The Breeding, saved-pair, egg/gene, offspring and family views are separate workspaces.

#### Plan Growth and Frontier without spending

1. **Open Growth's Training Plans** for an owned companion. Compare current natural Growth, remaining **Bones**, possible Prime awakening **Essence** and funding gaps. This is a **read-only plan**; follow the existing Growth or awakening action to actually spend. It cannot bypass the companion's Growth, campaign or Prime Trial gates.
2. **Open Prime Forge → Preparation** to inspect the current campaign, Trial, team, Growth, equipment, hybrids, Research and route requirements. Review the remaining training, hybrid, research and supply budgets, then follow its links to the existing relevant screens. Simply viewing Preparation **never trains, equips, awakens, deploys, dispatches or claims**. Existing Frontier trophies remain completed even after changing companions or gear. Opening a Frontier battle from a cold/reloaded page now advances correctly.
3. **Prime Growth damage/Health explanations** now clarify that the relevant bonuses apply to **innate stats before flat equipment bonuses**. This is a clarification, **not a balance increase**: the existing **200% combined natural-plus-Prime Growth cap** remains.

#### Find backups and protect format-29 saves

1. Open **Legacy & Saves → Backups/Recovery**. Separate panels now show **previous saves, device copies and account copies**, with search and **24 copies per page**. Review the **exact** recovery copy and download it before deleting. If the copy changes after review, download it **again** before removal. Unavailable recovery storage must not be assumed to contain a valid prior save.
2. In **Account**, connection, downloads and selected cloud history are separate. Unsupported or future-format cloud revisions remain **downloadable**, but the unsafe **Restore** action is disabled. Pending import/restore locks, keyboard Escape and focus return remain active across dialogs; take warnings about changed saves, conflicts and version mismatches seriously.
3. The **Device Save** dialog exposes a current export and available local-account recovery, even during setup-pending access. A failed save-options download still offers current-save export. Continue to preserve **independent Device and Account campaigns** as documented in W40.5; there is no automatic account merge.

**Save compatibility:** Verified W42 uses **Web save format 29**. Upgrading preserves the **original device recovery bytes** and the **previous cloud revision**, while retaining existing equipment/inventory, crafting orders, eggs, missions/assignments, progression, currencies, owned companions, histories, earned trophies and previous W27–W40.5 mechanics. New Pack Bonds require real new shared activity and are **not backdated**. Export the Device Save JSON and a confirmed Cloud History revision before switching accounts or updating; do not import format-29 data into an older Web build, and **never import Web saves into World/Desktop** (its independent local profiles use schema 330). Source: [exact deployed W42 notes](https://github.com/Goofylagaming/primalbound/blob/b4254da2a8fc229523c60751a60d05fc60c4ba74/web/update-notes.json).

### W40.5 — Keep Device & Account Campaigns Separate

**Verified LIVE Web-only update.** Render deployed [W40.5 gameplay notes at commit `2dbeb7d21ab88e4c254c108f7c8cf709ddce1be4`](https://github.com/Goofylagaming/primalbound/blob/2dbeb7d21ab88e4c254c108f7c8cf709ddce1be4/web/update-notes.json) on **30 October 2026 at 12:27 AEST**. The successful build ran **823 tests**, generated `build-manifest.json` and attached the exact-commit player notes with gameplay manifest SHA-256 `dd1d5dec0fe90b807e467811a4c04c0c0311f308a94e113a05a5b89c85dfe11e`. W40.5 is an account/device campaign recovery fix, **not** new battle content.

1. **Recognise your two Web campaigns.** Your browser's **Device Save** is separate from the last campaign loaded for a signed-in **Player Account**. A lost or expired account session must not copy that account campaign over the original device campaign. Progress for different accounts remains separate rather than being automatically merged.
2. **Use an offline account copy deliberately.** When the **Player Account** sign-in panel offers **Load Local Account Copy**, check the displayed Stage and Bones, then select it only if you want that saved account campaign on this device. This does **not** sign in, change the cloud, upload progress or merge campaigns. Your current device campaign is kept as a recovery copy.
3. **Change accounts or load a cloud campaign safely.** Compare device and account progress before choosing the replacement. The game retains local account and device recovery copies before a cloud switch, a manual import or a previous-save restoration. A failed validation or insufficient browser storage blocks replacement; use **Legacy & Saves** to download JSON backups and resolve the warning instead of forcing the operation.
4. **Cancel safely; sign out only with a valid device save.** Cancelling a local recovery leaves both stored campaigns untouched. On sign-out, the latest separate device save is checked again; unreadable or newer data will prevent an unsafe switch and prompt you to review/reload it. Signing out never merges account progress into the device campaign.
5. **Keep independent backup copies.** Export the current Device Save and any confirmed Cloud History revision before experimenting. Cloud revisions, an account's local recovery copy and the independent device campaign are different safeguards and should not be treated as interchangeable.

**Save compatibility:** W40.5 keeps **Web format 23**. Existing companions, Bones, currencies, rewards, missions, progression and account ownership are unchanged; no extra rewards or retroactive campaign migration are implied. Do not load format-23 Web saves in older Web builds or import them into **World/Desktop** (which uses its own local profile schema).

### W40.4 — Fieldwork, Loadouts & Save Reliability

**This is one verified LIVE Web release containing the combined W39–W40.4 development work, not proof of separate published W39, W40.0, W40.1, W40.2 or W40.3 releases.** The verified Render Web Preview deploy is [commit `58d490df606de617a52736fc41a1be250693b887`](https://github.com/Goofylagaming/primalbound/blob/58d490df606de617a52736fc41a1be250693b887/web/update-notes.json), LIVE on **28 October 2026 at 07:25 AEST**. Its successful build attached these exact-commit gameplay notes against the required gameplay manifest SHA-256 `e87818bf0da5c6fa7ccef495dc09149ac09ee9a11d0004552fb4885356b45550`. These changes affect **Primalbound Web only**.

#### Earn regional standing and optional research

1. Open **Operations → Regional Outlooks → Regional research** for the selected one of **20 Web regions**. Earn standing by fully clearing and **extracting** an eligible route: a full **Survey** or **Recover** return grants **2 standing**, while another completed ordinary route grants **1**. Partial returns, failed routes and Challenge returns give **no standing**. Existing work is not back-credited.
2. Progress through **Field Scout, Regional Surveyor and Trailkeeper** using the region's actual standing, full Survey and Recover evidence, and (where required) full returns under **all four weather outlooks**. Rank and evidence belong to the specific region, not your whole account.
3. After **6 standing** plus both a full Survey and Recover, spend **5 Research Insight** to unlock that region's **Field Supply Permit**. For **future weather expeditions only**, it removes **one additional weather supply**: Herbs first, otherwise Stone. It does not remove the ordinary expedition kit.
4. After **12 standing**, full Survey and Recover evidence and a complete return under **all four outlooks**, spend **8 Insight** on **Specimen Index**. It adds **2 percentage points** to the region's rare specimen chance while respecting the existing **42%** final cap. Read the final quote before dispatch; purchase never changes an already-frozen route or held job.

#### Plan persistent Field opportunities

1. In **Operations → Regional Outlooks → Field opportunities**, first earn **Field Scout** standing for a region. Browse its **current opportunity and three future opportunities**. They are persistent: **no expiry timer, time window or daily reset** rerolls them.
2. Pick **Exposed Fossil Beds**, **Herb Blooms**, **Migrating Herds** or **Predator Pressure** when offered. Each is a fixed three-node route with a disclosed threat, Bones/supplies and potential rewards. It **replaces** the normal special condition; it cannot stack with **Weather Outlooks or Challenges**. Migrating Herds follow a known regional creature through the encounters and fossil finds, while Predator Pressure ends with a creature already available to the region. Eligible enemies may expand as you progress normally.
3. Check the **full-route-only Herbs or Stone** separately from already-cleared base cargo. Dispatch freezes the crew, chosen opportunity, enemies, supplies and reward terms. **Clear all three nodes and extract** to obtain the completion materials and advance the opportunity. A nonempty partial extraction keeps only earned base cargo; failure, retreat and simply letting time pass never reroll an opportunity.
4. **Collect the return safely.** If the cargo, wallet, opportunity state or any other capacity/validation check fails, the entire return (including standing, research-related state and completion materials) stays pending. Do not attempt to bypass a held-return warning. Original standard, weather and Challenge route generation remains available and unchanged. The **Compsognathus** portrait/fossil identity is used for Compy within the new opportunities.

#### Save and apply named equipment loadouts

1. Open **Equipment loadouts** for an intended crew of **one to three owned companions**. Save up to **five named loadouts** recording the **exact owned gear items and their current upgrades**. These are equipment sets, distinct from W38's per-companion **Talent Builds** and the saved Frontline/Centre/Rear pack formations.
2. Before applying, review the complete **item moves, Attack, Health and equipment set-effect changes**. Empty recorded slots mean an item will be **unequipped**, not replaced automatically. A valid reviewed loadout moves everything **together** among that saved crew without changing the **active party or formation**.
3. If an item has been sold, salvaged or is worn by a companion **outside the recorded crew**, or if a required companion is unavailable, the **whole application is blocked**. Update the loadout rather than retrying a stale preview. Saving, replacing or forgetting a preset never moves or destroys gear. Backups preserve the saved preset definitions.

#### Targeted Fossil Archive recovery

1. From the **Fossil Archive**, search or filter the **166 eligible natural species** and use the species-specific **targeted Recover** planning route. **Biology I** and the species' **cleared discovery stage** are required. This is not a new hybrid, DNA or exclusive-equipment farming method.
2. Review the route's normal **kit plus 1 Stone** and its **10% reduction to Bones earnings**, then dispatch. The three fossil finds are targeted to the species, but **duplicates are still possible**. Dispatch locks target and route terms; only genuinely cleared and extracted cargo may be collected.
3. Targeted recovery provides a legitimate source for **Pale Thunderer's 45** and **Riftback Sovereign's 60** distinct-fragment Ancient Hunt prerequisites. All their other stage, research, Trail and weakness-analysis gates still apply. The Fossil Archive and companion-history views use compact records and lazy-loaded goals; the Outpost still shows held crafting-order status.

#### Save format 23 and safe recovery

**The verified W40.4 build uses Web save format 23**, replacing the earlier W38.0 format 18 as the latest supported schema; the intermediate internal migration formats are not separate verified public releases. Existing campaigns, currencies, companion identity and talents, worn gear, five equipment presets, research, held Operation/Hunt/Dungeon rewards and saved expedition terms remain preserved. New regional standing/opportunities begin with **actual new collected results**, never invented past route clears.

**Before importing, switching accounts or upgrading**, export a **Device Save JSON** and a **confirmed Cloud History revision**. The W40.4 recovery path keeps an **original local-device copy before a format upgrade** and an **exact previous cloud revision** when upgrading cloud state; compaction of companion histories and the Fossil Archive stays within the current cloud limit. Device imports, account recovery and cloud history continue to validate saves and block stale tabs, invalid data and unsafe overwrites. A future-format file requires an updated Web client. **Never downgrade a format-23 Web campaign** to an older browser build, and do not attempt to import it into **World/Desktop**, which uses separate local profile files.

**Source of record:** [W40.4 exact LIVE gameplay notes](https://github.com/Goofylagaming/primalbound/blob/58d490df606de617a52736fc41a1be250693b887/web/update-notes.json) · [W40.4 save version](https://github.com/Goofylagaming/primalbound/blob/58d490df606de617a52736fc41a1be250693b887/web/src/saveVersion.js). Existing W27.1–W38.0 how-to chapters and historical save-version notes below remain retained.

### W38.0 — Living Regions: Regional Outlooks

**Open Operations → Regional outlook** to review conditions for any of the **20 Web regions**. This is an optional kind of Expedition Operation: the old standard conditions and Challenge routes still exist. The outlook board shows the active named forecast plus the **next three regional returns**. A locked region's forecast may be inspected, but you must meet its stage gate before dispatch.

1. **Choose the region and its current forecast.** Pick **Regional outlook** while planning an Operation rather than the normal route modifier. Regional outlooks do not stack with **Challenge Expeditions or Prime Territory**; their planner options remain separate.
2. **Review the exact trade-offs before dispatch.** Fair: normal threat/Bones, no extra supplies. Wet: **+8% threat, −8% Bones, +10 percentage points rare specimens, 1 Herb**. Dry: **+10% threat, +8% Bones, −4 rare points, 1 Stone**. Rough: **+18% threat, +12% Bones, +4 rare points, 1 Herb and 1 Stone**. The final rare chance still caps at **42%**; route, kit and research effects are included in the actual preview. Trust the current quoted cost and capacity checks.
3. **Dispatch only after reviewing the crew and supplies.** The app rechecks the current quote and crew. Confirming locks the chosen **region, outlook, encounter threat, supplies, crew, enemies and cargo** into the Operation. A changed quote or stale battle result must be reviewed again; editing the normal pack cannot alter an already-dispatched run.
4. **Clear at least one node and extract to advance that region's forecast by one step.** A full route can award its usual completed-route honours. A **partial, non-empty** extraction advances weather but **does not** count as a full Survey/route honour; an **empty retreat** does not advance it. Only that region moves. Normal Operations, elapsed time, being offline and logging back in do not move any outlook.
5. **Collect held returns normally.** Rewards and weather advancement use the saved extraction record together. If currency, cargo or validation blocks collection, the entire return stays held; duplicate extraction does not grant rewards or advance a forecast twice. Active operations show their **frozen** outlook even if the board has moved afterward.

**Save compatibility:** W38.0 uses **Web save format 18**. Previous format-16 campaigns pass through the new format-17 companion/talent metadata without fabricating individual achievements, then initialise format-18 regional outlook counters **without inventing past regional visits**. Existing companions, inventory, currencies, active frozen Operations, missions, Ancient Hunts, dungeons, rewards and timers remain intact. Back up a Device Save and a verified Cloud History revision before updating. **Do not open a format-18 save in an older Web client**; World/Desktop local saves cannot be imported. Exact LIVE-source notes: [W38.0 gameplay notes](https://github.com/Goofylagaming/primalbound/blob/cd879109f7be66d6d600a16d5ed01cecf16b1974/web/update-notes.json); [regional rules](https://github.com/Goofylagaming/primalbound/blob/cd879109f7be66d6d600a16d5ed01cecf16b1974/docs/LIVING_REGIONS_CONTRACT.md). Gameplay manifest SHA-256: `3b3a5cd8b470bed5f9aa9e7e4d804607f3b6c3092af76deb27df7f167df9b2bf`.

### Companion identities, talent builds and Trophy Hall — included in the W38.0 LIVE build

**These additions were developed under a W37 candidate, but there is no separately verified LIVE W37 release/manifest.** They are present in the verified W38.0 source and are documented as part of that single deployed build, not as an invented separate W37 release.

1. **Manage a specific companion in Sanctuary.** Open its individual profile; set its personal name, inspect its species, Growth/Prime state, family and favourite-breeder link, choose an **earned** cosmetic title and browse credited field records. Two companions of the same species remain different individuals. Earlier campaign wins and global trophies **do not** create fake individual deeds. The eleven honours record eligible **new** actions from their actual crew, even when members were downed. A mission, Hunt, dungeon or operation held for collection credits a deed only after successful collection; practice, failed or partial outcomes do not.
2. **Review and apply Talent Builds from that individual profile or talent panel.** Natural Growth awards **one point per 10%**, up to **ten points** total; Prime Growth awards no extra talent points. Ferocity/Fortitude/Survival ranks are unchanged, up to five per branch. Pick **Striker**, **Bulwark** or **Balanced** for a suggested distribution, or allocate a custom build. **Review before applying**, then save up to **three named exact builds per companion**. Saving/removing preset names does not spend anything. Reallocation and resetting are free but **blocked** while that individual is committed to a live/pending fight or frozen Mission, Operation, Dungeon or Ancient crew (including returns still awaiting collection). Reopen review if the earned budget, ranks, individual or preset changes.
3. **Open the Expedition Journal's Trophy Hall.** Browse/search **91 possible exhibits** across eight categories, including campaign banners, dungeons, Titans, Ancient Hunts, Prime Trials, Frontier, Challenges and companion honours. Filter by earned status (12 exhibits per page), then choose and arrange **up to six actually earned trophies** for a cosmetic showcase. Held rewards do not unlock an exhibit before collection; older dates and individual participation are never guessed. Saved showcase IDs give **no bonus stats, items, currency or XP**. Exhibit links lead to the corresponding existing activity or owned companion record.
4. **Use clearer existing power preparation.** The Web pack/Workshop guidance now links to **Razor Claws** and **Scale Guard** upgrades; opening a recipe detail is only navigation, not an order. Growth remains capped at **100% natural + 100% Prime**; the published build does not raise the 200% combined cap. Current recipe and equipment upgrade costs, requirements and explicit collection still apply.

**Compatibility of bundled features:** Web format **17** introduced bounded names, 40 recent credited deeds, eleven cosmetic accolades, up to three saved talent builds per individual and six cosmetic showcase slots; the LIVE format **18** retains these records. Existing names, roster IDs, Growth, equipment, reward records and cloud/device saves are preserved. These are Web-only cosmetics/build allocations, not a Web-to-World save migration. Sources: [Companion identity/talent contract](https://github.com/Goofylagaming/primalbound/blob/cd879109f7be66d6d600a16d5ed01cecf16b1974/docs/COMPANION_IDENTITY_BATCH.md), [Trophy Hall contract](https://github.com/Goofylagaming/primalbound/blob/cd879109f7be66d6d600a16d5ed01cecf16b1974/docs/TROPHY_HALL_BATCH.md) and [save-version source](https://github.com/Goofylagaming/primalbound/blob/cd879109f7be66d6d600a16d5ed01cecf16b1974/web/src/saveVersion.js).

### W36.0 — Unified Expedition Journal

**Open the Expedition Journal from the Outpost or the Journal navigation tab.** W36.0 turns the old Journey Journal into one *read-only directory* of existing discoveries, activities and records. It **does not replace** the separate combat, Codex, Workshop, Hatchery, Sanctuary, Operations or research screens, and it does not automatically claim anything. The original **30 Journey milestones** still work inside the Journal (choose **Journey milestones** from the Journal or its Outpost shortcut); keep using their existing chapter progress, pin and **Claim** controls.

1. **Choose one of nine record sections:** **Creatures**, **Regions**, **Guardians**, **Fossils**, **Expeditions**, **Ancient Hunts**, **Lineages**, **Research** and **Trophies**. Creatures search across the existing **172-species** catalog and owned companion names; Regions show the current tier and previously completed regional counts. Fossils list genuine owned specimen pieces alongside species names and familiar aliases.
2. **Search and narrow the records:** search within a section, use its available **status filter**, and, for Guardians, choose a campaign-**tier filter**. Each result page shows **24 records**. Guardian browsing initially follows your current tier. Your selected section, search and filters remain selected when you open a linked activity and return **during the same visit**; browser reload may reset these preferences.
3. **Open a record to go to its existing activity:** Creature entries open the relevant Codex record, Fossils open the matching Archive set, Lineages focus recorded family identities, Research focuses an existing project, and Ancient Hunts jump to the matching preparation/attempt. Guardian entries navigate only to an **encounter preview**: a locked Guardian remains locked and your campaign stage/frontier **does not advance**.
4. **Check waiting work in Expeditions:** the Journal's ready/active records can point to returned **Sanctuary Mission** teams, **hatch-ready eggs**, finished **Workshop orders**, field operations/dungeon cargo and **Ancient Hunt** rewards. Go to the activity screen and deliberately collect there; opening an Expedition Journal entry never spends resources, completes an operation or grants cargo. A currently active Hunt's held reward is prioritized over its catalog card.
5. **Keep records distinct:** the Trophies view uses **already collected** Ancient, Prime, Frontier and Challenge awards (not speculative future victories); Lineages keeps separate dinosaurs with their own individual and parent identities. Existing Guardian, fossil and family data are indexed from your actual save, not invented by navigation.

**Save compatibility — format 16 unchanged:** W36.0 adds a directory and navigation over **existing Web campaign records**, not a new save schema or currency. It retains **Web save format 16** introduced in W35.0 with **no migration**. Existing campaigns, companions, lineages, hatchlings/eggs, research, operations, dungeon checkpoints, pending cargo, crafting orders, Hunt rewards and earned milestones are preserved. Save/import/export and Device/Cloud backup precautions remain the same: export a current Device Save and confirmed Cloud revision before a build change; never open a format-16 Web campaign in an older Web build. **World/Desktop saves are separate and cannot be imported automatically.**

Source: [exact LIVE W36.0 gameplay notes](https://github.com/Goofylagaming/primalbound/blob/eaceb4689e372b7078c9124219aeb3e152998897/web/update-notes.json) · [W36.0 Journal behaviour and format-16 contract](https://github.com/Goofylagaming/primalbound/blob/eaceb4689e372b7078c9124219aeb3e152998897/docs/EXPEDITION_JOURNAL_RELEASE.md).

### W35.0 — Ancient Hunts & Relic Blueprints

**Ancient Hunts are five permanent, natural-Ancient boss fights inside Web Operations.** They are **not** Mutant Guardians, campaign battles, passive Sanctuary Missions, Ancient Dungeon routes or the World/Desktop expedition system. Use **Operations → Ancient Hunts** after preparing research and region evidence; reaching a campaign stage alone does not unlock a Hunt.

1. **Earn real region evidence:** finish and **extract** a Survey or Recover Operation in the Hunt's region. Reach the **Ancient Studies** rank, collect the required number of **unique fossil fragments**, and finish/extract the corresponding **five-node Ancient Trail**. A partial run, abandoned mission or an old random encounter name is not an unlock. Previously dispatched Operations keep their original saved encounters and payouts.
2. **Clear the campaign gate and analyse the weakness:** once all proofs are satisfied, spend the listed **Research Insight once** to unlock that Hunt. Inspect the proof checklist before spending. Repeated attempts do not repeat the analysis charge.
3. **Review the actual crew:** select available companions in **Frontline / Centre / Rear**, check their equipped gear, Growth and combat stats, and inspect the stamina and reward preview. Companions away on Sanctuary Missions cannot dispatch or begin a Hunt. Confirm entry to **pay stamina once** and freeze the Hunt's crew, equipment, enemy and rewards; press the separate **Begin** battle action when ready. A stale or invalid review cannot enter.
4. **Respond to the signature attacks:** the Colossus uses root cover and a flank opening; Ashmaw's eruption leads to an exhausted damage window; the Drowned Monarch alternates land/submerged phases and targets vulnerable survivors; Pale Thunderer's charge can be intercepted; Riftback Sovereign's pulse/disorientation can be mitigated by keeping a living **Centre** Support, Scout or Defender, or the Centre-anchoring **Riftback Compass**. Ordinary individual-Health combat rules, abilities, equipment and formation still matter.
5. **Resume and claim carefully:** a prepared Hunt may resume after reload, but reloading **during an active fight** interrupts that attempt **without rewards or a stamina refund**. Defeat/abandonment does not delete owned companions or equipment. Victory places rewards in a **pending-collection** state until you collect safely; an unsafe Bones/Prime Essence total or a full Insight bank blocks **all** cargo rather than granting some of it. Free capacity first, then retry collection.

| Hunt (natural Ancient) | Region | Cleared campaign stage | Ancient Studies | Unique fragments | One-time Insight analysis | Entry stamina |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| **Moss-Crowned Colossus** (Brachiosaurus) | Verdant Expanse | 1,000 | I | 5 | 5 | 25 |
| **Ashmaw** (Giganotosaurus) | Ashen Badlands | 2,500 | I | 15 | 8 | 30 |
| **Drowned Monarch** (Deinosuchus) | Drowned Delta | 4,500 | II | 30 | 12 | 35 |
| **Pale Thunderer** (Mammoth) | Frostfang Reach | 6,500 | II | 45 | 16 | 40 |
| **Riftback Sovereign** (Giganotosaurus) | Eternal Prime Rift | 9,000 | III | 60 | 24 | 45 |

**Rewards and relics:** the **first safely collected victory** awards Bones, Prime Essence, **8 / 12 / 18 / 24 / 30 Research Insight** respectively, one permanent cosmetic trophy crest, the **Ancient Codex** record and that boss's earned **Legendary relic blueprint**. Repeat collections award reduced Bones; **only the first five repeat clears** also give one Insight each, and there are **no duplicate crests or first-clear blueprints**. Hunts do **not** award Mutant DNA, Mutation Shards, set gear or campaign/dungeon credit.

After collecting a blueprint, visit **Workshop → Relic recipes**. You need the corresponding collected first clear, the required cleared campaign stage, Crafting **20 / 25 / 30 / 35 / 40** for the five relics, and the recipe's Bones, Herbs, Stone and **3 / 4 / 5 / 6 / 7 Insight** per unit. **Mossguard Sigil** periodically heals a living wounded ally; **Ashen Heart** grants Guardian-warning benefits; **Monarch Pearl** protects an injured wearer; **Stormcall Charm** improves Guardian advance warnings; **Riftback Compass** anchors the Centre and supports fighting enraged bosses. They use the existing **relic equipment slot**, do not auto-equip and are **crafted only**, not added to normal loot. Their effects do not improve by upgrading the item's level.

**Archive Field Tonic:** at **Crafting 5 + Biology I**, Workshop offers a separate stored tonic for **250 Bones, 4 Herbs, 2 Insight and 45 seconds** (25 Crafting XP). It shares existing tonic storage and recovery cooldowns. Insight costs are reserved alongside normal crafting materials when an order is accepted; cancelling an uncollected order refunds the reservation. Accepted existing work orders retain their saved identity and completion time. A crafting review stays open as time advances, but confirmation checks costs, materials, time and queue again.

**Save compatibility — format 15 → 16:** W35.0 adds bounded Ancient Hunt records, one frozen active Hunt and a last report. Existing companions, formations, Operation history, Dungeon checkpoints/pending cargo, crafting queues, camp facilities and earlier progression carry forward. Migration does **not** invent past Ancient first clears, research evidence, trophies or blueprints. Export the latest **Device Save** and a confirmed **Cloud History** revision before changing browsers/builds; **do not open a format-16 save in an older Web client**. World/Desktop uses unrelated local profiles and remains separate.

Source: [W35.0 gameplay notes from the exact LIVE Render commit](https://github.com/Goofylagaming/primalbound/blob/4f41a8d0d9bc251a6700ccd18a0dde4ad2f47fa9/web/update-notes.json) · [Ancient Hunts implementation and save gates](https://github.com/Goofylagaming/primalbound/blob/4f41a8d0d9bc251a6700ccd18a0dde4ad2f47fa9/docs/ANCIENT_HUNTS_RELEASE.md). The successful game build validated gameplay-manifest SHA-256 `b1c23982b2fa3e2839f06df1b37cd3905ece1e1a2fcbbd9463af725a35c6d258` and passed **650 tests**.

### W34.1 — More Dungeon Runs, Less Stamina

**Dungeon entry costs are halved, rounded up, across all 30 five-floor routes.** Open **Ancient Dungeons** and inspect the stamina price displayed on the selected route card before you press **Enter/Begin**; stage gates and full-clear rewards are unchanged.

1. **Original six dungeons:** Fangwood Depths, Sunken Catacombs, Obsidian Trials, Crystal Labyrinth, Stormscar Gauntlet and Eternal Prime Trial now cost **3, 4, 5, 6, 8 and 9 stamina respectively**.
2. **The 24 later routes:** tier-grouped entry prices now range from **9 to 13 stamina**. The existing stage requirements still apply, so paying less does **not** unlock a route early.
3. **Run normally:** stamina is deducted **once per five-floor entry**, not once per floor. W33.0's fights, survivor Health carryover, between-floor pauses and rewards still apply. **Training Grounds → Dungeon Runs** practice remains free and rewardless (W34.0).
4. **Keep existing progress:** existing dungeon checkpoints, pending reward cargo and previously earned clears remain intact. W34.1 **does not introduce a new save schema: Web save format 15 is unchanged.** Export your Device Save and confirmed Cloud History revision before changing game versions, and do not open format-15 saves in older Web builds. **World/Desktop save files and dungeon systems are separate.**

Verified release notes: [W34.1 notes from the exact LIVE gameplay commit](https://github.com/Goofylagaming/primalbound/blob/484f8984eaa870483493b1516111b5cabac27173/web/update-notes.json). Matched gameplay manifest SHA-256: `036ad78fe9d4e36c9d9d1a613841b7311569ddd6413cb11eb1d9ecaf61ad6c55`.

### W34.0 — Dungeon Practice & Pack Comparisons

**Dungeon Practice rehearses all 30 five-floor Ancient Dungeon routes without paying stamina or starting a real run.** Open **Training Grounds → Dungeon Runs**, or use **Practice** on any dungeon card. A locked route can be previewed here, but practising it **does not unlock** the route or bypass its real campaign gate.

1. Select a dungeon, then compare the **current Frontline / Centre / Rear formation** with **up to five saved pack presets** (six packs total). Each uses its own current members, equipped gear, Growth, genes, talents, Prime and other live combat bonuses. Fix any missing, unowned, duplicate or invalid-stat companion before rerunning a rejected pack.
2. Press **Run Practice**. The simulator performs **20 deterministic complete-route samples per pack**, with identical route/sample/floor seed schedules for fair comparisons. Each starts fresh at floor 1 with full Health and its present loadout; it is **not** a resume of an active paid dungeon run. The ordinary **120-round cap per battle** also applies here; hitting it produces an *unresolved* sample, not a victory.
3. Compare **full clears, defeats, unresolved round limits, average floors cleared, most common stopping floor**, and per-floor reach/clear counts. For any floor, Health-before-rest and recovered HP averages include only samples that reached it. Full-clear totals are **practice samples, not a calibrated prediction of your win probability**.
4. Inspect the **first sample's replay** to review its floor progression, individual Health, targeting and Guardian/mutant warnings. Try a different party order, gear or companion loadout and rerun; changes to formation or Sanctuary Mission assignments invalidate old reports so stale results do not appear current.
5. Companions away on **Sanctuary Missions may be rehearsed without recalling them**. Their practice report will warn you that they must **return before a real dungeon entry**. You may also rehearse while a real dungeon run is frozen; the simulation never resumes, spends resources from or changes that run.

**Practice isolation and saves:** This is **free, rewardless simulation**. It consumes **no stamina**, awards **no Bones, Essence, Shards, gear, XP, DNA, contracts, Journey progress or dungeon records**, and does not move equipment or affect pending real-run cargo. Real five-floor carryover rules apply *inside each simulated sample*: survivor Health carries forward and recovers 20% of maximum after non-final clears; downed companions stay down. **W34.0 keeps Web save format 15**; existing campaigns, dungeon checkpoints, cloud/device history and previously earned rewards remain unchanged. Export a current Device Save and confirmed Cloud History revision before changing game versions, and **never downgrade a format-15 Web save to an older Web client**. World/Desktop saves and Training systems are separate.

Verified: [W34.0 notes from the exact successfully LIVE Web build](https://github.com/Goofylagaming/primalbound/blob/f9af13a2c7851a8554009761d3cf4a2ea71b84e2/web/update-notes.json) · [W34.0 practice behaviour and verification contract](https://github.com/Goofylagaming/primalbound/blob/f9af13a2c7851a8554009761d3cf4a2ea71b84e2/docs/DUNGEON_PRACTICE_RELEASE.md). Gameplay manifest SHA-256: `9ca0afc1bd9c57cdf89da03187882868dfb3df16344c11fee9a5ea0ab0ea2be2`.

### W33.0 — Playable Dungeon Expeditions

**Ancient Dungeons are now playable five-floor battles, not instant pack-power checks.** All **30 existing routes** retain their stage gates and route IDs. At W33.0 launch their entry costs were **5–25 stamina**; **W34.1 has superseded those prices with 3–9 stamina for the original six and 9–13 for later routes**. Use the live route-card price. Open **Ancient Dungeons**, select an unlocked route, then review your ordered **Frontline / Centre / Rear** crew, equipment, reward preview and available stamina. Companions away on Sanctuary Missions cannot enter the run.

1. Press the route's **Enter/Begin** action to pay the displayed stamina **once**. Entry freezes your crew, equipment, camp combat bonuses, current ascension, enemy floors, currencies and one possible gear reward. Changing your live pack afterward does not change this run.
2. Start **Floor 1**, fight in the normal turn-based combat screen, and complete each floor in sequence. Regular abilities, role/formation synergies, equipped set effects and Guardian warnings now matter. **Floor 3 is an elite sentinel**; **Floor 5 is the final Guardian**. The Veilstalker Warrens finale uses Veilstalker's camouflage behaviour.
3. **Health persists between floors.** After clearing a non-final floor, surviving companions regain **20% of their maximum Health**, rounded up and capped at full; **downed companions do not revive**. Review the survivors and choose when to start the next floor. A companion assigned to a Sanctuary Mission while the run is pending must return before you can continue.
4. Between cleared floors, you can leave the screen or browser and **resume the stored checkpoint**. If the browser reloads **during an active battle**, the fight becomes **interrupted**: you cannot retry that same floor within that run, and must retreat for consolation Bones. No timer silently advances a floor.
5. After a full clear, **collect** your fixed rewards once: the route's existing Bones, Prime Essence, Mutation Shards, any eligible first-clear Shards, and a gear roll. **Tier 2–10 dungeons award one non-set Legendary item from their own tier**, subject to your *cleared* campaign stage at entry; Tier 1 uses its existing gear pool. Collection is **atomic**: if inventory space, a duplicate item ID or an unsafe wallet would prevent all rewards, cargo stays **pending** until collection can safely succeed.
6. **Retreat or defeat** pays only consolation Bones: **half the run's full Bones reward × cleared floors / 5, rounded down**. You get **no Essence, Shards, gear or stamina refund**. Clearing a floor is not the same as clearing the dungeon; do not leave an uncollected finished run behind.

**Save compatibility:** W33.0 advances Web saves from **format 14 → 15**, adding a persistent dungeon run, run serial and last result to existing dungeon history. Previous clear counts, attempts, best-floor records, packs and progression migrate without resets **or retroactive rewards**. Checkpoint recovery is for between-floor progress; unfinished in-battle runs become retreat-only after reload. Export your current **Device Save** and any confirmed **Cloud History** revision before changing builds; **older Web clients must not open format-15 saves**. World/Desktop local save files still cannot be imported into Web.

Verified: [W33.0 release notes at the exact LIVE commit](https://github.com/Goofylagaming/primalbound/blob/13ac62b3f70f9e28bc0a42e336935c2b0cdad0f8/web/update-notes.json) · [W33.0 dungeon run contract and testing](https://github.com/Goofylagaming/primalbound/blob/13ac62b3f70f9e28bc0a42e336935c2b0cdad0f8/docs/DUNGEON_RUNS_RELEASE.md). The gameplay manifest SHA-256 recorded by the successful build is `753a901a87177402b92fb095c4e8cb9b1583e897ff0099cb0d95b02283c24630`.

### W32.0 — Challenge Expeditions and reliable operation battles

Open **Operations → Challenge Board**. The five permanent contracts each restrict the crew and award a **cosmetic medal** after you clear **every operation node and extract**; simply winning the last battle without extracting does not collect the cargo or medal. Contracts do not expire and may be retried. The board records attempts, best nodes cleared and earned medals.

| Contract | Unlock stage | Required crew | Cosmetic medal |
| --- | ---: | --- | --- |
| **Lone Tracker** | 1 | Exactly one companion | Lone Tracker |
| **Herbivore Stand** | 100 | Every selected companion is an herbivore | Greenwall Medal |
| **Prime-less Pursuit** | 1,000 | No active Prime companions | Uncrowned Medal |
| **Unarmoured Trail** | 4,000 | No set equipment equipped on the selected crew | Fieldcraft Medal |
| **Prime Circuit** | 10,000 | Exactly three active Prime companions | Firstlight Medal |

1. Choose an unlocked contract and a region you have reached, then select your **Frontline / Centre / Rear** companions in formation order. Meet the contract's rules and relevant Operations research unlocks.
2. Review the route, fixed condition, crew, Bones/fossil cargo and Herbs/Stone dispatch cost. The **Challenge Board has no optional supply kit**. Dispatch freezes the chosen crew, formation and equipment; it does not borrow a different pack mid-operation.
3. Fight through each node. Challenge opponents use the **latest tier unlocked in that region**, and the route is deterministic for the same contract, region and campaign stage. Bring appropriate-tier gear.
4. The battle result displays secured **Bones and one fossil find**, not an immediately credited campaign reward. Return to **Operations** and **extract** to collect the secured cargo. Completing every node then extracting awards the cosmetic medal. Partial extractions retain progress records but do not earn the medal.
5. You can retry a contract; the saved record preserves attempts, highest completed node count and medal status. A battle in progress no longer becomes artificially interrupted while playing; after a reload, unfinished battles still use interruption/recovery rules that protect previously cleared cargo.

**Save compatibility:** W32.0 moves Web campaign saves from **format 13 to format 14**, adding empty Challenge Expedition records when an older valid save migrates. Existing campaign, Prime Trials, Frontier trophies, formation and operation progress carry forward. Back up/export a device save and any confirmed cloud revision first; **do not open a format-14 Web save in an older build**. This does not make Web saves compatible with World/Desktop.

Verified build notes: [W32.0 deployed gameplay notes](https://github.com/Goofylagaming/primalbound/blob/7308a0e27f4d4d4651fe7d40b5815bdf28e04704/web/update-notes.json).

### W31.2 — 30 Ancient Dungeons, Lower Stamina Costs

At the time of **W31.2**, **30 five-floor routes** were available: the original six cost **5–18** stamina and the 24 new tier-scaled routes **18–25**, unlocking from campaign **stage 800** through **stage 10,000**. **These are historical W31.2 rates, not the current prices; W34.1 halves and rounds up all dungeon entry costs.** Check the current route card before spending stamina.

Verified notes:
- Dungeon stamina costs are lower: the six original routes now cost 5–18 stamina, and the 24 new routes cost 18–25.
- The dungeon roster grows from 6 to 30 five-floor expeditions, unlocked from stage 800 through the Tier 10 finale at stage 10,000.
- New routes are grouped by Expedition Tier and scale their threats and rewards with campaign progress.

### W31.1 — Endgame Boss Balance

Retry Trial or Frontier bosses that proved too difficult in older Web builds. Their Tier 10 difficulty was rebalanced without adding a further Growth tier, more Frontier Hunts or repeat first-clear loot.

Verified notes:
- Prime Trial and Frontier Guardians are rebalanced for their already-scaled Tier 10 encounters, so the Trial ladder is beatable as Prime Growth unlocks.
- The five Frontier Hunts remain clearable with the existing 200% total Growth cap; no extra Growth tier is needed.

### W31 — Prime Frontier Hunts — W31

After clearing **stage 10,000** and **all five Prime Trial ranks**, enter **Prime Frontier**. Meet proof requirements such as Prime team roles, at least **125% total Prime Growth**, a full three-piece set, any hybrid and a cleared Prime Territory Ancient Trail. Clear each of the **five** hunts once for its fixed Bones/Prime/Shards trophy reward. Replays consume stamina but cannot duplicate first-clear rewards, set gear or DNA.

Verified notes:
- Prime Frontier opens after stage 10,000 and all five Prime Trial ranks, adding five finite advanced Guardian Hunts.
- Entry proofs cover Prime team roles, 125% Prime Growth, a complete three-piece set, any hybrid, and a cleared Prime Territory Ancient Trail.
- First clears award fixed Bones, Prime Essence and Mutation Shards. Replays cost stamina and cannot award repeat rewards, set gear or DNA.
- Save format 13 records Frontier trophies and Prime Territory mastery. Format 12 campaign and Prime Trial progress carries forward.

### W30 — Prime Growth & the Five Prime Tiers — W30

For an awakened Prime already at **100% natural Growth**, spend Bones on separate **Prime Growth**. Trial Ranks I–IV sequentially open four +25% tiers to **200% total Growth**; each adds **+5% Attack and Health**, up to +20%. Inspect +1%/+10% prices before confirming: insufficient funds stop the whole purchase. Rank V is the final Trial, not a fifth Growth tier. Natural Growth, breeding and mission bonuses still cap at 100%.

Verified notes:
- Fully grown, awakened Prime companions can continue from 100% to 200% total growth through four post-campaign tiers.
- Prime Trial Ranks I–IV unlock the next 25% Prime Growth tier in order. Rank V remains the final trial.
- Each Prime Growth tier adds +5% Attack and Health, up to +20% at 200% total growth.
- Prime Growth costs Bones. The +1% and +10% buttons preview the exact price and never make partial purchases.
- Prime Growth requires 100% natural Growth and an awakened Prime. Missions, breeding and hatchling Growth bonuses keep their natural 100% cap.
- Format 11 saves retain campaign, natural Growth and Prime Trial progress; Prime Growth begins at 0% and unlocks from cleared trials.

### W29 — Pack Formations & Role Tactics — W29

Arrange the battle pack in **Frontline, Centre and Rear**; save the positions in presets. Front Tanks/Guardians intercept; Brawlers open strongly; Centre Supports heal and Defenders guard neighbours; Rear Hunters/Ambushers attack; Centre/Rear Scouts reveal Guardian warnings early. An applicable role-based formation synergy can activate. Changing positions does not move equipment or change Growth.

Verified notes:
- Set Frontline, Centre and Rear. Saved order shapes campaign battles, Prime Trials, training and operation crews.
- Tanks and Guardians intercept up front; Brawlers open strong, Support heals in Centre, and Hunters or Ambushers strike from Rear.
- Centre Defenders guard adjacent positions. Scouts in Centre or Rear see guardian warnings earlier; one role-based formation synergy can activate.
- Saved packs retain their member order. Switching or rearranging companions never moves gear or changes growth.
- Format 10 saves migrate to format 11 with the existing companion order and campaign progress preserved.

### W28 — Expedition Operations & Fossil Research — W28

Choose a **Survey, Hunt, Recover, Escort or Explore** Expedition Operation in an eligible cleared/visited region; review route conditions, crew, kit and previewed reward **before dispatch**, when they become locked. After each node, **extract** secured cargo or continue. Logistics unlocks five-node Deep Routes, and Ancient Studies opens named-Guardian Ancient Trails. Operations award Bones, fossils and Insight once; failed nodes cannot be replayed to duplicate cargo. Fossil Research tracks **four fossil types per species**: unique specimens progress collections, duplicates grant Insight for Biology, Logistics, Craftsmanship, Guardian and Ancient research.

Verified notes:
- Survey, Hunt, Recover, Escort and Explore cleared regions. Logistics unlocks five-node Deep Routes; Ancient Studies opens named-Guardian Ancient Trails.
- Dispatch locks the route, reward preview and crew loadout. Choose route conditions and kits, fight each node, then extract cargo or press on.
- Four fossil types per species. Unique finds build milestones; duplicates grant Insight for Biology, Logistics, Craftsmanship, Guardian and Ancient research.
- Extraction credits Bones, fossils and Insight once. An interrupted node cannot be replayed; cleared cargo stays safe and companions or gear are never lost.
- Format 9 saves migrate to 10 with campaign, Trial and weekly records intact. Operations leave campaign battle rewards and the 100% Growth cap unchanged.

### W27.2 — Prime Trial Ascension — W27.2

Complete Rank IV **Veilstalker** and Rank V **Frosthowl** after the first three Prime Trials. Each has distinct warning/signature attacks. Their unlocked **Veilbreaker** and **The Unbroken Crown** masteries are limited to Prime Trials rather than normal campaign combat.

Verified notes:
- Two optional endgame fights add Rank IV’s Veilstalker and Rank V’s Frosthowl, each with a distinct warning and signature mutation attack.
- Ranks IV–V unlock Veilbreaker and The Unbroken Crown, trial-only masteries. Campaign battles and the 100% Growth cap stay unchanged.
- Format 8 saves migrate to 9 while preserving campaign progress, Trial clears, mastery and weekly claims. Older builds cannot overwrite format 9.

### W27.1 — Prime Trials and protected saves — W27.1

After beating campaign **stage 10,000**, begin the three optional Prime Trial ranks. First clears give fixed rewards; each rank can pay repeat rewards up to **three times per week** and then stays playable without payout. Unlock/select **one active Prime Mastery** for Trial fights only. The **Tactical Grounds** offers free, rewardless practice of campaign fights and Prime Trials. If another tab saves first, download this tab's progress or reload the newer saved campaign instead of overwriting it.

Verified notes:
- Clear campaign stage 10,000 to unlock three optional Prime Trial ranks with distinct guardian attacks and custom mutation attacks at later ranks.
- First clears grant fixed rewards; each rank pays repeat rewards up to three times per week. Capped ranks remain playable without rewards.
- Clearing ranks unlocks Prime Masteries. Choose one active bonus that applies in Prime Trials only; campaign battles and Growth remain unchanged.
- Preview campaign encounters and Prime Trials in the Tactical Grounds. Practice costs no stamina and never changes your save.
- Existing campaigns gain a separate Prime Trial record when loaded. Older game versions recognize the updated save format and will not overwrite it.
- If another tab saves first, this tab pauses saving and offers download or reload. Previous-save recovery rechecks that the reviewed copy is still current.
- Battle calculations now load when you enter a fight instead of during the opening page load.

### Save compatibility and recovery — W27.1–W40.4

- **W27.1** introduced protected Prime Trial records in save format **8**, as evidenced by W27.2's migration from 8. Existing campaigns retain their prior stage and roster. A tab that falls behind another writer pauses saving.
- **W27.2:** **8 → 9**; campaign progress, Trial clears/masteries and weekly claims carry forward.
- **W28:** **9 → 10**; campaign, Trial and weekly progress remains alongside new operations/fossil research.
- **W29:** **10 → 11**; existing companion order, equipment, Growth and campaign remain intact.
- **W30:** **11 → 12**; Trial history and natural Growth carry forward, new Prime Growth begins at 0% and opens with cleared Trial ranks.
- **W31:** **12 → 13**; saves Frontier trophies and Prime Territory mastery while retaining campaign and Trial data.
- **W31.1 and W31.2:** verified release notes do **not announce another save-format change** beyond format 13.
- **W32.0:** **13 → 14**; older eligible campaigns gain empty Challenge Expedition records while keeping the existing roster, packs, research, Operations, Prime and Frontier progress. A format-14 save must not be loaded by an older build. Cloud and device saves do not merge automatically.
- **W33.0:** **14 → 15**; existing dungeon clear counts, attempts and best floors are preserved, with no retroactive awards. A new run serial, active five-floor checkpoint and last report are saved. A reload during battle marks that run interrupted and allows retreat only; a full-clear cargo claim stays pending if inventory or wallet checks fail. Never downgrade a format-15 save.
- **W34.0:** **format 15 unchanged**. Dungeon Practice runs in disposable simulation state: no new campaign-save schema, claims, stamina spending, active-run mutation or change to previously stored saves. Older Web versions still cannot read format-15 campaigns.
- **W34.1:** **format 15 unchanged**. Lower dungeon entry prices affect future entry costs only; saved active five-floor runs, pending cargo, earned clear records, accounts and cloud/device recovery history are preserved. Entry remains a single charge per run; the game does not promise retroactive stamina refunds.
- **W35.0:** **15 → 16**; Ancient Hunt proofs, held active attempt, earned collected trophies and last report are persisted. Older operations, dungeons and queued Workshop orders are preserved; there are no retroactive first-clear rewards.
- **W36.0:** **format 16 unchanged**. Expedition Journal search, filtering, page selection and activity links only read indexed existing records; opening records never claims rewards or advances locked Guardians. Existing saves, milestone claims, eggs, orders and cargo remain intact.
- **Bundled schema 17 (W37 candidate, not separately LIVE):** adds per-individual names, cosmetic deeds/titles, bounded history, three saved talent builds and a six-item cosmetic trophy showcase. Migration does not invent historic individual victories or change old economy/saves.
- **W38.0:** **17 → 18** (or older supported saves migrated forward). Adds bounded per-region outlook counters without inventing past visits. All existing frozen Operations, active jobs, pending cargo, companions, currencies and time gates are preserved. No automatic weather advance on login or elapsed time.
- **Before updates/imports:** export your Device Save and any confirmed Cloud revision. Never force a newer-format Web save into an old build; if a stale tab or save mismatch warning appears, preserve the current copy and reload the newest valid save. **World/Desktop local profiles are incompatible with Web saves**.

## Newer Web Preview features: W23–W26.28

### Homestead gathering plots — W23.1A–C

- In **Homestead**, review the Bones, Herb and Stone plots. All three share **one worker**, not three simultaneous streams of production.
- A paused plot can remember its own gathering site. Use its **Assign** action to move the shared worker directly to that plot, or **View locations** to select a site.
- The active plot's **Collect** action collects the worker's ready production cycles. Viewing a plot does not transfer the worker or create extra output.
- Existing gathering rates and the eight-hour offline accumulation cap still apply. Plot cards do not multiply workers or resources.

### Gear unlocks, sweeps and contracts — W24.1A–W25.1A

- **Workshop gear recipes and dungeon gear drops** now respect the requirement to **clear the relevant campaign stage**, rather than merely reach it. Orders queued before the change remain collectable.
- On an already-cleared campaign stage, **2×** stamina sweeps are now available alongside **5×** and **10×**. Each replay consumes **one stamina**; check available space before mutant gear sweeps.
- In the **Journal**, **Claim Ready** claims all completed, unclaimed **Daily Hunting Contract** rewards while skipping uncompleted and previously claimed tasks. Individual claims remain available.
- Daily contract resets use **00:00 AEST (UTC+10)**.

### Cloud and device saves — W26.1–W26.28

- **Account History** can download the current confirmed cloud revision and earlier retained cloud revisions as JSON backups. The current **Device Save** can be downloaded separately. An unsynced device change is not automatically part of a cloud download.
- When switching from device progress to a different cloud save, **review the confirmation first**. The existing device save is backed up and kept separate; **device and cloud saves are not merged**.
- If cloud access is unavailable, the Account panel can offer a verified **local account recovery copy** stored in that browser. Review the save before loading it; recovery does not silently overwrite cloud progress.
- Cloud revision history retains up to **10** recovery points. Ordinary autosaves create a new recovery point **at most once every six hours** so older recovery points are not displaced by rapid syncs. Explicit restores also preserve the replaced version.
- **Legacy & Saves** can download preserved device recovery copies, and—after the required confirmation—remove a downloaded copy from the browser without removing the active campaign.
- Before importing a JSON save, the game first verifies a backup of the existing device save. If it cannot confirm that backup, the import stops **without replacing** progress. The **Previous save before last replacement** panel can recover the device save kept before an import or local account recovery.
- If a device save is unreadable or unrecognized, **stop and follow the recovery prompt**. Autosaving/replacement is paused where needed. Download the preserved raw copy if offered before choosing to continue; do not repeatedly import or reset over an unresolved warning.
- Browser storage write checks and Account warnings also protect guest and disconnected saves. If the browser cannot confirm a write, download a backup where offered rather than assuming the displayed progress is safely saved.
- These recoveries are **Web-only in the current release**; do not assume that the Desktop/World build uses the same cloud account or save format.

### Additional changes in W26.21–W26.28

- **Local account recovery (W26.21):** Before loading a saved local account copy, review its Stage, Bones and save time. The current device campaign is verified and retained in **Legacy & Saves**. If the stored account copy has changed or the browser cannot confirm the replacement, recovery stops without knowingly overwriting newer progress. Cloud progress is not uploaded or replaced by this action.
- **Cloud-restore safety (W26.22–W26.23):** Restoring cloud history first verifies a device recovery copy. These copies can be reviewed, downloaded, restored to this device, and—after download and confirmation—removed in **Legacy & Saves**. While cloud history recovery runs, autosaves and account changes pause; if sync or backup verification fails, the older revision is not applied. A restore preserves the save it displaces.
- **Newer save versions (W26.24):** An older game version must not import, overwrite, or restore a campaign created by a newer game. The old client warns and pauses saving; a newer cloud backup can still be **downloaded** for safekeeping, even when it cannot be loaded. Update the game before trying again. Older versionless saves remain importable.
- **Hatchling Growth bonus (W26.25):** Dinosaurs bred in the Hatchery gain **+2% Attack at each 10% Growth milestone**, up to **+20% at 100% Growth**. This stacks with inherited genes. Growth, Hatchery and Sanctuary show the resulting benefit; existing hatchlings receive it automatically from saved Growth.
- **Faster opening (W26.26):** Workshop and gear tools now load when first opened to reduce the game's initial download. The gameplay, existing gear, craft orders and saves are unchanged.
- **Hybrids and artwork (W26.27):** The Genetic Lab now displays the correct in-game hybrid names, including Veilstalker. Hybrid portraits use their component species more consistently across Codex, Sanctuary, battles, equipment, Growth, breeding and Outpost. Void Stalker's Troodon and Frosthowl's Yutyrannus artwork was corrected.
- **Multiple-tab protection (W26.28):** If another browser tab saves newer progress, the older tab **pauses its own device saving** rather than overwriting it. Use **Download this tab's progress** if you want a copy, then **Reload latest save** to continue from the newer stored campaign. Imports and local account recovery also stop if the device save changes while you review the confirmation. For best results, play in just one active tab.

### Which guide sections are current?

The detailed chapters began from a **W22.3C audit** and now contain targeted verified changes through **W33.0**. This is not an exhaustive re-audit of every subsequent screen. Prefer the currently deployed Web client's cost previews and labels for any older examples that differ.

---

This guide explains the current browser game from first login to endgame. It covers the campaign, companions, growth, talents, equipment, sets, stamina, gathering, crafting, breeding, Sanctuary Missions, dungeons, Titans, mutations, DNA, hybrids, weekly/daily objectives, the Codex, Training Grounds and save/cloud systems.

> Primalbound Web changes regularly. If the live game and this guide disagree, the live game UI is authoritative and this guide should be updated.

---

## 1. The short version — what should a new player do?

If you are brand new:

1. **Keep a full active pack of up to three dinosaurs.**
2. **Push campaign stages** until you start losing.
3. When stuck, improve your pack in this order:
   - Growth
   - Talents
   - Equipment
   - Equipment levels
   - Mutations
   - Prime
   - Better species / better team synergy
4. **Gather Bones, Herbs and Stone** from the Outpost while you are away.
5. **Craft useful equipment and camp upgrades** in the Workshop.
6. **Repeat cleared bosses or dungeons for gear.**
7. From **Expedition Tier 2 (stage 1,001+)**, farm **Mutant Guardians** for full equipment sets and first-clear DNA.
8. Send reserve dinosaurs on **Sanctuary Missions** so your inactive collection keeps earning supplies.
9. Use **Training Grounds** before spending resources if you want to compare packs against a difficult stage.
10. Claim your **Daily Login Reward**, and check Daily Hunting Contracts, Weekly Field Contracts and Journey rewards regularly.

The main progression loop is:

**Campaign → Bones/Prime/Shards/Gear → improve dinosaurs → beat harder Guardians → unlock better systems → repeat.**

---

# 2. Main resources

## Bones
Your main progression currency.

Used for:
- recruiting dinosaurs;
- Growth;
- equipment upgrades;
- mutations;
- crafting;
- Outpost facility upgrades;
- breeding;
- late-game hybrid evolution.

Best sources:
- campaign battles;
- cleared-stage sweeps;
- dungeons;
- Titans;
- gathering through Fossil Excavation;
- Daily/Weekly/Journey rewards;
- Sanctuary Missions.

## Prime Essence
Used mainly for **Prime Awakening**.

A dinosaur must reach **75% Growth** and costs **10 Prime Essence** to awaken Prime.

Sources:
- campaign encounters;
- Guardians;
- dungeons;
- Titans;
- Daily/Weekly/Journey rewards.

## Mutation Shards
Used for permanent dinosaur mutations and hybrid evolution.

Sources:
- Guardian fights;
- first-clear bonuses;
- dungeons;
- Titans;
- Weekly/Journey rewards.

Important farming note:
- **Manual boss replays award repeat Shards.**
- **2×/5×/10× stamina sweeps do not award repeat Shards.** Sweeps are for fast Bones, Prime, gear, wins and mastery.

## Herbs
Used for:
- breeding;
- stamina tonics;
- crafting;
- Nursery / Workshop / Storehouse upgrades.

Main source: **Foraging** and Sanctuary Missions.

## Stone
Used heavily for:
- equipment upgrades;
- crafting;
- facility upgrades.

Main source: **Quarrying** and Sanctuary Missions.

## Stamina
Maximum: **100**.

Natural recovery:
- **+1 stamina every 2 minutes**.

Used for:
- 2× / 5× / 10× cleared-stage sweeps;
- Ancient Dungeons;
- Titan Hunts.

Recovery:
- Daily Rest: **+35**, once per **AEST (UTC+10) day**.
- Herb Tonic: **+25**, costs **8 Herbs + 250 Bones**, 30-minute cooldown.
- Crafted Field Tonics: also **+25** and use the same 30-minute tonic cooldown.

## Game reset clock

Timed daily/weekly progression uses a fixed **AEST (GMT+10 / UTC+10)** clock:
- daily login rewards reset at 00:00 AEST;
- Daily Hunting Contracts reset at 00:00 AEST;
- Daily Camp Rest resets at 00:00 AEST;
- Titan daily victory lockouts reset at 00:00 AEST;
- Weekly Field Contracts reset Monday at 00:00 AEST.

This clock does **not** move for daylight saving.

---

# 3. Campaign structure

Primalbound currently has:

- **10 Expedition Tiers**
- **1,000 stages per tier**
- **10,000 campaign stages total**
- **20 biomes per tier**
- **50 stages per biome**
- **Guardian every 10 stages**
- **Final Guardian at stage 50 of each biome**

## Expedition Tiers

| Tier | Stages | Name | Automatic Ascension Multiplier |
|---|---:|---|---:|
| 1 | 1–1,000 | The Wildlands | ×1.00 |
| 2 | 1,001–2,000 | Savage Reawakening | ×1.65 |
| 3 | 2,001–3,000 | Ancient Dominion | ×2.72 |
| 4 | 3,001–4,000 | Prime Ascension | ×4.49 |
| 5 | 4,001–5,000 | The Sovereigns | ×7.41 |
| 6 | 5,001–6,000 | Extinction Storm | ×12.23 |
| 7 | 6,001–7,000 | The First Ancients | ×20.18 |
| 8 | 7,001–8,000 | Oblivion Rift | ×33.30 |
| 9 | 8,001–9,000 | Apex Eternity | ×54.95 |
| 10 | 9,001–10,000 | Primalbound Zenith | ×90.67 |

Reaching a new Expedition Tier automatically increases pack strength through Ascension. You do not buy this bonus.

Each completed tier also has a **one-time Expedition Completion Cache** after its final Guardian. Check the selected tier panel and claim it manually.

---

# 4. Combat and your active pack

Your active battle party can contain **1–3 recruited dinosaurs**.

A full three-dinosaur pack is generally recommended unless you are deliberately testing something.

## Battle flow

Combat is automatic once started.

You can:
- run at normal speed;
- switch to 2×;
- switch to 4×;
- pause;
- allow Auto Journey.

## Auto Journey modes

### Cautious
Moves to the next stage only if your displayed Pack Power exceeds the next enemy's threat.

### Continuous
Keeps fighting the next available stage until your pack loses.

Continuous is faster but can throw your pack into a fight it is not ready for.

---

# 5. Pack roles and synergies

**W29 formation tactics:** Position your three members in Frontline, Centre and Rear before battling. Tanks/Guardians intercept from front; Brawlers strike early; Centre Supports heal and Centre Defenders protect adjacent slots; Rear Hunters/Ambushers specialise in damage. Scouts in Centre/Rear reveal Guardian warnings earlier. One relevant role-based formation synergy can activate separately from the older pack synergies below.

Species have roles such as Tank, Guardian, Support, Striker, Hunter, Ambusher, Defender and Apex.

Current combat can activate multiple pack synergies at once.

## Frontline Assault
Requires:
- a Tank;
- plus an attacker role such as Striker, Apex, Ambusher or Hunter.

Effect:
- **+8% pack damage**
- **+5% defence**

## Ancient Bulwark
Requires:
- Support, Defender or Guardian;
- plus Tank or Brawler.

Effect:
- **+12% damage reduction**

## Pack Hunters
Requires:
- at least **2 Carnivores**.

Effect:
- **+7% pack damage**

Defensive roles also attract more normal enemy attacks and receive some built-in mitigation.

### Practical pack advice

A balanced early pack usually benefits from:
- one durable frontliner;
- one high-damage dinosaur;
- one Support / utility dinosaur.

Three glass-cannon attackers may clear easy stages quickly but can collapse against Guardians.

---

# 6. Guardian mechanics

Every 10th campaign level is a Guardian.

Current Guardian rules include:

- A Guardian Sweep every **fourth round**.
- A warning appears **one round before** the Sweep.
- Guardians enter **Enraged** state at **40% Health or lower**.
- Stuns can prevent some Guardian actions.
- Higher-tier normal Guardians are deliberately stronger than surrounding normal encounters.
- Final Guardians are stronger again and pay better rewards.

Use the **Training Grounds** if you are unsure whether your current pack can handle a Guardian.

---

# 7. Mutant Guardians

Mutant Guardians begin in **Expedition Tier 2**.

They are not random normal enemies. They occupy specific Guardian checkpoints.

Within each 50-stage biome in Tiers 2–10:
- biome level **20** is a Mutant Guardian;
- biome level **40** is a Mutant Guardian;
- biome level **50** is also a Mutant Guardian in biomes **1, 5, 9, 13 and 17**;
- the final stage 10,000 story Guardian remains its own final encounter.

Example — first biome of Tier 2:
- stage **1,020** mutant;
- stage **1,040** mutant;
- stage **1,050** mutant.

The easiest way to find the exact boss you need is:

**Armoury → Set Field Guide → choose a set → Find Boss.**

## Mutant types

- Two-Headed Tyrant — Twin Fang Barrage.
- Rex–Raptor Chimera — Predator Veil / camouflage.
- Abyss Splicer — Venom Tide.
- Ironjaw Abomination — Iron Carapace.
- Void Stalker — Rift Frenzy.
- Frosthowl Leviathan — Shattering Howl.

Mutants change behaviour at roughly 70% and 40% Health.

---

# 8. Sanctuary and recruiting dinosaurs

**W38.0 live companion profiles:** Each owned creature has a stable individual identity even when species match. Open its Sanctuary profile to rename it, inspect its family/favourite-breeder flag, check new credited field deeds and choose only earned cosmetic titles. Historical global wins do not backfill individual records. For the full step-by-step process, see *Companion identities, talent builds and Trophy Hall* above.

The Sanctuary contains the full current roster: **175 species**, including normal prehistoric creatures, expanded groups and six hybrids.

You can filter by:
- Owned
- On mission
- Reserve
- Active pack
- Recruitable
- Hybrids
- Dinosaurs
- Fliers
- Oceans
- Mammals
- Deepwilds
- diet
- and more.

Normal species become recruitable when you reach their unlock stage. Recruitment costs Bones; rarer and later-unlocking creatures cost more.

Hybrids are not normally recruited from the Sanctuary. They are evolved through the **DNA Lab**.

---

# 9. Active pack and saved packs

**W61.1 battle-build activation:** Saved **equipment** loadouts are not the same as saved pack presets. In **Armoury → Saved equipment builds**, choose **Review gear + battle party** to apply the recorded crew and Frontline/Centre/Rear formation *together with* its gear after inspecting both. **Review applying loadout** is gear-only and leaves the current party unchanged. Confirm the review; opening or selecting a slot does not activate anything. See the detailed W61.1 steps above.

Since **W29**, presets also retain the **order** of members in Frontline, Centre and Rear. Applying an ordered preset does not move or replace their gear, alter Growth or change campaign records. Check your order before Trial and Operation fights.

You can have up to **3 active dinosaurs**.

You can save up to **5 pack presets**.

Saved packs:
- remember membership;
- do not move equipment;
- do not automatically replace your active pack when merely selected in the Armoury;
- refuse to apply if a required dinosaur is missing;
- refuse to silently substitute another dinosaur;
- cannot use a dinosaur currently away on a Sanctuary Mission.

Use presets for different purposes, for example:
- Campaign pack
- Guardian pack
- Tanky dungeon pack
- Carnivore damage pack
- Breeding / experimental team

---

# 10. Dinosaur Growth

**Natural Growth** runs from **1% to 100%**. Since **W30**, eligible awakened Prime creatures can separately reach **200% total Growth** without lifting natural/breeding Growth beyond 100%.

Each +1% Growth:
- raises the dinosaur's level by 1;
- adds normal base stats;
- costs Bones.

Current +1% cost:
**current Growth × 110 Bones**.

Example:
- growing from 25% to 26% costs 2,750 Bones;
- later Growth becomes progressively more expensive.

You can:
- buy +1%;
- buy +10%;
- upgrade all owned dinosaurs;
- hold the +1% button for repeated upgrades.

Bulk purchases are atomic: if you cannot afford the entire requested purchase, no partial bulk spend occurs.

## Growth milestones

| Growth | Reward |
|---:|---|
| 10% | Young Hunter — +4% Attack |
| 20% | Hardened Scales — +5% Health |
| 25% | Juvenile Resilience — +12% Health |
| 35% | Refined Claws — +4% Attack |
| 45% | Vital Endurance — +5% Health |
| 50% | Mature Ferocity — +12% Attack |
| 60% | Instinctive Precision — +4% Attack |
| 70% | Ancient Constitution — +5% Health |
| 75% | Elder Instinct — +8% Attack and Health; unlocks Prime |
| 85% | Apex Reflexes — +5% Attack |
| 95% | Titanic Vitality — +6% Health |
| 100% | Fully Grown — +10% Attack and Health |

## W30 Prime Growth (100–200% total)

First reach **100% natural Growth** and awaken Prime. Trial Ranks I–IV unlock the next four +25% tiers in order; the maximum is **200% total Growth**. Each tier grants +5% Attack and Health, max +20%. Prime Growth consumes Bones, and +1%/+10% purchases show the complete price and either fully succeed or do nothing when unaffordable. Rank V does not add a fifth Growth tier.

---

# 11. Prime Awakening

Requirements:
- dinosaur at **75% Growth or higher**;
- **10 Prime Essence**.

Prime gives additional permanent power and is applied per individual dinosaur.

If an old save contains a Prime dinosaur below 75% Growth, the Prime state is preserved but remains dormant until 75%.

## W27–W31 Prime Trials, Masteries and Frontier

1. **Clear stage 10,000**, then complete the five optional Trial ranks (I–III from W27.1; IV Veilstalker and V Frosthowl from W27.2). Watch their Guardian warnings and signature mutation attacks.
2. A rank's first clear grants a fixed prize; only the first **three repeat rewards per rank per week** pay out. Select **one** unlocked Prime Mastery; it changes **Prime Trial fights only**, not campaign damage.
3. After Trial Ranks I–IV, grow eligible awakened Prime companions to higher 25% tiers (up to 200% total Growth); then finish Rank V.
4. **Prime Frontier** opens after stage 10,000 and all five Trial ranks. The five advanced Guardian Hunts require proofs including Prime pack roles, 125% total Prime Growth, a three-piece set, a hybrid, and a cleared Prime Territory Ancient Trail. Check proof status before entering.
5. First clears give fixed Bones, Prime Essence and Shards. Replays cost stamina but award **no duplicate Frontier first-clear rewards, set gear or DNA**. W31.1 adjusts endgame balance without adding a Growth tier.

---

# 12. Talent Trees

**W38.0 live Talent Builds:** Select the specific companion, review a suggested Striker/Bulwark/Balanced allocation or custom ranks, apply the reviewed distribution and save up to three individual presets. Reset/reallocate freely when that companion is not involved in an active or frozen/pending crew assignment; saved metadata itself spends no Bones. Natural Growth still earns at most ten points; Prime Growth never adds talent points. See the W38.0 bundled-feature instructions above.

A dinosaur earns **1 Talent Point every 10% Growth**.

At 100% Growth, a dinosaur has earned **10 total Talent Points**.

Each branch has up to 5 ranks.

## Ferocity
Per rank:
- **+6% Attack**

Max rank:
- +30% Attack

## Fortitude
Per rank:
- **+8% Health**

Max rank:
- +40% Health

## Survival Instinct
Per rank:
- **+3% Attack**
- **+3% Health**
- **+5 flat healing every fourth round**

At Rank 5:
- +15% Attack
- +15% Health
- **25 flat healing every fourth round**

### Important current behaviour

Survival Instinct:
- starts counting from the beginning of combat;
- does **not** wait until the dinosaur is hit;
- triggers on rounds **4, 8, 12, 16...**;
- heals the **most injured living pack member**, not necessarily the dinosaur that owns the Talent.

The current Rank 5 heal is **25 HP flat, not 25%**. At high Health totals this is intentionally documented here because it can look almost invisible on the Health bar.

---

# 13. Permanent mutations

Each dinosaur can equip up to **3 permanent mutations**.

Current mutations:

| Mutation | Diet | Requirements | Cost | Effect |
|---|---|---|---|---|
| Predator's Instinct | Carnivore | Lv 3, stage 1 | 3 Shards + 450 Bones | +13% Attack |
| Serrated Bite | Carnivore | Lv 8, stage 20 | 8 Shards + 1,100 Bones | +19% Attack |
| Iron Hide | Any | Lv 3, stage 1 | 4 Shards + 500 Bones | +16% Health |
| Unyielding Bones | Herbivore | Lv 5, stage 12 | 6 Shards + 850 Bones | +22% Health |
| Herd Fury | Herbivore | Lv 8, stage 35 | 8 Shards + 1,300 Bones | +18% Attack |
| Opportunist | Omnivore | Lv 4, stage 15 | 5 Shards + 750 Bones | +15% Attack |
| Resilient Metabolism | Omnivore | Lv 5, stage 28 | 6 Shards + 950 Bones | +20% Health |
| Prime Resonance | Any | Lv 10, stage 50, Prime required | 14 Shards + 3,000 Bones | +12% Attack and Health |

These traits are permanent in the current system, so do not spend Shards blindly.

---

# 14. Equipment basics

**W61.1 atomic gear and party changes:** Five existing named loadouts now offer **Review gear + battle party** as an alternative to **Review applying loadout**. The first switches formation and equipment together; the second moves equipment only. Both preview exact items, Attack, Health and set effects and fail as a whole if gear/ownership changes or the affected crew is locked by battle, Offline Journey, Ancient Rift or an assignment. Empty saved slots unequip but do not destroy items; saving/removing a preset never changes worn gear. Existing slots work with Web **save format 30**. See the W61.1 how-to at the start of this guide.

Every dinosaur has three equipment slots:

**W40.4 equipment loadouts:** The equipment panel can store **five named exact-item loadouts** for **one to three owned companions**, separate from Talent Builds and saved packs. Review stats and set effects before applying an entire loadout at once. A missing item, unavailable companion or gear worn outside the recorded crew blocks the entire change; saving a preset alone never unequips anything. See the verified W40.4 instructions above.


1. **Weapon / Fang**
2. **Armour / Hide**
3. **Relic**

Equipment belongs to individual items. One physical item cannot be equipped on two dinosaurs at once.

## Item levels

Gear starts at Level 1 and can be upgraded to **Level 10**.

Every additional equipment level adds **18% of that item's base stats**.

Upgrade cost from current gear level L:
- **120 × L Bones**
- **3 × L Stone**

Example:
- Lv 1 → 2: 120 Bones + 3 Stone
- Lv 5 → 6: 600 Bones + 15 Stone

## Inventory capacity

Base capacity:
- **120 equipment items**

Armoury Storehouse:
- Tier I: 140
- Tier II: 160
- Tier III: 180

## Locking gear

The Lock button protects equipment from **Breakdown**.

Locked gear can still:
- be equipped;
- be upgraded.

## Auto Equip

Auto Equip:
- finds better free equipment;
- does not steal items from another dinosaur;
- refuses improvements that would break an active set bonus.

It is intentionally conservative. Manual fitting may still produce a better specialised build.

---

# 15. How to get better weapons, armour and relics

This is one of the most important progression systems.

## Normal campaign enemies

A normal encounter has a **24% chance** to drop equipment.

At later stages, successful drops can roll higher rarity.

## Normal Guardians

Bosses / Guardians **always drop gear**.

If you simply need a better third dinosaur loadout, farming a cleared Guardian is much more reliable than farming ordinary stages.

## Dungeons

A successful full Dungeon clear guarantees one gear drop.

Dungeon gear is useful for filling weak slots:
- early dungeon → Common;
- stage-55 dungeon → Rare;
- stage-120+ dungeons → Epic.

## Mutant Guardians

This is the best source of **equipment sets**.

Every Mutant Guardian run drops a targeted set piece from one of its supported sets.

A 2×, 5× or 10× sweep of a cleared Mutant Guardian can therefore produce **2, 5 or 10 set pieces**, provided you have enough free inventory slots.

## First-clear Mutant artifact

The first clear of a Tier 2+ Mutant Guardian also grants a one-time Tier artifact:
- Sovereign Fang;
- Ancient Carapace;
- or Primal Relic.

These are separate from the normal targeted set drop.

---

# 16. Equipment set farming

## Twinfang
Boss sources:
- Two-Headed Tyrant
- Rex–Raptor Chimera

2-piece:
- **+12% equipment Attack**

3-piece:
- every third round, +25% Attack damage on the set trigger.

## Ironhide
Boss sources:
- Ironjaw Abomination
- Abyss Splicer

2-piece:
- **+15% equipment Health**

3-piece:
- **10% less damage from all enemy attacks**

## Venomheart
Boss sources:
- Abyss Splicer
- Void Stalker

2-piece:
- **+8% equipment Attack and Health**

3-piece:
- every strike adds venom equal to **12% of Attack**

## Lifebloom
Boss sources:
- Frosthowl Leviathan
- Rex–Raptor Chimera

2-piece:
- **+12% equipment Health**

3-piece:
- after attacking, heal the most injured living pack member for **2% of the set wearer's maximum Health**

### Mixing tiers

Set pieces **do not need to come from the same Expedition Tier**.

Example:
- T2 Twinfang Fangs
- T3 Twinfang Carapace
- T4 Twinfang Talisman

still counts as a full 3-piece Twinfang set.

However, higher-tier pieces have much better raw stats, so replace weaker old pieces over time.

---

# 17. Fast gear-farming strategy

If one dinosaur has bad gear:

1. Open **Armoury**.
2. Inspect the weak dinosaur.
3. Use **Sort: Power**.
4. Try **Auto Equip Selected** first.
5. Upgrade any decent existing item that is likely to remain useful.
6. If you need ordinary filler gear:
   - farm a cleared Guardian;
   - or clear the best Dungeon you can reliably beat.
7. If you want a proper set:
   - open **Set Field Guide**;
   - choose the set;
   - press **Find Boss**;
   - clear that Mutant Guardian once;
   - then use 2× / 5× / 10× sweeps when you have stamina and inventory space.
8. Lock good pieces.
9. Break down unwanted gear for Bones and Stone.

### Need Shards as well as gear?

Do **manual Guardian replays** rather than only sweeps.

Sweeps give:
- Bones;
- Prime;
- gear;
- victory/mastery/contract credit.

Manual boss replays additionally pay that boss's repeat Mutation Shards.

---

# 18. Standard craftable gear progression

The Workshop can craft standard equipment, but **Mutant sets and tier-exclusive artifacts are hunt rewards only**.

Useful standard progression:

### Early
- Flint Fangs
- Bone Claws
- Bark Plating
- Stone Shell
- Ancient Amber
- Fern Talisman

### Rare
- Serrated Talons
- Iron Scales
- Guardian Emblem

### Epic
- Emberjaw
- Lava Harness
- Sunken Heart
- Tidal Ripper
- Glacier Mail
- Winter Sigil

### Standard Legendary
- Prime Sovereign Fang
- Primordial Carapace
- Prime Crown

Crafting these is a dependable way to fill a missing slot while waiting for better boss/set drops.

---

# 19. Stamina sweeps

Once a stage has been cleared, you can repeat it using:

- **2× sweep** — 2 stamina
- **2× sweep** — 2 stamina
- **5× sweep** — 5 stamina
- **10× sweep** — 10 stamina

Each run gives the stage's normal:
- Bones;
- Prime reward;
- gear roll;
- victory credit;
- biome mastery credit;
- relevant Weekly/Daily progress.

Mutant Guardian sweeps require enough free equipment space for all guaranteed set drops.

Sweeps are excellent for:
- Bones;
- Prime;
- gear;
- mastery;
- weekly progress.

They are not the method for farming repeat boss Shards.

---

# 20. Ancient Dungeons

**W33.0 introduced playable five-floor dungeons, W34.0 added free practice, and W34.1 reduced paid entry prices:** all 30 routes retain their stage gates and rewards. The original six (Fangwood Depths, Sunken Catacombs, Obsidian Trials, Crystal Labyrinth, Stormscar Gauntlet and Eternal Prime Trial) cost **3 / 4 / 5 / 6 / 8 / 9 stamina in that order**; the 24 later tier-scaled routes cost **9–13 stamina**. Entry costs were halved and rounded up from earlier releases, with stamina charged **once per entire five-floor run**. Check the live route card for the exact stage gate and price. Real dungeons are five battles, not a one-click party-power comparison.

**Try before entering (W34.0):** From a dungeon card, choose **Practice** even for a locked route, or open **Training Grounds → Dungeon Runs**. Run 20 full-route samples for your current formation and up to five presets, inspect floor reach and survivor recovery, then return to Ancient Dungeons. Rehearsal grants no rewards and never alters an in-progress paid run; it does not unlock locked dungeons. Sanctuary Mission companions can be practised, but must return before real entry.

1. Open **Ancient Dungeons** after clearing the route's campaign stage. Review stamina, reward/gear tier and your **ordered battle pack**. Companions currently on Sanctuary Missions must return before entry.
2. Enter to **spend the route's stamina once** and lock the current team, equipment, combat bonuses, five floors and reward roll. You can change your outside party later without changing the frozen expedition.
3. Start and win each floor in the **normal combat engine**. Floors 3 and 5 are elite and Guardian fights. Health persists, surviving team members heal **20% of max Health** after each non-final win, and downed companions remain unavailable. Existing weapon/set effects and Guardian telegraphs apply.
4. Continue from a **between-floor checkpoint** after a reload; however, reloading **during** an active battle interrupts the attempt and only lets you retreat. If someone in the saved crew is sent on a Sanctuary Mission, they must return before another floor can start.
5. On full clear, claim Bones, Prime Essence, Mutation Shards and gear **once**. Tier 2–10 routes award one **non-set tier-appropriate Legendary**, gated by the campaign stage cleared at entry. First-clear Shards remain once-only; Tier 1 keeps its established gear pool.
6. If inventory space, duplicate gear identity or wallet validation prevents collection, **the whole claim remains pending**; resolve the problem and collect later. On defeat or retreat, only **floor-proportional consolation Bones** are awarded: `floor((full Bones / 2) × cleared floors / 5)`. You receive no Essence, Shards, gear or stamina refund.

**Persistence and compatibility:** W33.0 uses **Web save format 15**; existing dungeon records and earlier campaign progress carry forward from format 14 without retroactive payouts. Runs are saved between floors, and pending completed-run rewards survive loading. Do not import this save into older Web builds or into World/Desktop. For the exact route balance, see [Web patch notes](/web/patch-notes/) and the [verified W33.0 guide above](#w33-0-playable-dungeon-expeditions).
---

# 21. Titan Hunts

After clearing a biome's stage 50, its Titan Hunt unlocks.

Titans are separate from Mutant Guardians.

A Titan has **3 power phases**.

Rules:
- costs stamina;
- Titan cost is now deliberately capped: biomes 1–4 cost 12, 5–8 cost 15, 9–12 cost 18, 13–16 cost 21, and 17–20 cost 24 stamina;
- one successful Titan victory per biome per **AEST (UTC+10) day**;
- failed attempts can be retried if you have stamina;
- victory gives Bones, Prime and Shards.

## Titan Trophy Aura

Each **different biome Titan** defeated gives a permanent:
- **+1% Attack aura**

Maximum:
- **+15%**

That makes Titan Hunting a useful long-term account progression system.

---

# 22. Biome Mastery

Campaign wins and stamina sweeps count toward the current biome's Mastery.

Titan victory also grants extra local mastery wins.

Milestones:

| Wins | Rank | Reward |
|---:|---|---|
| 5 | Trail Scout | 650 Bones, 1 Prime, 1 Shard |
| 15 | Wildlands Veteran | 1,850 Bones, 2 Prime, 3 Shards |
| 30 | Biome Protector | 4,200 Bones, 4 Prime, 5 Shards |
| 60 | Apex Pathfinder | 8,500 Bones, 8 Prime, 10 Shards |
| 100 | Eternal Conqueror | 20,000 Bones, 15 Prime, 20 Shards |

These rewards exist separately for each biome.

---

# 23. Outpost gathering skills

**W40.4 Fieldwork and targeted recovery:** Operations adds region-specific standing/research and persistent Field opportunities; the Fossil Archive now offers kit-plus-1-Stone targeted Recover plans for 166 natural species after Biology I and the relevant cleared stage. Full extractions matter; partial returns do not grant completion honours or Field standing. See the W40.4 section for research costs, weather limits and fossil duplicate rules.

There are four Outpost skills:

- Fossil Excavation
- Foraging
- Quarrying
- Crafting

Maximum skill level:
- **50**

Gathering continues while you are away, up to an **8-hour offline cap**.

Crafting and gathering can run at the same time.

The Homestead shows separate **Bones**, **Herb** and **Stone** plots. Each remembers its selected gathering site and partial cycle, but one shared worker operates only one plot at a time. Opening a plot previews its current site. You can assign the worker directly from a paused plot card; **View locations** opens the selector when you want a different unlocked site. Ready cycles can be collected from the active plot card or the existing **Collect** button; both use the same worker collection action. Switching workers collects completed cycles and preserves unfinished progress. Plot selection does not add production: gathering rates, total output, mastery and the 8-hour offline cap remain unchanged.

## Fossil Excavation

| Level | Location | Base output |
|---:|---|---|
| 1 | Fossil Quarry | 10 Bones / minute |
| 10 | Amber Bonebeds | 15 Bones / minute |
| 25 | Titan Graveyard | 22 Bones / minute |

## Foraging

| Level | Location | Base output |
|---:|---|---|
| 1 | Forager's Route | 1 Herb / minute |
| 10 | Moonmoss Grove | 2 Herbs / minute |
| 25 | Ancient Bloom Basin | 3 Herbs / minute |

## Quarrying

| Level | Location | Base output |
|---:|---|---|
| 1 | Ancient Stone | 1 Stone / 2 minutes |
| 10 | Basalt Cut | 2 Stone / 2 minutes |
| 25 | Deepwild Quarry | 3 Stone / 2 minutes |

## Skill Mastery

Completed actions also increase Mastery.

| Actions | Rank | Gathering bonus | Crafting bonus |
|---:|---|---:|---:|
| 50 | Practised | +10% yield | -5% time |
| 250 | Skilled | +20% yield | -10% time |
| 1,000 | Master | +30% yield | -15% time |

Switching gathering locations does not throw away completed work. Completed cycles are collected and unfinished cycle progress is preserved.

## W28 Expedition Operations and Fossil Research

**Operations are not passive Sanctuary Missions.** From a cleared/visited region choose Survey, Hunt, Recover, Escort or Explore. Preview route conditions, crew, kit and payout **before dispatch**, because dispatch freezes them. Fight nodes, **extract** secured cargo or continue toward deeper objectives. Logistics research unlocks five-node Deep Routes; Ancient Studies enables named-Guardian Ancient Trails. Interrupted nodes cannot be replayed for duplicate rewards; extraction credits cargo only once and never deletes your companions or gear.

Research up to **four fossil types per species**. Unique finds count toward milestones; duplicate specimens produce Insight for Biology, Logistics, Craftsmanship, Guardian and Ancient research. This system does not alter the natural 100% Growth cap.

**W35 Ancient Hunts build on this research, not on passive missions:** fully extract the Hunt region's Survey/Recover and five-node Ancient Trail, research Ancient Studies I–III and unique fossil fragments, then pay the one-time weakness Insight analysis. Go to **Operations → Ancient Hunts** for the checklist, live crew/stamina preview and the separate start-battle action. Entry freezes the party and costs 25–45 stamina; prepared entries resume after reload, but a reload while fighting interrupts the attempt. Collect first-clear Codex, crest and relic-blueprint rewards only after you have room for the entire cargo. See W35.0's full proof table and combat mechanics above.

## W32 Challenge Board — detailed Operations walkthrough

The **Challenge Board** is a new tab within the **Web Operations** screen, not a World/Desktop Expedition Lodge mission. Choose one of the five contracts, an eligible region and up to three companions in Frontline/Centre/Rear formation order. The game checks contract restrictions before dispatch: solo, herbivores only, no active Prime, no set equipment on the selected crew, or exactly three active Prime companions. Locked contracts show their stage requirement (1, 100, 1,000, 4,000 or 10,000). The selected party and its equipment are snapshotted when you dispatch, and Challenge contracts have no optional supply kit.

Challenge fights use the latest campaign tier you've reached in that region. The same contract/region/stage gives a repeatable route. After an Operation victory, **FIELD CARGO SECURED** shows the actual Bones/fossil find; it does **not** mean rewards have entered your wallet. Return to Operations and choose **Extract**. Clear all nodes and extract for the permanent cosmetic medal. Earlier extraction can secure cargo without granting the medal; retries, best cleared nodes and medals are recorded in Web save format 14. A live Operation battle no longer switches to interrupted merely because it is being played, while reloading mid-combat preserves previously completed-node cargo for safe extraction.

---

# 24. Workshop and crafting queue

Crafting generally uses:
- Bones;
- Herbs;
- Stone.

**W35 earned relic blueprints and Archive Field Tonics also require Research Insight.** Review the complete per-recipe material and Insight cost before confirming. New accepted orders reserve Insight along with other materials, and cancellation of an uncollected order refunds it. Existing queued orders retain their original identity, costs and completion times.

Materials are **reserved immediately** when you accept an order.

The queue runs sequentially.

Completed items remain safely waiting until you collect them.

If the gear inventory is full, completed equipment is **not deleted**.

## Queue capacity

Base:
- **1 order slot**

Two slots:
- Crafting level 15 **OR**
- Workbench Tier I

Three slots:
- Crafting level 30 **AND**
- Workbench Tier II or better

## Batch sizes

Recipes can be queued in:
- ×1
- ×5
- ×10

## Cancelled orders

Cancelling an uncollected order:
- returns all reserved materials;
- grants no Crafting XP.

## Crafting speed

Crafting Mastery and Workbench upgrades both reduce new order time.

Existing orders keep the duration they had when they were accepted.

## Gear unlocks

Workshop gear recipes become available after you clear the campaign stage shown on the recipe. Reaching that stage is not enough; the stage must be completed. Dungeon rewards follow the same campaign limit and cannot give gear ahead of your cleared stage. Any gear order already in the queue remains safe and can still be collected.

---

# 25. Important Workshop utility crafts

## Field Tonic
- +25 stamina
- shares 30-minute tonic cooldown

## Archive Field Tonic and Ancient relics — W35.0

After reaching **Crafting 5** and **Biology I**, buy and craft an **Archive Field Tonic** at Workshop with **250 Bones, 4 Herbs and 2 Insight**. Its 45-second job awards 25 Crafting XP, uses normal stored-tonic inventory and shares tonic recovery cooldown. This is a separate recipe; older Field Tonic orders are unaffected.

The five **Ancient Hunt blueprints** are awarded **once, on collection of each Hunt's first victory**, rather than from normal loot. Once earned, the Workshop lists Mossguard Sigil, Ashen Heart, Monarch Pearl, Stormcall Charm and Riftback Compass. You still need cleared stage, Crafting 20/25/30/35/40 and the previewed Bones/Herbs/Stone plus Insight cost (3/4/5/6/7). After crafting, **equip** the relic manually. Legendary status does not make its signature passive scale with upgrade level.

## Razor Claws
Each tier adds:
- **+10% camp damage contribution**

## Scale Guard
Each tier adds:
- **+12% camp Health contribution**

These older camp upgrades still contribute to pack combat power.

---

# 26. Outpost facilities

There are three permanent facilities, each with three tiers.

## Armoury Storehouse

Effect:
- +20 equipment slots per tier.

| Tier | Requirement | Cost |
|---|---|---|
| I | Stage 26, Quarrying 5 | 600 Bones, 10 Herbs, 20 Stone |
| II | Stage 101, Quarrying 15 | 1,800 Bones, 30 Herbs, 60 Stone |
| III | Stage 251, Quarrying 30 | 4,500 Bones, 80 Herbs, 140 Stone |

## Artisan Workbench

Effect:
- new orders are 5% faster per tier.

| Tier | Requirement | Cost |
|---|---|---|
| I | Stage 51, Crafting 5 | 900 Bones, 20 Herbs, 30 Stone |
| II | Stage 151, Crafting 15 | 2,400 Bones, 50 Herbs, 80 Stone |
| III | Stage 351, Crafting 30 | 6,000 Bones, 120 Herbs, 180 Stone |

## Nursery Shelter

Effect:
- new egg incubation is 10% faster per tier.

| Tier | Requirement | Cost |
|---|---|---|
| I | Stage 51, Foraging 5 | 800 Bones, 30 Herbs, 15 Stone |
| II | Stage 151, Foraging 15 | 2,200 Bones, 80 Herbs, 45 Stone |
| III | Stage 351, Foraging 30 | 5,500 Bones, 180 Herbs, 100 Stone |

Facility upgrades do not retroactively speed up an already-running crafting job or egg.

---

# 27. Breeding and Hatchery

Breeding is normal-species breeding. It does **not** create hybrids.

## Requirements

Two parents must:
- both be owned;
- be different dinosaurs;
- share the same **diet**;
- both have at least **25% Growth**;
- not be away on Sanctuary Missions;
- not be resting from previous breeding.

Cost:
- **1,400 Bones**
- **3 Herbs**

Parent recovery:
- **6 hours**

Egg capacity:
- **2**

Hatched offspring capacity:
- **20**

## Offspring species

The offspring has a:
- 50% chance to use Parent A's species;
- 50% chance to use Parent B's species.

Parents do not need to be the same species.

## Hatchling Growth Attack bonus (W26.25)

Hatched dinosaurs gain an additional **+2% Attack at every 10% Growth milestone**, capped at **+20% Attack at 100% Growth**. This stacks with inherited genes, is reflected in the Hatchery/Growth and Sanctuary stats, and applies to existing hatchlings automatically based on their saved Growth.

## Genes

Current genes:

### Apex Instinct
- +8% Attack

### Ancient Hide
- +10% Health

### Adaptive Nature
- +4% Attack and Health

The hatchling inherits one gene contribution from each parent.

## Mutation inheritance

If compatible parent mutations exist:
- total mutation-inheritance chance is **28%**.

Otherwise:
- no mutation is inherited.

## Incubation

Base incubation:
- **45 minutes**

Average parent Growth reduces the base time in 5-minute steps for each 25% bracket.

Nursery Shelter then reduces new incubation by:
- 10%
- 20%
- 30%

Minimum incubation:
- **15 minutes**

## Favourites

Up to **12** breeding-stock favourites.

Favouriting:
- sorts/organises breeders;
- does **not** improve genes, mutations or odds.

## Lineage

Hatchlings keep stable parent IDs.

The Family Record can show:
- parents;
- grandparents;
- siblings;
- offspring;
- generation.

Renaming a hatchling does not break lineage.

---

# 28. Sanctuary Missions

Sanctuary Missions use **reserve dinosaurs**.

Active battle-party dinosaurs cannot be dispatched.

Crew size:
- **1 or 2 companions**

There is no permanent dinosaur death from these missions.

Mission rewards are fixed when you dispatch the crew.

## Mission slots

- Start: **1**
- after 5 completed missions: **2**
- after 20 completed missions: **3**

## Mission routes

| Mission | Unlock | Time | Base reward |
|---|---|---:|---|
| Fernwood Foraging | Stage 1 | 15m | 40 Bones, 6 Herbs |
| Fossil Recovery | Stage 51 | 30m | 120 Bones, 4 Stone |
| Outpost Supply Run | Stage 251 | 60m | 240 Bones, 12 Herbs, 6 Stone |
| Guardian Reconnaissance | Stage 1,001 | 120m | 600 Bones, 16 Herbs, 12 Stone |
| Amber Trail Survey | Stage 2,001 + 10 missions | 4h | 1,200 Bones, 30 Herbs, 18 Stone |
| Ancient Quarry Expedition | Stage 4,001 + 20 missions | 8h | 2,800 Bones, 20 Herbs, 48 Stone |
| Riftwatch Patrol | Stage 6,001 + 35 missions | 4h | 3,600 Bones, 36 Herbs, 30 Stone |
| Prime Frontier Expedition | Stage 8,001 + 50 missions | 8h | 8,000 Bones, 50 Herbs, 60 Stone |

## Mission bonuses

Growth:
- +5% per 25% average Growth bracket.

Preferred roles:
- +5% for each crew member whose role matches the route.

Two-dinosaur team:
- +10%.

Route Mastery:
- 5 completions: +5%
- 15 completions: +10%
- 30 completions: +15%

Maximum bonus:
- solo: up to 40%
- two-dinosaur team: up to 55%

## Recall

You can recall an unfinished mission safely.

Recall:
- returns the dinosaurs;
- gives **no reward**.

Once a mission is complete, collect it instead.

---

# 29. Daily Login Rewards

Primalbound now has a **7-day login reward cycle**.

Rules:
- one reward can be claimed per **AEST (UTC+10) calendar day**;
- the game day changes at **00:00 AEST**;
- missing a day **does not reset the cycle**;
- missing several days does not skip rewards — you simply continue from the next unclaimed day;
- after Day 7, the cycle returns to Day 1;
- login rewards contain normal game resources only, not exclusive dinosaurs or permanent paid-style power.

| Day | Reward |
|---:|---|
| 1 | 500 Bones |
| 2 | 8 Herbs |
| 3 | 12 Stone |
| 4 | 3 Prime Essence |
| 5 | 5 Mutation Shards |
| 6 | 1,000 Bones + 10 Herbs + 15 Stone |
| 7 | 2,000 Bones + 6 Prime Essence + 10 Mutation Shards |

The claim panel appears on the **Outpost overview**.

Primalbound deliberately uses **AEST (GMT+10 / UTC+10)** as a fixed game clock, so daily resets do not move with daylight saving.

---

# 30. Daily Hunting Contracts

Reset:
- **00:00 AEST (UTC+10)**

Current daily tasks:

### Prehistoric Hunter
- Win 3 battles
- 250 Bones + 1 Prime

### Expedition Veteran
- Complete 3 stamina sweep runs
- 400 Bones + 2 Prime

### Apex Predator
- Win 8 battles
- 900 Bones + 3 Prime

The 3-win and 10-win tasks can both be completed in the same day.

Use **Claim Ready** in the Journal to collect every completed, unclaimed daily reward at once. Incomplete and already claimed missions are skipped.

---

# 31. Weekly Field Contracts

Reset:
- **Monday 00:00 AEST (UTC+10)**

You do not need to accept them first. Valid actions automatically progress the current week's board.

## Trails of the Wild
20 campaign wins.
Reward:
- 2,500 Bones
- 5 Prime

## Stock the Outpost
120 completed gathering cycles.
Reward:
- 1,200 Bones
- 8 Herbs

## Tools of Survival
Collect 8 crafted items.
Reward:
- 1,500 Bones
- 10 Stone

## A New Bloodline
Hatch one egg.
Reward:
- 2,000 Bones
- 5 Shards

## Weekly Survey
Win 10 encounters in the featured biome.
Reward:
- 2,000 Bones
- 5 Prime

## Anomaly Watch
Unlocks at Stage 1,001.
Defeat 2 Mutant Guardians.
Replays and sweeps count.
Reward:
- 5,000 Bones
- 8 Prime
- 10 Shards

Unclaimed weekly rewards expire when the board resets. Primalbound uses a fixed **AEST / UTC+10 game clock** for these reset systems; it does not shift for daylight saving.

---

# 32. Expedition Journal (W36.0; W38.0 Trophy Hall and Region links)

**W38.0 adds a cosmetic Trophy Hall (up to six earned exhibits) and direct Regional Outlook board links from Region records.** Hall exhibits do not unlock or pay out activities, and region links cannot bypass stage gates. See the W38.0 section for full usage.

**The Expedition Journal is a searchable directory of nine sections:** Creatures, Regions, Guardians, Fossils, Expeditions, Ancient Hunts, Lineages, Research and Trophies. Open it from the Outpost. Use search, status filtering and 24-item pages to locate existing records; Guardians additionally support a tier filter. Click a record to open its existing Codex, Archive, Family, research or Hunt screen, or preview an eligible Guardian. **Locked Guardians stay locked**; visiting an entry never progresses the campaign or collects ready rewards. Journal search and filters remain selected when returning from a linked activity during the same visit.

**Ready work is still manually collected** on its original screen. Check returned Sanctuary Missions, hatch-ready eggs, finished Workshop orders, expedition/dungeon cargo and held Ancient Hunt rewards from the Journal summary, then use the destination's normal collection/verification button. The Journal doesn't create duplicate payouts or alter expedition entry rules.

**Journey milestones** are still available as a tab inside the same Journal, with their original 30 permanent milestones across five chapters:

## Into the Wilds
Campaign milestones:
- 10
- 50
- 250
- 1,000
- 5,000
- 10,000 stages

## A Living Sanctuary
Collection and breeding:
- 5 species
- 15 species
- 30 species
- one 100% dinosaur
- three 100% dinosaurs
- first hatchling

## Life at the Outpost
Fieldwork:
- 50 gathering actions
- 250 actions
- 1,000 actions
- skill level 10
- skill level 25
- skill level 50

## Tools of the Trade
Workshop:
- first crafted item
- 10 crafted items
- 50 crafted items
- one Level 5 gear item
- one Level 10 gear item
- 3 locked/protected gear items

## Against the Ancients
Endgame:
- 100 campaign wins
- 5 dungeon clears
- first Titan
- 5 different Titans
- first hybrid
- first complete 3-piece set

Journey milestones remain earned even if you later change equipment.

You can pin one Journey objective to your Outpost. The Outpost Journey shortcut opens this milestones tab directly; the original manual claim actions and saved pins are retained.

---

# 33. Creature Codex

The Codex tracks the current species roster. **In W36.0**, the Expedition Journal's Creatures section can navigate here to a selected existing species; the Codex remains the authoritative place to examine species details and gene/mutation carriers.

It shows:
- owned / missing;
- recruitable state;
- best Growth;
- best level;
- Prime count;
- generation;
- diet;
- role;
- ability;
- unlock stage;
- rarity/group;
- portrait coverage.

Owned species also show their inherited/pass-on gene pool, the existing effect for each gene, and a unique owned-species carrier count. Use the gene filter to find owned species with Apex Instinct, Ancient Hide or Adaptive Nature; it works alongside the other Codex filters. Owned species also show recorded active mutations, their existing effects and unique owned-dinosaur carrier counts; the mutation filter works alongside the other Codex filters. These profiles and filters are read-only and do not change genes, mutation effects, breeding odds, progression, resources or saves.

Collection markers appear at:
- 25 species
- 50 species
- 100 species
- full Codex

These Codex milestone markers are currently informational rather than separate payout rewards.

---

# 34. Genetic Laboratory and boss DNA

Mutant Guardian first clears can provide **boss-specific DNA**.

DNA is first-clear only for each individual mutant stage.

Replaying the same cleared mutant does not duplicate that stage's DNA.

If you completed mutant stages before the DNA feature existed, the Genetic Lab can recover eligible past DNA retroactively.

## DNA amount by Expedition Tier

- Tier 2–3: 2 DNA per first-clear mutant
- Tier 4–5: 3
- Tier 6–7: 4
- Tier 8–9: 5
- Tier 10: 6

The DNA type belongs to the specific mutant boss.

---

# 35. Hybrids

Hybrids are created in the Genetic Lab, not through normal breeding.

| Hybrid | Boss DNA | Unlock | DNA | Shards | Bones |
|---|---|---:|---:|---:|---:|
| Bicephalon | Two-Headed Tyrant | 1,001 | 6 | 20 | 120,000 |
| Veilstalker | Rex–Raptor Chimera | 1,001 | 8 | 35 | 360,000 |
| Tidefang | Abyss Splicer | 2,001 | 10 | 50 | 1,080,000 |
| Ironhide | Ironjaw | 3,001 | 12 | 65 | 3,240,000 |
| Nightfall | Void Stalker | 4,001 | 14 | 80 | 9,720,000 |
| Frostbane | Frosthowl | 5,001 | 16 | 95 | 29,160,000 |

The Genetic Lab shows hybrids by their correct in-game names, including **Veilstalker**. W26.27 improved hybrid portrait/component-species artwork across game screens without changing owned hybrids or save identities.

Once evolved, hybrids:
- join the Sanctuary;
- can grow;
- can equip gear;
- can join battle packs.

---

# 36. Training Grounds

**W34.0 divides Training Grounds into Campaign & Prime Trials and Dungeon Runs.** All practice is free: **no stamina, currency, XP, loot, DNA, contracts, dungeon records or campaign progression** is earned, and real encounters, saved equipment and saved dungeon runs are untouched.

## Campaign & Prime Trials

Use **Campaign & Prime Trials** to test a current or saved battle pack against stages 1–10,000, ordinary fights, Guardians and Mutants, plus optional Prime Trial previews (introduced with W27.1). Each report runs **20 deterministic samples** and summarises wins/losses, damage, healing, survivor Health, winning rounds and a replay. Practising a Prime Trial does not claim rank rewards or unlock a mastery.

## Dungeon Runs — W34.0

1. In **Training Grounds**, switch to **Dungeon Runs**; alternatively select **Practice** on a dungeon card. **All 30 routes** are available for preview, even when the real route is locked. Routes are grouped by Expedition Tier.
2. Select the current **Frontline / Centre / Rear** formation and as many as **five saved presets**. The simulation uses each pack's **currently equipped gear, Growth, genes, talents, Prime and global combat bonuses**; it does not strip or move items.
3. Start the run. For each pack, **20 seeded full-route samples** attempt floors 1–5. Each starts fresh at full Health. Floor 3 remains elite; floor 5 remains Guardian. Survivor Health carries over and recovers 20% maximum between non-final floors; downed members stay down. A **120-round cap per fight** marks a stalled sample unresolved rather than a win.
4. Compare **full clears, defeats, unresolved samples, average floors and stopping floor**, floor-by-floor reach and clear counts, Health before rest and actual recovered HP. The **first sample** has a floor-by-floor round replay, including targeting and warnings. These samples compare loadouts; do not mistake them for calibrated real-world win odds.
5. Changing formation or Sanctuary Mission assignments invalidates affected reports; run practice again after modifying your team. Away companions **may be rehearsed without recall**, but are **ineligible for actual paid dungeon entry** until home. A real saved dungeon checkpoint stays untouched.

**Compatibility:** Dungeon Practice requires no new save fields. **W34.0 remains Web format 15**, with no reset or migration from W33.0. This practice simulator is unrelated to the World/Desktop 3D Training Yard.

---

# 37. Saves, cloud accounts and recovery (W40.5)

Primalbound Web can keep a **Device Save** in this browser and, where account services are available, a separate **Cloud Save**. Cloud account login uses a username/password separate from Hollow Valley or Steam accounts. **These saves do not merge automatically.** Desktop/World has a separate save system and does not automatically share these characters or resources.

## Current save safety — W40.5

The latest verified Web schema is **format 23** (unchanged by W40.5). W40.5 protects the independent Device Save when account sign-in expires or the player changes accounts; local account copies can be loaded without signing in or uploading, and unsafe sign-out/replacement stops on stale or unreadable device data. W40.4 device upgrades keep the prior local recovery copy and cloud upgrades retain the exact previous cloud revision; large history and Fossil Archive records are stored compactly. Always export a Device JSON and a confirmed Cloud History backup before switching versions, moving accounts or importing data. Review stale-tab and invalid-save warnings. Older Web clients must **not** load format-23 campaigns. World/Desktop's local saves cannot be converted or merged.

## Protected W27–W40.5 format migrations

Web milestones progress through **8 → 9 → 10 → 11 → 12 → 13 → 14 → 15 → 16**: W27.1 to W31 established formats 8–13; W31.1/W31.2 kept 13; W32.0 added Challenge Expedition records in format 14; **W33.0 adds persistent five-floor dungeon runs in format 15**, while **W34.0 Dungeon Practice is simulation-only and retains format 15 with no migration; W34.1 changes only paid dungeon entry stamina and retains format 15, checkpoints, pending cargo and earned clears; **W35.0 migrates format 15 → 16** to store bounded Ancient Hunt proof, active-entry/report and first-clear records without overwriting old Operations, Dungeon cargo, workshop queues or existing campaigns**. Existing dungeon clears, attempts and best floors migrate intact, without back-paying earlier rewards. Completed reward cargo may remain pending until it can be collected safely, and reloading during an active dungeon fight permits retreat rather than replaying that floor. **W36.0 keeps format 16** and indexes existing records without a migration or automatic reward collection. **Never downgrade** a format-16 save into an older Web client (and do not open format-15 saves in clients older than W33): export the Device Save and confirmed Cloud History revisions first, follow stale-tab warnings and keep recovery copies. World/Desktop has unrelated local profile files and no automatic Web account conversion.

**W40.5 compatibility note:** There is **no Web save-format change beyond 23**. Existing account saves, disconnected account copies and the separate device slot remain distinct across session loss, sign-out, cloud switching, explicit import and local recovery. If verification fails, download/export and inspect the current save instead of overwriting another slot. The W40.4 format-23 migration rules above still apply; World/Desktop schema 330 is unrelated.

## Starting or reconnecting a cloud account

1. Open **Player Account** and sign in or create a Web account where available.
2. Compare the current Device Save with the Cloud Save. If they differ, choose deliberately whether to **load the Cloud Save** or **upload the Device Save**.
3. If prompted before loading cloud progress, review the warning. The current device campaign is retained separately and verified before replacement. Signing out returns you to device progress.
4. Do not assume your cloud copy contains recent unsynced device changes. The Account status shows whether cloud syncing is connected and whether backup warnings need attention.

## Download a save before major changes

- **Legacy & Saves → Export Save:** downloads the current device campaign as JSON.
- **Player Account → Download Device Save:** also downloads the current device campaign separately from cloud history.
- **Account History → Download Saved Cloud Backup:** downloads the last **confirmed** cloud revision; unsynced device-only changes are excluded.
- **Account History → Earlier revisions:** download an older saved cloud version as JSON without restoring it.

Keep these downloaded JSON files somewhere safe before changing browsers, domains, devices or account saves. Import validates the file before replacing progress. Device-local storage belongs to a particular website address and browser; it does not automatically follow a site move.

## Cloud history and rollback

Cloud history can retain **up to 10 previous revisions**. Routine synchronization creates a new history recovery point no more often than about **once every six hours**, helping older restore points survive frequent autosaves. An explicit restore also preserves the save it displaces.

To restore an older cloud revision, open **Account History**, review the target and confirm. Cloud history restoration waits for the latest device progress and synchronisation checks before proceeding; saves/account changes are paused while it runs. The game verifies a local copy of your existing campaign first. If the copy cannot be confirmed, or a delayed save would conflict, recovery stops rather than replacing progress. Cloud restoring is not the same as simply downloading a backup.

## Restore an earlier device campaign

In **Legacy & Saves**, use the appropriate recovery panel:

- **Previous Save Before Last Replacement:** review, download or restore the valid device save kept before your latest import **or local account recovery**. The replacement preserves the campaign you are leaving as the newest recovery copy. This action does not upload to or replace the cloud.
- **Cloud Restore Copies:** review verified device snapshots kept before a cloud-history rollback; download them or restore one to this device. Restoring a device copy leaves cloud progress unchanged. Remove a saved copy only after downloading it, using the confirmation.
- **Device Recovery Copies:** download preserved raw copies if the game encountered unreadable or unrecognised browser save data. Raw copies are for safekeeping and may not be valid imports.

A save import must first verify a copy of the current device save. If that backup fails, importing stops without replacing current progress. **Never use Reset or repeated imports to bypass an unresolved storage/recovery warning.**

## Local account backup while offline

If the cloud cannot be reached, the Account panel may offer **Load Local Account Copy** saved in this browser, or **Restore an Unsynced Local Backup** when signed in. Before applying it, the game shows available details such as Stage, Bones and saved time, confirms the current device campaign has a recovery copy, and checks that the source and device saves did not change during review. This loads progress on the **device only**; upload to Cloud later only if you choose to.

## If the browser warns about saving

- A **Device Save** or **Backup** warning means the browser could not confirm a write or local recovery copy. Download the current save if offered; do not assume visible progress was safely persisted.
- For an **unreadable save**, preserve and download the original raw data before continuing. The game may pause autosaving and cloud replacement until you resolve it.
- For a **save created by a newer version**, update the Web game before importing or restoring it. Older clients block incompatible saves and cloud downgrades; an incompatible newer cloud backup may still be downloaded for safekeeping.
- For a **Save Conflict** across tabs, the stale tab pauses device writes. Download that tab's progress if needed, then use **Reload Latest Save**. Avoid playing the same device campaign in multiple active tabs.
- If a save has moved to another website address, export JSON on the old address and import it on the new address before deliberately uploading it to the correct cloud account.

Cloud, browser recovery and storage services can fail; keeping occasional external JSON backups is still recommended.

---

# 38. Legacy screen

Legacy currently contains:
- lifetime milestone summary;
- Daily Hunting Contracts;
- device save export/import;
- previous-save, cloud-restore and raw recovery copies when available;
- reset tools. **Export a backup and review warnings before resetting.**

VIP/supporter purchases are **not currently enabled**.

---

# 39. Recommended progression path

## Very early game — stages 1–50

Focus on:
- keeping 3 active dinosaurs;
- Growth;
- first Talents;
- basic crafted equipment;
- Fossil Excavation / Foraging / Quarrying;
- Fangwood Dungeon after Stage 10;
- recruiting useful early species.

Do not spend all Shards immediately. Permanent mutations are valuable later.

## Early-mid game — stages 50–250

Focus on:
- filling all 3 gear slots on each active dinosaur;
- getting gear to useful levels;
- unlocking better gathering nodes;
- starting Breeding;
- upgrading Storehouse / Workshop / Nursery;
- clearing stronger Dungeons;
- working toward 75% Growth and Prime;
- building alternate saved packs.

## Late Tier 1 — stages 250–1,000

You should be developing:
- full Levelled equipment;
- Growth milestones;
- Prime dinosaurs;
- mutations;
- stronger species;
- Titans and biome mastery;
- Workshop skill;
- hatchlings/genes;
- Weekly/Journey progress.

Try to enter Tier 2 with a stable three-dinosaur team rather than one overpowered dinosaur carrying two weak companions.

## Tier 2 — stage 1,001+

This is where the major endgame loop begins.

Priorities:
- Mutant Guardians;
- set farming;
- first-clear DNA;
- Guardian Reconnaissance Sanctuary Missions;
- Anomaly Watch Weekly Contract;
- Tier 2 artifacts;
- full 3-piece sets;
- hybrid preparation.

## Higher Expedition Tiers

Continue replacing lower-tier gear with higher-tier versions.

Even if an old set gives the correct 3-piece bonus, later-tier pieces have dramatically larger raw stats.

Use:
- Titan aura;
- full Growth;
- Prime;
- Talents;
- Mutations;
- genes;
- equipment sets;
- higher-tier species/hybrids;
- facilities;
- skill Mastery;
- Expedition Ascension.

---

# 40. If you are stuck on a stage

Use this checklist in order.

### 1. Check active party
Are all three active slots filled?

### 2. Check Pack Power
Compare your Pack Power against enemy threat.

### 3. Check Growth
Are your main dinosaurs far behind their current Growth potential?

### 4. Spend Talent Points
Unused points provide no benefit.

### 5. Check equipment slots
Does every dinosaur have Weapon + Armour + Relic?

### 6. Upgrade equipment
Level 1 gear can often be made substantially better cheaply.

### 7. Use Auto Equip
Then inspect manually.

### 8. Check set bonuses
Do not accidentally break a good 2/3-piece set.

### 9. Consider mutations
A good permanent mutation can be a major jump.

### 10. Awaken Prime
At 75% Growth if you have Essence.

### 11. Improve team synergy
A Tank + attacker or Support + Tank/Brawler can outperform three random high-stat dinosaurs.

### 12. Farm a better Guardian / Mutant
Gear is often the bottleneck.

### 13. Fight Titans
Unique Titan kills add permanent Attack aura.

### 14. Use Training Grounds
Compare packs without spending anything.

---

# 41. Common mistakes

## Using only one strong dinosaur
Pack systems reward having a proper team.

## Ignoring reserve dinosaurs
Reserves can run Sanctuary Missions while your main pack fights.

## Farming normal enemies for gear
Normal enemies only have a 24% gear chance. Cleared Guardians are more reliable.

## Expecting sweeps to farm Shards
Sweeps do not award repeat boss Mutation Shards. Manually replay bosses when Shards are the goal.

## Breaking a full equipment set
Use the comparison warning before replacing a piece.

## Salvaging good gear accidentally
Use gear locks.

## Spending every Shard early
Mutations are permanent and hybrids need Shards later.

## Forgetting free Stamina recovery
Use Daily Rest before paying for a tonic if appropriate.

## Leaving gathering capped
Gathering stops accumulating after 8 hours until collected.

## Assuming breeding requires the same species
Parents only need the same diet. Offspring is one of the two parent species.

## Expecting breeding to make hybrids
It cannot. Hybrids require Mutant DNA and the Genetic Lab.

## Sending battle-party dinosaurs on missions
Sanctuary Missions use reserve companions.

## Forgetting Weekly reset
Weekly rewards must be claimed before Monday 00:00 AEST (UTC+10).

## Moving websites without a backup
Export the JSON first.

---

# 42. Best current ways to increase power

If the goal is simply **get stronger**, roughly prioritise:

1. Fill all three active party slots.
2. Equip all three slots on every active dinosaur.
3. Growth.
4. Spend Talent Points.
5. Upgrade good equipment.
6. Complete useful 2-piece / 3-piece sets.
7. Mutations.
8. Prime.
9. Team synergy.
10. Titan Trophy Aura.
11. Better/higher-tier equipment.
12. Genes / strong hatchlings.
13. Stronger species and hybrids.
14. Expedition Tier Ascension.

There is no single mandatory build. Different roles and sets solve different problems.

---

# 43. Quick farming reference

## Need Bones?
- Fossil Excavation
- campaign progression
- 2×/5×/10× sweeps
- dungeons
- Titans
- Sanctuary Missions
- Weekly/Journey rewards

## Need Prime Essence?
- campaign
- Guardians
- sweeps
- dungeons
- Titans
- Daily/Weekly/Journey

## Need Mutation Shards?
- manual Guardian fights
- first clears
- dungeons
- Titans
- Weekly/Journey

## Need standard gear?
- bosses
- dungeons
- Workshop

## Need set gear?
- Tier 2+ Mutant Guardians

## Need DNA?
- first clear of Mutant Guardians only
- recover old eligible first clears in Genetic Lab

## Need Herbs?
- Foraging
- Sanctuary Missions

## Need Stone?
- Quarrying
- Sanctuary Missions
- salvage unwanted equipment

## Need stronger breeding?
- higher-Growth parents
- useful parent genes
- useful parent mutations
- Nursery upgrades for speed

---

# 44. Final advice

Primalbound rewards **multiple progression systems working together**.

Do not focus only on campaign stage.

A strong account gradually improves:
- collection;
- active pack;
- Growth;
- Talents;
- equipment;
- set bonuses;
- mutations;
- Prime;
- Titans;
- gathering skills;
- crafting;
- facilities;
- breeding/genes;
- Sanctuary Missions;
- DNA/Hybrids;
- Journey/Weekly rewards.

When you hit a wall, there is usually another system you can progress rather than simply grinding the same normal stage.

---

## Guide maintenance note

This guide is intended to be updated whenever a verified Primalbound Web release changes player-facing mechanics, unlock requirements, costs, drops, balance, progression or save behaviour.
