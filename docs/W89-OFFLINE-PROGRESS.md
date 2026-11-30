# W89 — Offline (away) progress

Draft only. This note describes the web change. It does not merge, deploy, or publish.

Steam, the original W89 theme, was skipped. Season catch-up stays the separate W85 feature.

## What the player sees

Gathering and an armed Offline Journey share one away cap. The cap starts at 12 hours. Reaching campaign stage 1,000 adds 2 hours, then another 2 hours every 1,000 stages, up to 24 hours from stage 6,000. The stage used is the campaign frontier (`save.stage`), the stage shown as the current campaign stage.

| Campaign stage | Away cap |
|---|---|
| 1–999 | 12 hours |
| 1,000–1,999 | 14 hours |
| 2,000–2,999 | 16 hours |
| 3,000–3,999 | 18 hours |
| 4,000–4,999 | 20 hours |
| 5,000–5,999 | 22 hours |
| 6,000 and later | 24 hours |

Time past the cap is lost. The cap is not sold and does not come from a pass.

Offline Journey still has to be armed first. It then fights one frontier battle per elapsed minute for the whole away window, up to that cap. It still stops for the stamina snapshot taken when it was armed, bag space, pack health, and Guardian stops, and for the player's other journey limits. If it was never armed, the campaign does not advance while the tab is closed.

Sanctuary missions, workshop orders and hatchery eggs still finish on their own timers. Stamina still refills while away.

The Homestead welcome-back panel shows:

- time away, time lost past the cap, and the current cap
- gathering waiting to collect, with a per-hour rate
- finished missions, workshop orders and eggs
- Offline Journey wins and where the run stopped
- a note that daily and weekly wins were not backdated
- stamina recovered

One **Collect gains** button pays gathering and an armed Offline Journey together. Missions, orders and eggs stay in their own activities until collected there. Nothing on the panel is paid just by opening it.

## Daily and weekly wins

Offline wins advance the campaign. They are added to the daily or weekly win totals only when the fight's own time falls in the current AEST day or week at the moment of collection. A later day does not receive yesterday's wins, and a later week does not receive last week's wins. A return during the same week can still fill that week's win contract.

## Clock and saves

This version uses the device clock (`Date.now()`). The server does not settle gathering or Offline Journey, and a window can still be claimed on two devices until a later version. Save format stays **37**. The cap is calculated from the stage already stored on the save. No new offline field was added, so an older format 37 build does not have a new record to misread.

## Balance note

Gathering at Titan Graveyard with Master mastery stores about 41,200 Bones in 24 hours. That is the gathering ceiling.

Campaign Bones are separate. If an armed journey wins every fight for the full cap and no stop fires, the existing stage rewards apply to each win. From stage 6,000 that ceiling is about 12 billion Bones over 1,440 wins. Bag space, a Guardian stop, pack health, a defeat, or the player's own fight limit ends the run sooner. Those stops are unchanged. The ceiling is the concern if a strong pack is left on continuous mode with the stops turned off.
