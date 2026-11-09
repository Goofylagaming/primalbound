# W62 — Automation Profiles & Journey Limits

## Scope

This candidate implements the next Web roadmap milestone after W61.2. It does not claim W63–W100 are implemented. World/Desktop is unchanged.

In Expedition → Journey settings, apply Safe, Balanced or Aggressive rules, or apply your own session limits. Configure the existing mode, Guardian, tier, Health, stamina and storage controls, then expand **Save and manage named profiles** to keep up to five configurations. Saving does not activate a profile; applying changes only navigation/stop preferences. Auto Advance keeps its existing ON/OFF state. Equipment, the active pack and growth spending are not part of a profile.

The maximum-victory setting accepts 1–100, including the first manually started victory. Safe defaults to 10; Balanced and Aggressive default to 20. A target stage of zero disables that stop. Storage percentage is used only while the storage checkbox is enabled. A stored-tonic reserve stops at or below the configured count; zero disables it. Tonics restore stamina in this game and are not Health potions. No resource is spent by a profile action.

A manual campaign fight begins a new in-memory session. Stops are evaluated after victories, so the manually chosen first fight is not prevented by an already-reached threshold. Defeat stops the chain. Replaying a cleared stage does not become an auto-farm loop. Safe/Cautious is not a prediction or guarantee of winning. Stopping, closing, reloading, changing the campaign between fights or changing its rules never grants an automatic resume.

Live and Offline Journey share the stop evaluator. Offline retains its existing one-fight-per-minute and 20-fight maximum. Pending offline runs include active limits in their fingerprint; changing rules requires cancellation and a fresh preparation. Profile operations are blocked while a battle or prepared offline run is present.

Journey loadouts also capture optional W62 limits. Applying one preserves the named profile library. Applying an older loadout without W62 limits preserves the current limits instead of discarding them.

## Save and gameplay compatibility

Save format remains 30. The optional `journeyAutomation` field contains a versioned preferences record and at most five named profiles; no pending battle, session counter or reward is persisted in it. Legacy saves without this field retain legacy behaviour until a preset or limits are explicitly applied. Corrupt or unknown profile schemas refuse restoration with the original-save-kept recovery path. Older game clients may discard these new preferences, so use the current client to preserve them; no compatibility claim is made for downgrading profile settings.

No combat balance, first-clear rewards, currency rates, inventory identities, account endpoints, database migrations, World binaries or World saves are changed. Automated healing, auto-salvage, resource/XP/boss farming presets and repeated Rift runs remain outside this release; they require their own reviewed transactions and tests rather than invented mechanics.

## Verification gates

The source includes pure state/profile tests, campaign/offline/save-round-trip integration tests, and built-game browser acceptance for desktop Chromium plus 390px and 320px WebKit. The normal unmodified production build must run all Web tests, Vite, startup bundle budgets and the committed gameplay-notes fingerprint check. Cloud regressions and existing W61/W61.2 browser cases remain required. Candidate status is not a release claim: Render LIVE verification and the normal HerbyBot announcement path are separate final gates.
