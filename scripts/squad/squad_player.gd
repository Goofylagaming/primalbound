class_name SquadPlayer
extends GearPlayer

func cancel_action() -> void:
	super.cancel_action()
	if is_instance_valid(adventure) and is_instance_valid(adventure.companion) and adventure.companion is SquadCompanion:
		(adventure.companion as SquadCompanion).cancel_skill()

func take_damage(amount: float, attacker: Node3D=null) -> void:
	var previous_blocks := blocked_hits
	super.take_damage(amount,attacker)
	if blocked_hits>previous_blocks and is_instance_valid(adventure):
		adventure.record_event("Shield blocked a frontal hit. Guard %d/100." % int(guard))

func _break_guard() -> void:
	super._break_guard()
	if is_instance_valid(adventure): adventure.record_event("GUARD BROKEN / move away and let the meter recover.")
