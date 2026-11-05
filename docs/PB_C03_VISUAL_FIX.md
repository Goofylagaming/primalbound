# PB-C03: imported model visibility investigation

The previous PB-C02 Windows package verified **GLB resource presence**, not the
visible rendered actor created by a World encounter. Two rendering paths
existed: ordinary WorldSpeciesEnemy attempted to load a model using independent
mesh-local bounds, while NamedGuardianEnemy extends SquadEnemy directly and
never called the importer.

PB-C03 centralizes the opt-in mesh import for both actors, computes world-space
mesh bounds in candidate-local coordinates, centers/places geometry, hides
fallback surfaces only after successful import, and makes import errors visible
through Godot warnings. Defeated imported creatures tip to match existing
procedural defeat state. Existing combat, collision, loot, stats, saves and the
The Isle/PSK exclusion are preserved.

An encounter-level test verifies that each of the three licensed model actors
is actually visible for ordinary wildlife and for named guardians, and that
procedural fallback meshes have been hidden.

Requires real Windows screenshot confirmation before publishing the
replacement M36.7 launcher; headless tests alone do not prove visual quality.
