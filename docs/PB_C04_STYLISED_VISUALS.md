# PB-C04 — original Primalbound dinosaur art restored by default

The player screenshot showed that the licensed Carnotaurus mesh does not match
the game’s intended stylised look. PB-C04 restores original procedural/
handcrafted World creature silhouettes in ordinary wildlife and all named
guardian encounters, including Carnotaurus, Triceratops and Allosaurus.

The external CC BY GLBs remain on the build pipeline as optional QA assets.
Players never see them unless the executable receives the explicit developer
command-line option `--pb-detailed-model-preview`. This is not an in-game or
persistent setting. No gameplay rules, collision, ownership, profile IDs,
saves or currency have been touched.

Validation tests both modes (default stylised and developer preview) in the
source Godot project and inside the Windows executable. Do not release a prior
M36.7 commit whose release notes promise realistic models as default.

The existing public M36.6 download and updater must remain unchanged until
the exact changed build has passed Windows verification and been approved for
publication. Do not auto-publish this branch.
