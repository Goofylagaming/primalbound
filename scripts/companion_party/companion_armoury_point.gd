class_name CompanionArmouryPoint
extends FrontierPoint

func interact(explorer:Node)->void:
	if not is_instance_valid(adventure) or not adventure.armoury_available():return
	adventure.service_point=self
	adventure.hud.open_companion_party()
