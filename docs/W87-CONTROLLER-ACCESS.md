# W87 candidate — Controller access

Release status: private draft candidate. This document is the player guide and verification contract. It does not change rewards, expeditions or the save format.

## Player guide

The same highlight works with a keyboard and with a standard controller.

| Input | Action |
|---|---|
| Arrow keys, D-pad or left stick | Move the highlight |
| Enter or A | Confirm the highlighted action |
| Escape or B | Close a menu, or cancel a review |
| LB and RB | Switch the visible tabs on that screen |
| Tab and Shift+Tab | Move through controls in page order |

A controller is read after the browser reports that it connected. A button or stick that is already held at that moment is not treated as a new press. Controller navigation is on when you first open the game on a browser. A short hint sits at the top of the page, in the normal flow, so it does not cover other controls. **Controller settings** can hide that hint or turn controller navigation off. Tab and Enter keep working either way. These two preferences stay on this browser only. They are not written into your save, and they do not change Bones, companions, gear or rewards.

On a phone, Expedition Operations keeps its section menu. Highlight that menu and use the arrows, or use LB and RB while the page is highlighted. The Armoury and Sanctuary keep their visible tabs at 390 px and 320 px.

While controller navigation is on, the highlight is an amber ring with a dark halo so it stays readable on both the dark panels and the lighter parchment cards.

## Screens covered

- Primary activities and the full activity menu, including Escape to close the menu
- Expedition Operations: route review, dispatch, and retreat before any cargo is collected
- Discoveries & Relics: review a finished relic, cancel, then confirm the one-time claim
- Armoury views, including Loadout & Inventory and the Set Field Guide
- Sanctuary workspaces, including Pack & presets
- Controller settings

A fight still has to finish before the outpost can be closed. B and Escape do not skip combat.

## Save compatibility

Save format stays **37**. No field is added to the campaign save. The browser stores:

| Key | Meaning |
|---|---|
| `version` | Always `1`. |
| `navigation` | Arrow keys and a standard gamepad move the highlight. |
| `hint` | The on-screen control hint is shown. |

The key is `primalbound-controller-access`. A missing or unreadable value uses navigation on and the hint on. Cloud sync does not upload it. An older game build ignores it.

## Implementation contract

- Keyboard arrows and the Gamepad API share one focus model. D-pad and the left stick repeat after a short hold. A, B and the shoulder buttons fire once per press.
- Only a pad that reports the standard mapping is read. Any other mapping is ignored.
- Arrows do not leave a text field, menu or slider. Escape in a text field does not cancel a review elsewhere on the page.
- B and Escape close the current dialog. If a review is open, they press its Cancel control and do not confirm the action.
- LB and RB change the highlighted tab row inside the current page. On Expedition Operations they also move the section menu when that menu is the visible control.
- The highlight uses a 3 px amber outline and a dark halo. The amber-on-dark and dark-on-parchment pairs each clear a 3:1 contrast ratio.
- The control layer loads with the first screen and stays outside the measured startup script so the existing budget still holds.
- No expedition, claim, gear, Sanctuary or combat rule is changed.

## Verification

Focused tests cover preference parsing, corrupt values, spatial focus, tab wrapping, disabled tab entries, gamepad edges, stick repeat and release, shoulder buttons, text-field arrows, hint copy, focus contrast, an unchanged save format, a one-time relic payout and a free survey review.

The W87 browser cases use a disposable guest save against the mounted game server. They drive the screens above with the keyboard only, at desktop Chromium and at WebKit 390 px and 320 px, and check that the highlight stays inside the viewport. A scripted standard gamepad in the page checks LB and RB. The same workflow reruns the Web unit suite and the retained W61–W84 browser suites. No case uses production accounts, databases, secrets or services.

Real controller hardware is not part of this candidate. Pads that do not advertise the standard mapping are unverified because the game ignores them.

## Patch notes draft

Title: Keyboard and controller access

- Arrow keys and a connected controller move the same highlight through the outpost.
- Enter or A confirms. Escape or B closes a menu or cancels a review.
- LB and RB switch tabs on Operations, the Armoury, Sanctuary and similar screens.
- Controller settings and the control hint stay on this browser and do not change your save.
- The highlight stays readable on desktop screens and on 390 px and 320 px phones.
