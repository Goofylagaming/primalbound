class_name RosterPlayerController
extends PlayerController

func attack(enemy: Node3D) -> void:
	if not is_instance_valid(enemy) or enemy.dead:
		return
	if enemy.boss and state != null and state.quest < 3:
		emit_status("Speak to Mara after clearing both Stalkers first.")
		return
	cancel_action()
	combat_target = enemy
	var companion_name := "your companion"
	if is_instance_valid(adventure) and is_instance_valid(adventure.companion):
		companion_name = str(adventure.companion.get("display_name"))
	emit_status("Attacking %s with %s" % [enemy.display_name, companion_name])
