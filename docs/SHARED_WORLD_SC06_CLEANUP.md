# SC06 acceptance cleanup continuation

Private development work, not a public release. Original models, tactical behaviour, saved progression and balance are unchanged in this continuation.

Head `66c465959ea86769aa49779ca78053ada00a3f68` completed 146 tactical assertions but reported 62 retained ObjectDB instances and 59 resources on process exit. The verifier correctly rejected it. A behaviour marker is not a clean pass.

The independent finalizer introduced in `13af4b8822670b49094d06c9b5c1a2f090c45358` lets the tactical coroutine return and checks weak references before reporting results. Run `42796964704` proved that the test runner, World, state, HUD, player, lead and follower nodes were all released (`remaining_fixture_objects: []`). Its 154 assertions completed, but the same shutdown error remained. Verbose logs named 59 GDScript resources and three GDScriptNativeClass objects, not surviving World nodes. That run remains failed; no errors were waived.

The profile roundtrip now exercises the normal M36Save write/read/load path in a disposable `user://sc06-tactics-acceptance` directory. It retains JSON and checksum validation, rejects a different profile identity, reopens schema 330, compares creature/party/wallet/XP/cooldown data and verifies runtime orders were not persisted. Comparisons use the existing MissionLodgeState.same canonical JSON equality because raw nested Dictionary equality distinguishes integer/float representation after parsing. No keys are discarded and no quantities are rounded. The production store and all validators remain unchanged.

The isolated actor-contract check uses a concrete PartyCompanion, as normal World gameplay does, while continuing to exercise the same inherited order defaults, cooldown preservation, idempotency and invalid-input checks. Actual combat and party-actor tests remain unchanged.

All tactical, input, model and save checks remain required. Source, graphical and Windows runs use fixed internal modes with disposable profile roots. Every engine error and nonzero exit still fails verification. No exception or error suppression has been added. Fresh results determine completion; the shutdown issue is not declared resolved merely because these changes were committed.
