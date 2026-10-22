# M4 verification scope

Local Godot 4.7.2 source checks: 81 existing gameplay, 42 presentation and
141 frontier assertions passed. Separate-process save reload passed for both
M3 and M4 formats. CI repeats the same suites in source and Windows exports.
The CI run status/log artifacts, not this note, establish a particular export's
result. Build commit is included in every downloadable Windows package.

Graphical source rendering was inspected on Linux using software OpenGL at
1280 x 720. Captures stage actors/camera and do not constitute a human playthrough.
Audio integration/data is asserted, not a claim of subjective listening tests.
Windows automated tests are headless; Windows graphics/performance remain a
hands-on playtest item. No claim of exhaustive 150-stage player-style testing.

Tests include actual mouse travel, physical merchant/bank/outfitter interactions,
live stage-one combat with companion assistance, navigation across bridges and
all dungeon branches, transaction atomicity, first-clear/replay rewards, save
validation/backup recovery, and the navigation-region synchronization regression.
Some test scenarios reposition actors or directly damage enemies to isolate rules.

M4's progression and save schema are independent of the live browser game.
