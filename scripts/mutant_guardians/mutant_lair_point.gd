class_name MutantLairPoint
extends FrontierPoint

var mutant_id:=""
func interact(_explorer:Node)->void:
	if not is_instance_valid(adventure) or not adventure.has_method("open_mutant_lair"):return
	if adventure.in_combat() or adventure.transitioning or adventure.pending_spawn:return
	if adventure.player.global_position.distance_to(global_position)>3.0:return
	if adventure.has_method("open_mutant_lair"):adventure.open_mutant_lair(mutant_id)

