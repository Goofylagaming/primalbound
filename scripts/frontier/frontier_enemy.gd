class_name FrontierEnemy
extends WildEnemy
var stage := 1
var dungeon_room := -1
var hit_damage := 3.0
var configured_hp := 40.0
var hybrid_slow_multiplier:=1.0
var hybrid_status_remaining:=0.0
var hybrid_damage_multiplier:=1.0

func _ready() -> void:
	super._ready()
	max_health = configured_hp
	health = max_health

func _physics_process(delta: float) -> void:
	if dead or not is_instance_valid(adventure) or adventure.transitioning: return
	var explorer: PlayerController = adventure.player
	hybrid_status_remaining=maxf(0.0,hybrid_status_remaining-delta)
	if hybrid_status_remaining<=0:hybrid_slow_multiplier=1.0;hybrid_damage_multiplier=1.0
	label.text = nameplate_text()
	cooldown = maxf(0,cooldown-delta)
	visual.locomotion(Vector2(velocity.x,velocity.z).length())
	var distance := global_position.distance_to(explorer.global_position)
	if distance < 4.5: engaged = true
	if engaged and (global_position.distance_to(home)>12 or explorer.global_position.distance_to(home)>16):
		engaged = false
		health = max_health
		windup = 0
		melee_pending = false
		warning_ring.hide()
		if explorer.combat_target == self: explorer.cancel_action()
	if melee_pending:
		melee_clock -= delta
		if melee_clock <= 0:
			melee_pending = false
			if engaged and distance < 2.6: explorer.take_damage(hit_damage*hybrid_damage_multiplier,self)
	var desired := Vector3.ZERO
	path_refresh -= delta
	if path_refresh <= 0:
		agent.target_position = WorldNavigation.nearest(self,explorer.global_position if engaged else home)
		path_refresh = 0.25
	if engaged:
		if boss:
			stomp_cooldown -= delta
			if windup>0:
				windup -= delta
				if windup<=0:
					warning_ring.hide()
					if explorer.global_position.distance_to(stomp_position)<3.3:
						explorer.take_area_damage(hit_damage*2*hybrid_damage_multiplier,self)
					stomp_cooldown = 6.0
			elif stomp_cooldown<=0:
				windup = 1.8
				visual.action("stomp",1.8)
				stomp_position = global_position
				warning_ring.global_position = Vector3(global_position.x,0.06,global_position.z)
				warning_ring.show()
				explorer.emit_status("GUARDIAN STOMP! Move outside the orange circle.")
		if windup <= 0:
			if distance>2:
				desired = WorldNavigation.direction(self,agent)*(2.7 if boss else 3.2)*effective_movement_multiplier()
			elif cooldown<=0:
				cooldown = 1.3
				var facing := explorer.global_position-global_position
				rotation.y = atan2(-facing.x,-facing.z)
				visual.action("attack",0.9)
				melee_pending = true
				melee_clock = 0.3
	elif global_position.distance_to(home)>0.3:
		desired = WorldNavigation.direction(self,agent)*3*effective_movement_multiplier()
	velocity.x = desired.x
	velocity.z = desired.z
	velocity.y = -0.1 if is_on_floor() else velocity.y-24*delta
	if desired.length_squared()>0.1: rotation.y = lerp_angle(rotation.y,atan2(-desired.x,-desired.z),delta*8)
	move_and_slide()

func take_damage(amount: float, from_companion: bool) -> void:
	if dead or amount<=0: return
	engaged = true
	if from_companion: damage_from_companion += amount
	health = maxf(0,health-amount)
	adventure.show_damage(global_position+Vector3(0,2.7 if boss else 1.8,0),amount,from_companion)
	if health<=0: defeat()

func defeat() -> void:
	if dead: return
	dead = true
	engaged = false
	melee_pending = false
	warning_ring.hide()
	collision_layer = 0
	velocity = Vector3.ZERO
	visual.set_dead(true)
	label.text = nameplate_text()
	adventure.encounter_defeated(self)
	_schedule_corpse_cleanup()

const CORPSE_HOLD_SECONDS := 2.6
var _corpse_released := false

func _schedule_corpse_cleanup() -> void:
	if _corpse_released or not is_inside_tree():
		return
	var timer := get_tree().create_timer(CORPSE_HOLD_SECONDS)
	timer.timeout.connect(_fade_corpse)

func _fade_corpse() -> void:
	if _corpse_released or not is_instance_valid(self) or not dead:
		return
	if is_instance_valid(visual):
		visual.visible = false
	if is_instance_valid(warning_ring):
		warning_ring.visible = false
	if is_instance_valid(label):
		var tween := create_tween()
		tween.tween_property(label, "modulate:a", 0.0, 0.35)
		tween.tween_callback(dismiss_corpse)
	else:
		dismiss_corpse()

func dismiss_corpse(immediate: bool = false) -> void:
	if _corpse_released or not is_instance_valid(self):
		return
	_corpse_released = true
	set_physics_process(false)
	set_process(false)
	collision_layer = 0
	dead = true
	# A top-level warning ring can keep the body from leaving the tree.
	if is_instance_valid(warning_ring):
		warning_ring.top_level = false
		warning_ring.hide()
	if is_instance_valid(label):
		label.visible = false
	if is_instance_valid(visual):
		# Drop the imported mesh before the corpse node is freed. Windows
		# otherwise faults during engine shutdown after this queue_free.
		if bool(visual.get_meta("meshy_carnotaurus", false)):
			var renderers: Array = visual.get_meta("meshy_meshes", [])
			for entry in renderers:
				var renderer := entry as MeshInstance3D
				if is_instance_valid(renderer):
					renderer.material_override = null
					renderer.mesh = null
			visual.set_meta("meshy_meshes", [])
		visual.visible = false
	if is_instance_valid(adventure) and adventure.has_method("_forget_stage_enemy"):
		adventure.call("_forget_stage_enemy", self)
	# free() is illegal while this method is still on the stack. The world
	# frees a replaced body after this returns. The fade path can queue itself.
	if not immediate:
		queue_free()

# Later milestones can add status effects without replacing retained enemy rules.
func movement_multiplier() -> float:
	return 1.0

func effective_movement_multiplier()->float:return movement_multiplier()*hybrid_slow_multiplier

func apply_hybrid_status(duration:float,damage_reduction:float,slow:float)->void:
	if dead:return
	hybrid_status_remaining=maxf(hybrid_status_remaining,duration)
	hybrid_damage_multiplier=minf(hybrid_damage_multiplier,1.0-clampf(damage_reduction,0.0,0.8))
	hybrid_slow_multiplier=minf(hybrid_slow_multiplier,1.0-clampf(slow,0.0,0.8))
