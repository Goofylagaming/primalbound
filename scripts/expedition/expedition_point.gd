class_name ExpeditionPoint
extends SanctuaryPoint

func interact(explorer: Node) -> void:
	if kind != "special":
		super.interact(explorer)
		return
	if adventure.transitioning or adventure.in_combat() or explorer.global_position.distance_to(global_position)>2.8: return
	adventure.service_point = self
	var fresh: bool = adventure.fstate.discover_map(adventure.tier, adventure.region)
	var touring: bool = adventure.tier > adventure.fstate.earned_tier()
	adventure.hud.show_dialogue(ExpeditionCatalog.SPECIALS[adventure.region] + "\n\n" + ("Landmark recorded. " if fresh else "Already surveyed. ") + ("Survey-only tier: no coins or combat XP awarded." if touring else ("+%d coins and 15 companion XP." % (40*adventure.tier) if fresh else "No repeat reward.")))
	adventure.save_progress(false)
