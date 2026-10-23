class_name FrontierRaidEnemy
extends FrontierEnemy
## Raid attackers push toward the homestead instead of leashing back to a camp.
var raid_target := Vector3.ZERO
var raid_index := 0

func _physics_process(delta: float) -> void:
	if dead or not is_instance_valid(adventure) or adventure.transitioning: return
	var explorer: PlayerController = adventure.player
	label.text = display_name + "\n%d / %d HP" % [ceili(health), ceili(max_health)]
	cooldown = maxf(0, cooldown - delta)
	visual.locomotion(Vector2(velocity.x, velocity.z).length())
	if global_position.distance_to(raid_target) <= 2.3:
		adventure.raid_breach(self)
		return
	var dist := global_position.distance_to(explorer.global_position)
	if melee_pending:
		melee_clock -= delta
		if melee_clock <= 0:
			melee_pending = false
			if dist < 2.6: explorer.take_damage(hit_damage, self)
	var desired := Vector3.ZERO
	path_refresh -= delta
	if path_refresh <= 0:
		agent.target_position = WorldNavigation.nearest(self, raid_target)
		path_refresh = 0.25
	if dist < 2.2 and cooldown <= 0:
		cooldown = 1.3
		var facing := explorer.global_position - global_position
		rotation.y = atan2(-facing.x, -facing.z)
		visual.action("attack", 0.9)
		melee_pending = true; melee_clock = 0.3
	else:
		desired = WorldNavigation.direction(self, agent) * (2.45 if boss else 3.15)
	velocity.x = desired.x; velocity.z = desired.z
	velocity.y = -0.1 if is_on_floor() else velocity.y - 24 * delta
	if desired.length_squared() > 0.1: rotation.y = lerp_angle(rotation.y, atan2(-desired.x, -desired.z), delta * 8)
	move_and_slide()

func defeat() -> void:
	if dead: return
	dead = true; melee_pending = false; collision_layer = 0; velocity = Vector3.ZERO
	warning_ring.hide(); visual.set_dead(true); label.text = display_name + "\nDefeated"
	adventure.encounter_defeated(self)
