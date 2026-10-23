# Primalbound World M20 — Living Bestiary

M20 builds on the M19 Explorer Field Guide by putting stable-ID species into the world as roaming research encounters. The complete M19 Codex, M18 Workshop, M17 Magic, M16 Ranged, Melee, settlements, strongholds, raids, caravans, mounts and companion summon/dismiss systems remain.

## Roaming research creatures

Every outdoor expedition map gains two roaming field specimens. Their species IDs come from the same stable Field Guide registry used by M19. They are separate from campaign enemies and do not replace route encounters.

Prototype visual note: species currently reuse the available licensed rex/raptor archetype models while accurate species-specific models are produced. The stable ID and Field Guide record are authoritative even when the temporary model is not species-accurate.

## Automatic sightings

Approaching a roaming specimen within roughly 16 metres records the species as Sighted in the Field Guide. You do not need to attack or click it. A sighting only records once; revisiting the same species does not duplicate progress.

## Field combat research

Attacking a roaming specimen records Fought. Defeating it records Defeated. Large species use the heavier prototype creature archetype and stronger field-combat stats.

These encounters never advance campaign stages, never award campaign first-clear rewards, and never alter route/dungeon completion. They exist for exploration, research and optional combat.

## Field Guide integration

M20 uses the existing M19 research chain: Missing → Sighted → Studied → Fought → Defeated → Recruited → Hatched → Mastered. Tracks and nests remain on every outdoor map. Future taming, hatching and mutant systems can continue writing into the same Codex records.

Press J to open the Field Guide. G still summons/dismisses the active companion and X Recall still summons a dismissed companion in Passive mode.

## Save migration

M20 saves to %APPDATA%/PrimalboundWorldPrototype/m20_progress.json plus .bak. Esc → Import M19 progress copies the complete M19 checkpoint into M20 while leaving M19 untouched. Codex research, Workshops, all classes, settlements, mounts and companion state remain.

## Verification

M20 adds Living Bestiary and fresh-process persistence suites ahead of every retained M19-and-older suite. Release verification must also repeat the full stack from the packaged Windows executable, including all 200 expedition maps.