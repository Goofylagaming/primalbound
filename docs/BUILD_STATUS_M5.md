# M5 verification scope

M5 is built on the verified M4 frontier branch without changing the browser
game branch or M4 save path. The new suite verifies:

- companion catalog integrity and three distinct combat roles;
- milestone-gated recruitment and atomic invalid actions;
- personal companion XP, levels and first-clear-only rewards;
- physical Sanctuary access and remote-swap rejection;
- runtime model/stat replacement for Ember, Cinder and Tide;
- active-companion assistance in live stage combat;
- strict M5 save validation, atomic writes and backup recovery;
- roster, active model and XP restoration in a separate process.

The CI workflow imports the Godot project, runs the original adventure and
presentation suites, runs M5 Sanctuary and persistence suites, exports Windows,
then repeats the M5 tests against the packaged executable on Windows.

Automated checks do not replace a hands-on Windows graphics, sound, pacing and
controls playtest. Placeholder models are explicitly identified in the UI and
documentation.
