# Primalbound World M19 — Explorer Field Guide

M19 adds a travel-accessible Creature Codex to the existing Expedition Journal while retaining the full M18 Workshop, M17 Magic, M16 Ranged, Melee, 200-map settlement network, strongholds, raids, caravans, mounts and companion systems.

## Stable species IDs

The Field Guide uses the existing Web species identifiers rather than a new desktop-only taxonomy. The initial shared registry contains 21 stable IDs including tyrannosaurus, deinosuchus, omniraptor, triceratops and stegosaurus.

World companions are mapped only where an exact legitimate shared ID exists:
- Cinder / Juvenile Tyrannosaurus → tyrannosaurus
- Ember / Velociraptor remains explicitly unmapped.
- Tide / Austroraptor remains explicitly unmapped.

M19 does not treat Velociraptor as Omniraptor merely because both are raptor-like prototype companions.

M19 never invents a fake shared ID just to hide that gap.

## Explorer Journal / Field Guide

Press J while travelling to jump directly to the Field Guide tab in the existing Expedition Journal. The compact tab shows discovered, owned and mastered counts plus recent research. Open full Field Guide displays all 21 species.

Each detailed entry can show stable species ID, normal/hybrid distinction, diet, role/social style, original Primalbound World ability references, research evidence, encounter count, best owned-companion level and best companion growth percentage.

Missing species keep their detailed reference hidden until discovered.

## Research progression

Codex entries support seen, tracks, nest, fought, defeated, recruited, hatched and mutant research events from the first M19 save format.

The derived progression is MISSING → SIGHTED → STUDIED → FOUGHT → DEFEATED → RECRUITED → HATCHED → MASTERED.

Mastery requires the complete research chain, making the save schema ready for future creature, breeding and mutant systems without another migration.

## Physical field research

Every outdoor expedition map gets two physical research clues tied to stable species IDs: tracks and a nest. Walk close and interact with the clue to document it. The same species/event API is exposed for future live creature sightings, fighting, taming, hatching and mutant-defeat hooks.

## Companion ownership

Recruiting a companion automatically updates the mapped Codex species. The guide records the best companion level and derives a growth percentage from current World companion progression. Those best values only increase.

Prototype companions without a stable shared Web ID appear in a separate World-only / unmapped section.

## Companion summon QoL retained from M18

- G summons or dismisses the active companion.
- X Recall also summons a dismissed companion in Passive mode.
- Dismissed companions are invisible and non-colliding.
- Summoned companions appear off the explorer and follow in a wider behind/right formation.

## Save migration

M19 saves to %APPDATA%/PrimalboundWorldPrototype/m19_progress.json plus .bak. Esc → Import M18 progress validates and copies the entire M18 checkpoint, adds an empty sparse Codex layer, and leaves M18 untouched. Legitimate owned companion mappings synchronize into the guide when M19 loads.

## Verification

M19 adds Field Guide and fresh-process persistence suites before every retained M18-and-older suite. Release verification repeats the full stack from the packaged Windows executable, including the all-200-map generation/navigation regression.