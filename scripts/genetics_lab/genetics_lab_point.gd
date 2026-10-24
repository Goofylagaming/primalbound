class_name GeneticsLabPoint
extends FrontierPoint

func interact(_explorer:Node)->void:
	if not is_instance_valid(adventure) or not adventure.has_method("genetics_available") or not adventure.genetics_available():return
	adventure.service_point=self
	if adventure.hud.has_method("open_genetics_lab"):adventure.hud.open_genetics_lab()

