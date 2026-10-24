class_name NurseryPoint
extends FrontierPoint

func interact(explorer:Node)->void:
	if not is_instance_valid(adventure) or not adventure.nursery_available():return
	adventure.service_point=self
	adventure.hud.open_nursery()
