# M9.1 / Saddled Trails verification scope

The verification scripts require 130 mount checks plus 1,595 retained assertions,
and seven separate-process persistence suites. M9.1 adds 80 keyboard checks: 1,805 assertions total.
The Windows release workflow runs every suite again from the exported EXE and
checks its SHA-256 fingerprint. Check the accompanying CI logs for the final result.

M9 checks actual F/V key input, menu button clicks, one-click mount travel, visible
saddles and seated rider positioning, collision-safe dismount, overhead clearance,
obstacle navigation, pause, mounted damage/death, all three companion archetypes,
Tier 10 travel, dungeon restrictions, safe import and checkpoint backup/reload.
The retained M6 map suite generates/navigation-checks all 200 map variants; mounted
M9 travel exercises representative locations, not every route in all 200 maps.

Linux graphics captures use the actual engine with staged recruitment fixtures.
Windows verification is headless; subjective art, pacing and hardware performance
still need hands-on playtesting. Retained accelerated Linux audio cleanup warnings
are recorded rather than removed from the logs. The previous browser game and
M8 and M9 branches are not modified. M9.1 is compatible with existing M9 saves.
