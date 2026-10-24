# Primalbound World M3 — Asset provenance

## KayKit Adventurers Character Pack 1.0
Creator: Kay Lousberg / KayKit. Licence: CC0 1.0 (original notice included).
Official repository:
https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0
Used: Rogue_Hooded.glb, Rogue.glb, rogue_texture.png. The models include the
creator's skeletal animation clips. Included demo weapons are hidden.
Source files were verified against Git blob hashes before import and recorded
in assets/models/SOURCE_HASHES.json as SHA-256 digests.
Original notice: assets/models/KAYKIT_LICENSE.txt.
Adaptations: scale/orientation, animation selection and timing, forest-colour
texture derived from rogue_texture.png, and original bone-attached flint spear.

## Quaternius Animated Dinosaurs (December 2018)
Creator: Quaternius. Licence: CC0 1.0 (original notice included).
Creator source page: https://quaternius.com/packs/animateddinosaurs.html
Creator distribution: https://quaternius.itch.io/animated-lowpoly-dinosaurs
Free file: Dinosaur Animated Pack - Dec 2018.zip, upload 1203735.
Used: FBX/Velociraptor.fbx and FBX/Trex.fbx, with included animations.
Original notice: assets/models/License.txt.
Adaptations: runtime scale/orientation, colour variations, animation selection.
The Ridgeback Alpha uses the T-Rex model as a prototype visual, not a new species claim.

## Original project work
Outpost structures, terrain shader, paths, vegetation, gathering-node additions,
spear geometry, UI indicators, gameplay integration and synthesized sound effects
were authored for this prototype. No RuneScape code, models, maps, music, cache,
branding or dialogue was imported. No purchased asset was used.

Godot engine and third-party engine notices are included separately in each
Windows distribution. Screenshots are real engine captures with staged positions
for inspection, not concept art or a claim of production-quality final models.


## M4: KayKit Dungeon Remastered 1.0 (free, CC0)
Creator: Kay Lousberg. Creator's itch page:
https://kaylousberg.itch.io/kaykit-dungeon-pack
Official source: https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0
Pinned commit: b0ca9bd96a8072ab36a3a5464f00ed1e06a16d07

Fifteen selected models are included: chest, gold chest, barrel, crates, table,
bottle, coins, pillar, rubble, torch, floor tile, wall, banner, shelf and trunk.
Original CC0 licence is retained at assets/kaykit_dungeon/LICENSE.txt. SOURCE.json
records upstream paths and SHA-256 hashes of every included file. These are
creator-made assets, not original Primalbound meshes. Only the free source
contents were used; no paid extras or source packages were purchased.

The pack was obtained from the creator's public GitHub mirror, with Git blob
hash checks against a pinned tree before import, then subsetted. Models are
scaled/placed in code; embedded textures are retained. No external fonts ship.

Reviewed for later use, NOT imported into M4:
- KayKit Resource Bits free edition: https://kaylousberg.itch.io/resource-bits
- Quaternius Medieval Village MegaKit Standard:
  https://quaternius.itch.io/medieval-village-megakit
Both offer CC0 free models, but paid extras/source tiers are separate. The
preconfigured Godot project for the village is part of its paid Source tier;
free glTF models can instead be integrated manually. M4's town buildings are
still the project's generated timber structures, not this village pack.

## M7 equipment

Swords, spears, shields and segmented armour geometry in scripts/equipment/gear_visual.gd are original procedural prototype assets. They attach to the existing licensed KayKit character rig. No additional external models or textures were added.

## M24 music

The Sanctuary, exploration and combat loops in `assets/music/m24_*.wav` are original algorithmic compositions rendered from synthesized tones by `tools/generate_m24_music.ps1`. They contain no third-party recordings, samples or external audio assets and are cleared for redistribution with Primalbound.
