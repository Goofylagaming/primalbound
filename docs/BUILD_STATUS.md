# M6 verification scope

The source suites cover 81 original adventure checks, 42 presentation checks,
141 retained M4 frontier checks, 68 M5 Sanctuary checks, 898 new all-tier map/domain
checks, and 70 M6 input/travel/combat checks: **1,300 assertions**. Four additional
separate-process tests exercise M3, M4, M5 and M6 persistence. The build pipeline
fails on engine errors, test failures, missing completion markers or timeouts.
The exact run logs and package BUILD_COMMIT.txt establish a particular build's status.

All 200 outdoor maps are instantiated and their baked navigation is queried for
all town services, five encounter routes, landmark and dungeon entrance. Tests
also validate walkable spawn sites and atlas access. Tier 10 dungeon paths are
checked in all twenty biomes. This does not mean 200 maps were all walked by hand.

Actual mouse movement, atlas dropdown/button travel to Tier 10, local-map walking,
cross-tier storage, live combat with companion assistance, all ten final-tier
guardians, and an earned Tier 10 dungeon are exercised. The guardian test uses
controlled progression/equipment fixtures, not an exhaustive 10,000-fight grind.
Each encounter definition and sequential domain progression is separately tested.

M6 saves validate tier/map identifiers, discovery consistency, reward eligibility,
inventory, gear and companion fields. JSON numeric-ID normalization, atomic
replacement, corrupt-primary recovery and non-mutating M5 conversion are covered.
M6 imports never write an M5 file. Corrupt saves block automatic overwrite.

Graphical source captures were inspected at 1280 x 720 on Linux software OpenGL.
No claim of a human Windows graphics/performance or subjective audio playthrough.
Windows automated verification runs the packaged executable headlessly.

The shared prop cache now belongs to the SceneTree rather than a static script;
M6 releases it when the world closes. Accelerated tests stop and drain audio
before shutdown to avoid outstanding audio playback references.
