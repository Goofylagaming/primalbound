class_name M32OperationPoint
extends FrontierPoint

func interact(explorer: Node) -> void:
	if not is_instance_valid(adventure) or adventure.transitioning or explorer.global_position.distance_to(global_position) > 3.0:
		return
	if adventure.in_combat():
		explorer.emit_status("Finish the encounter before using the operation marker.")
		return
	if adventure.has_method("open_operation_node"):
		adventure.call("open_operation_node")
