# Primalbound creature portrait coverage

## Complete catalog contract

On 28 December 2026 the eight creatures shared with Primalbound World were added, which makes **180 creatures** and **127 cut-outs**. Their cut-outs are renders of World's own 3D models, not generated paintings. The counts below describe the original Stone & Wild batch; the scripts now check 180 and 127.

The Stone & Wild creature artwork batch completes individual raster portrait coverage for all **172 canonical creatures**. It adds **119 painted transparent WebP portraits**: 97 previously unpictured creatures, 20 replacements for the basic batch 4/5 SVG drawings, and dedicated single-creature portraits for Nightfall and Frostbane. The 46 existing individual PNG portraits and original seven Stone & Wild paintings are retained byte for byte.

| Catalog group | Retained portraits | New portraits | Total |
| --- | ---: | ---: | ---: |
| Dinosaurs | 48 | 20 | 68 |
| Fliers | 0 | 15 | 15 |
| Oceans | 0 | 21 | 21 |
| Mammals | 1 | 24 | 25 |
| Ancient Wildlife | 0 | 9 | 9 |
| Deepwilds | 0 | 11 | 11 |
| Mythic Beasts | 0 | 17 | 17 |
| Hybrids | 4 | 2 | 6 |
| **All creatures** | **53** | **119** | **172** |

New assets live in `web/public/art/stone-wild/roster/{canonical-id}.webp`. The shared mapping in `web/src/speciesPortraits.js` applies them before the game renders. Sanctuary, Codex, equipment, habitats, fieldwork, DNA and encounter/battle views use the same canonical creature identity. Renamed or bred companions retain their individual save IDs and resolve artwork through their canonical species. No species IDs, save format, gameplay values or progression rules change.

Every new image is an individual full-body painted cutout made with the built-in image-generation tool. The private `docs/artwork/stone-wild-roster-provenance.json` records each final prompt, master-image hash, final WebP hash and visual review. Original PNG masters are preserved in the artwork workspace. These are stylized game interpretations; fantasy anatomy is original art direction and fragmentary fossil taxa are not claimed as authoritative scientific reconstructions.

Nightfall is depicted as one Giganotosaurus/Troodon hybrid. Frostbane is one terrestrial Yutyrannus/Tyrannosaurus hybrid. Both now have their own healthy portrait path. Established image-load failure fallbacks remain available.

## Completion and release checks

From `web/`, run the read-only audit, `node scripts/portrait-audit.mjs`, then `node scripts/build-portrait-manifest.mjs --check` and the normal `npm run build`.

A complete set must contain 172 unique local raster paths and unique image hashes, all 119 expected new files, valid static image containers and dimensions, alpha channels on the new cutouts, unchanged receipts for the retained 53, and no unrelated files in the new roster directory. New WebPs are capped at 180,000 bytes apiece.

After reviewing an image change, `node scripts/build-portrait-manifest.mjs` writes a public 172-entry receipt manifest and the compact runtime mapping together. There is no partial mode. Only IDs and a content revision enter startup JavaScript. The full receipt list stays outside the startup bundle. The revision is bound into image URLs and therefore into the reviewed gameplay build fingerprint.

Native browser acceptance decodes all 172 images in Chromium and WebKit, checks exact bytes and the new portraits' actual alpha pixels and visible padding, and exercises representatives from all eight groups. It also covers same-name offspring, image failure/recovery, both new hybrid battle portraits, desktop and narrow phone layouts, and all retained Stone & Wild interface cases. Normal full Web/server and retained gameplay acceptance remain required.

The production verifier fetches the complete portrait manifest and checks the exact bytes of every image on all four game addresses. A release is complete only after the ordinary deployment and deduplicated HerbyBot announcement are verified, as required by `AGENTS.md`.

## Earlier artwork

The original Baryonyx example and the first three ten-creature portrait batches remain in the retained art library. Batch 4 and batch 5 SVG files are kept as historical assets but no healthy canonical creature portrait resolves to those drawings. The separate Floot application is unchanged; the active game and all portrait assets are self-hosted with the independent GitHub/Render release.
