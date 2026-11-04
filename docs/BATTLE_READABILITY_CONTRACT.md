# Ascent battle presentation integration contract

Inspection of the actual W42 source found three distinct data paths:

- BattlePresentation.jsx shows the pending warning outside the decorative effects. The signature-strike badge is inside pb-hit-effects, which is aria-hidden. The Ascent presentation must provide its own nondecorative textual strike status, without relying on animation or that badge. Review the full accessible event log before changing existing announcements to avoid duplicate narration.
- combatV2.js returns telegraphLead and telegraphLabel on current state, and mechanicAbility on last. Preserve both if a frame contains a just-landed strike and another pending warning. Announce the strike as a completed event and the warning as future intent; do not let one replace the other.
- Training Grounds snapshots retain telegraph and label but omit telegraphLead. Dungeon practice converts the warning to a string. Neither replay format alone can reconstruct an authoritative expected strike round. Add the actual recorded lead to future snapshots; do not infer it from the usual period because Scouts and Storm relics can change the warning lead.

The combat event currently records one primary targetId plus an aoe flag. That does not enumerate everyone hit by a signature or separate normal, signature, mutation and ground damage. Do not paint a complete affected-position highlight from that primary target. A later mechanic-event record must capture actual per-target results at hit resolution, including mitigated damage and cause. Keep old saves/replays compatible with absent records by showing text-only event summaries rather than inventing targets.

Implementation sequence:

1. Add an optional, immutable mechanic-event record produced by the engine's existing hit path. Preserve damage math, random draw order and current target selection; prove seeded before/after outcomes are identical.
2. Carry actual warning lead and mechanic events into practice/replay snapshots. Version optional replay data independently where possible; reject malformed future data without damaging campaign saves.
3. Render separate pending-warning and last-strike text, with explicit round numbers. Position highlights derive only from the event's actual target IDs. Keep reduced motion and keyboard controls; test320px phones and long companion names.
4. Verify single-target, two-target, pack-wide, defence-piercing, hazard and interrupted/stunned cases. Check no future warning survives a terminal fight and no stale warning credits a later strike.

This is a source-grounded integration contract for the private Ascent work. Existing live W42 behaviour is unchanged. The local replay viewer's fifteen cases/93frames demonstrate navigation and recorded warning display, not full production accessibility or targeting coverage.
