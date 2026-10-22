class_name HomesteadPoint
extends ExpeditionPoint

func interact(explorer: Node) -> void:
	if kind!="village":
		super.interact(explorer)
		return
	if adventure.transitioning or adventure.in_combat() or adventure.is_riding() or explorer.global_position.distance_to(global_position)>2.8: return
	adventure.service_point=self
	explorer.cancel_action()
	adventure.hud.open_village()
