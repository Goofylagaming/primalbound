extends SquadEnemy
## Appearance only: retain the standard guardian controller, stats and collider.
var species_id := "tyrannosaurus"

func _visual_role() -> String:
	return CreatureVisualCatalog.role_for_species(species_id)
