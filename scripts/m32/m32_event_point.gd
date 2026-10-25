class_name M32EventPoint
extends FrontierPoint

var event_map_id := -1

func interact(explorer: Node) -> void:
	if not is_instance_valid(adventure) or adventure.transitioning or explorer.global_position.distance_to(global_position) > 3.0:
		return
	if adventure.in_combat():
		explorer.emit_status("Finish combat before opening the regional event.")
		return
	if adventure.has_method("open_regional_event"):
		adventure.call("open_regional_event", event_map_id)
