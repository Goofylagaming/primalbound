class_name TrainingGroundPoint
extends FrontierPoint

func interact(explorer: Node) -> void:
	if not is_instance_valid(adventure) or explorer.global_position.distance_to(global_position) > 2.8:
		return
	if adventure.has_method("open_training_grounds"):
		adventure.open_training_grounds()
