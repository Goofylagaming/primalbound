# Inventory breakdown and portrait batches — 21 October 2026

## Live web game scope
The independent Primalbound game remains the active deployment. The requested full Floot application migration was paused by the owner. No Floot application code, account settings or published game deployment is changed by this update. Its existing hosted art library also stores the new image assets used by the independent web game.

## Gear breakdown
Armoury now has a Manage Inventory panel plus a Break Down action on each unequipped item. Select individual items or use the spare Common / Common + Rare shortcuts. Shortcuts exclude equipped items, upgraded items, Epic gear and Legendary gear. Manual selection remains possible for higher-rarity spare gear.

Review shows exact names, levels, rarities, Bones, Stone and freed slots. Bulk Legendary selections require explicit acknowledgement. Confirmation revalidates the current save atomically: missing, duplicate/corrupt or newly equipped selections abort without removing anything. Retrying cannot award resources twice. Existing per-item resource rates are unchanged. No player save format, database or credentials were changed.

## Portrait coverage in this update
Baryonyx example: installed.

Batch 1 (previously generated, now installed): Amargasaurus, Brontosaurus, Carcharodontosaurus, Diplodocus, Megalosaurus, Microraptor, Yutyrannus, Titanosaur, Lystrosaurus, Dimetrodon.

Batch 2 (new, installed): Ceratosaurus, Herrerasaurus, Troodon, Austroraptor, Utahraptor, Achillobator, Acrocanthosaurus, Dryosaurus, Hypsilophodon, Tenontosaurus. Four preliminary images were replaced after visual review to improve anatomy and distinguish species.

The shared map in web/src/speciesPortraits.js adds 21 portraits without overwriting existing art or changing species IDs. main.jsx applies it before the React app renders, so roster, growth, gear and combat views all use the same map. This is not full-roster art coverage yet. Future image work should inspect species and the combined art maps to avoid duplicates and continue in groups of ten.

## Validation
Nine new salvage tests cover preview purity, exact returns, atomic deletion, equipped-item protection, duplicate requests, stale selections, invalid data, full inventories and serialization. Two portrait tests check real roster IDs, distinct hosted paths, preserved existing art and idempotent installation. Existing full web/server build gates remain in place.
