class_name MissionLodgePoint
extends FrontierPoint
func interact(explorer:Node)->void:
 if not is_instance_valid(adventure) or not adventure.lodge_available():return
 adventure.service_point=self
 adventure.hud.open_mission_lodge()
