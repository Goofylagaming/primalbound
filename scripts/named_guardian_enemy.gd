extends SquadEnemy
## Appearance only: retain the standard guardian controller, stats and collider.
var species_id := "tyrannosaurus"

func _visual_role() -> String:
	return CreatureVisualCatalog.role_for_species(species_id)

# Named guardians use SquadEnemy, NOT WorldSpeciesEnemy. They previously
# skipped the imported mesh path despite being listed in the model registry.
func _ready() -> void:
	super._ready()
	PB_CreatureVisuals.install(visual, species_id, true)

func defeat() -> void:
	super.defeat()
	if dead:
		PB_CreatureVisuals.set_defeated(visual)
