# W41.6 companion roles outside combat

Private implementation under the continuing Web roadmap goal. The Future Feature Design Backlog (https://app.notion.com/p/40202d9e2f9d81f58177cd94acc78bae, last edited 2026-10-27) names companion roles outside combat and specialist expedition companions, without frozen mechanics. These cargo tradeoffs are implementation decisions. This document extends the verified private W41.5 parent 0c1991bda7e8863086b653abbd00f037db44e5af; it does not claim Notion balancing approval or public delivery. No Notion page changes.

## Complete player loop

At 25% natural Growth, choose a matching field focus in the existing individual approach slot. Support/Debuffer/Disruptor can train Herbalist; Tank/Defender/Guardian can train Excavator; Apex/Striker/Scout/Ambusher/Brawler/Hunter can train Quartermaster. Every current species has one combat specialisation and one field focus. Ordinary behaviours remain available.

- Herbalist: Sanctuary Mission Herbs +10%, Stone -10%.
- Excavator: Sanctuary Mission Stone +10%, Bones -10%.
- Quartermaster: Sanctuary Mission Bones +10%, Herbs -10%.

Apply these percentages after the ordinary crew bonus has produced integer cargo, then round each final resource down. Each distinct focus counts once per crew; duplicates do not stack. Different focuses combine their percentage points per resource, so a positive and negative modifier cancel before rounding. Base routes, gates, time, slots, crew limit and the ordinary 40%/55% bonus caps stay unchanged. This is a separate displayed cargo tradeoff; a positive focus can take the final resource return above that ordinary crew-bonus cap.

Focus changes are free after review and confirmation, replace the current combat/field approach, and apply only to future dispatches. Field focuses grant no combat multiplier or new healing, and do not affect Operations, gathering, Dungeons or Ancients. No new resource, points, inherited advantage, growth cap or automatic repeated job is added. A player can freely return to a combat approach before fighting. Existing battle/preparation and held-assignment edit guards apply.

Select a reserve crew on the existing Mission board. Crew rows name their field focus; the preview and final confirmation show exact final integer cargo. Dispatch freezes the sorted per-member focus list alongside the existing bonus. Ready cards show frozen focuses and rewards. Recall gives no rewards or mastery. Collection pays the exact frozen cargo atomically with ordinary completion/mastery and frees crew only once. Active pack, equipped UIDs and other activities are untouched.

## Migration and immutable jobs

Schema 28 retains compact envelope v2 and fixed behaviour codes 0-6, then appends 7 Herbalist, 8 Excavator and 9 Quartermaster. Schema 27 still supports combat codes 4-6 but cannot reinterpret field codes. Validate role, ownership, natural Growth and minimum schema in the roster and frozen combat parties. Preserve prior originals and downgrade guards. New offspring retain ordinary instincts.

Dispatch a field crew as mission edition 2 with a two-or-fewer-entry fieldRoles array aligned to sorted member IDs; null means no field focus. Require at least one valid focus, exact length and known choices. Invalid/unknown/old-schema edition-2 snapshots reject without replacing original bytes. Edition-1 jobs retain their original shape, quote/recall tokens and rewards, even if the current roster later has a field focus. New ordinary missions remain edition 1. Existing 384 mission parity cases must keep their recorded outputs.

Mission actions and full reward/card calculations stay optional. Startup uses a small canonical jobs/ready summary; tests compare it with the detailed view for both job editions across ready/clock boundaries. Do not relax startup or cloud limits to fit the feature.

## Verification and limits

Nine focused tests cover all 172 species, each of eight routes with one/two members, duplicate focuses, combined tradeoffs, immutable old/new returns, stale dispatch/recall tokens, latest-state/loading guards, malformed-data original preservation, fixed codes and prior schema acceptance, identical combat outcomes/RNG, separate-process year-offset reloads, legacy backups, noninheritance and ready-summary parity. The inherited default-combat goldens, 384 mission quotes and all other suites remain required. The real HTTP/SQLite/separate-process transport fixture contains all six advanced approaches, held field missions, dense Bonds and retirement; the existing dense longest-behaviour capacity fixture remains below the unchanged cloud limit.

Full local source verification: 893 gameplay tests and 37 cloud tests, no failures/skips; full normal build and reviewed notes fingerprint pass. Startup is 449068 raw /147888 gzip bytes, CSS122414 and 57 lazy activities, within the unchanged budgets. Fresh exact-commit build and CI are final private-candidate gates.

Browser proof used the existing naturally trained localhost guest's 25% Ragnar. Cancelling Quartermaster retained Finisher; confirmation was free at 4056 Bones. The real Fernwood quote/confirmation was 46 Bones/5 Herbs with the normal 15-minute duration. Dispatch survived reload, held choice editing was disabled, and recall gave no cargo/completion. Finisher and the original pack order were restored.

A separately labelled synthetic test save was then imported through the normal file-import UI, after downloading the guest backup. Its actual domain-created returned edition-1 Supply Run retained 264 Bones/13 Herbs/6 Stone; edition-2 Quartermaster retained 277/10/6. Group collection produced exactly 50541 Bones/23 Herbs/12 Stone and 22 completed missions from 50000/0/0 and 20 completions. Reload retained the totals and exposed no duplicate collection action. The original guest backup was restored, including 4056 Bones, Finisher and 182 Attack/1170 Health. No browser errors, public account or live deployment was involved. These synthetic returns are transport/UI proof, not campaign acquisition evidence.

The earlier endgame review already exercises legally prepared 200% total Growth. These mission resource choices do not establish a need for a higher cap and do not claim universal full-campaign balance. Remaining roadmap ideas include more differentiated research-driven expedition utility, breeding pair presets and collectible Outpost decoration; audit their existing implementation and progression costs before adding another power layer. Keep this work in the combined daily release batch and verify public availability/HerbyBot only when that batch is actually released.
