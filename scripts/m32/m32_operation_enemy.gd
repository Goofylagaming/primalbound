class_name M32OperationEnemy
extends FrontierEnemy

var content_kind := ""
var content_id := ""
var content_step := -1

func defeat() -> void:
	if dead:
		return
	dead = true
	engaged = false
	melee_pending = false
	warning_ring.hide()
	collision_layer = 0
	velocity = Vector3.ZERO
	visual.set_dead(true)
	label.text = display_name + "\nDefeated"
	if is_instance_valid(adventure) and adventure.has_method("m32_content_enemy_defeated"):
		adventure.call("m32_content_enemy_defeated", self)
