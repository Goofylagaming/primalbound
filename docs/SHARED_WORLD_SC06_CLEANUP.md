# SC06 acceptance cleanup continuation

Private development work, not a public release. The original models, gameplay orders, saved progression and balance are unchanged in this continuation.

The SC06 head `66c465959ea86769aa49779ca78053ada00a3f68` completed 146 tactical assertions but its process then reported 62 retained ObjectDB instances and 59 resources at exit. The verifier correctly rejected that run. The behaviour marker is not a clean native or Windows pass.

The test now hands completion to an independent finalizer with no game-class dependencies. The tactical coroutine returns, its World and test nodes are queued for deletion, and weak references check that the World, state, HUD, player, lead, followers and test runner are released before a result is printed. No live object is kept solely to perform the check. This also makes incomplete teardown an explicit failed assertion rather than a hidden assumption.

Tactics runs request verbose engine diagnostics before the fixed test-mode arguments so any remaining shutdown error names its resources. The result validator still rejects every engine error and nonzero exit; no allowlist or error suppression was added. The same process is used for source, graphical and exported Windows acceptance.

These changes require fresh CI evidence. No pass is claimed until the actual complete log for the new commit is clean. All existing tactical, save, keyboard, original-model and inherited-game checks remain required.
