# PB-C01 asset register — private candidate

The registered **Carnotaurus** GLB is NOT from The Isle. It is a third-party
CC Attribution model. Source details below must ship with any distributed
copy and each modified derivative.

| Species | Web ID | World ID | Source | Licence | Status |
|---|---|---|---|---|---|
| Carnotaurus | carno | carnotaurus | Cenker Turhan Sketchfab via Prehistoric Animal Museum | CC BY 4.0 | Candidate for Web/World preview |
| Triceratops | tri | triceratops | wojciechmiedziocha / museum | CC BY 4.0 (review before import) | Queue |
| Allosaurus | allo | allosaurus | FunkoDrunko / evo-dino-preview | CC BY 4.0 (review before import) | Queue |
| Tyrannosaurus extracted PSK | rex | tyrannosaurus | Extracted game mesh and textures | **Not approved** | Internal comparison only; not imported or distributed |

## Carnotaurus attribution
CARNOTAURUS DİNOSAUR by Cenker Turhan
https://sketchfab.com/3d-models/carnotaurus-dinosaur-548c9a0575b14deaae1f12ca9a6c31ca
Creative Commons Attribution 4.0
https://creativecommons.org/licenses/by/4.0/
Web model preparation/repacking: Prehistoric Animal Museum
https://github.com/s010s/prehistoric-animal-museum
Pinned content: dbdb0a3fc1ec82c586f8aaa45667aac76c424669
Git blob: b581941b92a37d6d254b8aea2b66efd49724afb2

Changes by Primalbound: game-scale transform and separate UI display;
the vendored GLB bytes remain unchanged. Model lacks guaranteed Primalbound
animation/collision support. The first preview does not replace stats,
species identity, save schemas or shared Cloud progress.

## Build/QA
Run from repo root:
python scripts/creatures/vendor_carnotaurus.py --target web
python scripts/creatures/vendor_carnotaurus.py --target world

Only a pinned verified origin is fetched. The candidate GLB is intentionally
not tracked until the source and licensing are approved and tested. CI may
download it into private build artifacts and report exact byte/hashes.
No extracted Isle mesh, game textures or copied Skin Studio data are used.

Retain copyright notices, creator links, licence, and upstream modification
credit in all public Web and World release notes/credits when approved.
