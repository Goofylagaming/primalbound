class_name PlayerController
extends CharacterBody3D

signal resource_changed(resource_name: String, total: int)
signal status_changed(message: String)
signal destination_changed(destination: Vector3)
signal damage_taken(amount: float)

@export var move_speed := 5.2
@export var acceleration := 18.0
@export var arrival_distance := 0.35
@export var interaction_range := 2.15

var _agent: NavigationAgent3D
var _visual_root: ActorVisual
var _destination := Vector3.ZERO
var _has_destination := false
var _pending_interactable: Node = null
var _inventory: Dictionary = {}
var adventure: Node
var state: AdventureState
var combat_target: Node3D
var action_token := 0
var health := 100.0
var attack_cooldown := 0.0
var _walk_time := 0.0
var _spear_visual: Node3D
var gathering := false
var pending_hit: Node3D
var hit_clock := 0.0
var _gravity := 24.0
var chase_distance := 18.0

func _ready() -> void:
	name = "Explorer"
	add_to_group("player")
	collision_layer = 4
	collision_mask = 1
	floor_snap_length = 0.45
	floor_max_angle = deg_to_rad(50.0)
	_create_collision()
	_create_visual()
	_create_navigation_agent()
	_spear_visual = _visual_root.weapon

func _create_collision() -> void:
	var shape := CapsuleShape3D.new()
	shape.radius = 0.36
	shape.height = 1.82
	var collision := CollisionShape3D.new()
	collision.name = "ExplorerCollision"
	collision.shape = shape
	collision.position.y = 0.91
	add_child(collision)

func _create_visual() -> void:
	_visual_root = ActorVisual.new()
	_visual_root.name = "ExplorerVisual"
	add_child(_visual_root)
	_visual_root.configure("human")

func _create_navigation_agent() -> void:
	_agent = NavigationAgent3D.new()
	_agent.name = "NavigationAgent"
	# The outpost floor is 0.245 m high, above the flat prototype navmesh
	# at y=0.02. Waypoint acceptance is measured in 3D: the old 0.18 m
	# tolerance could never accept the starting waypoint below our feet.
	# Keep this separate from the tighter final-destination arrival distance.
	_agent.path_desired_distance = 0.55
	_agent.target_desired_distance = arrival_distance
	_agent.radius = 0.42
	_agent.height = 1.8
	_agent.avoidance_enabled = false
	add_child(_agent)

func cancel_action() -> void:
	gathering = false
	pending_hit = null
	hit_clock = 0
	if is_instance_valid(_visual_root): _visual_root.cancel_action()
	action_token += 1
	combat_target = null
	_pending_interactable = null
	_stop_moving()

func set_destination(world_position: Vector3) -> void:
	cancel_action()
	_set_destination_internal(world_position)
	status_changed.emit("Travelling")

func request_interaction(interactable: Node) -> void:
	if not is_instance_valid(interactable):
		return
	cancel_action()
	_pending_interactable = interactable
	var target_position: Vector3 = global_position
	if interactable is Node3D:
		target_position = (interactable as Node3D).global_position
	if interactable.has_method("get_interaction_position"):
		target_position = interactable.get_interaction_position()
	_set_destination_internal(target_position)
	status_changed.emit("Approaching %s" % _display_name(interactable))

func _set_destination_internal(world_position: Vector3) -> void:
	world_position = WorldNavigation.nearest(self,world_position)
	_destination = world_position
	_destination.y = global_position.y
	_has_destination = true
	if is_instance_valid(_agent):
		_agent.target_position = world_position
	destination_changed.emit(_destination)

func _physics_process(delta: float) -> void:
	attack_cooldown = maxf(0.0, attack_cooldown - delta)
	if is_instance_valid(pending_hit):
		hit_clock -= delta
		if hit_clock <= 0:
			var hit_target := pending_hit
			pending_hit = null
			if not hit_target.dead and hit_target == combat_target and global_position.distance_to(hit_target.global_position) <= combat_hit_reach():
				resolve_combat_hit(hit_target)
				if is_instance_valid(adventure.audio): adventure.audio.play("hit",-12)
	if is_instance_valid(combat_target):
		if combat_target.dead or global_position.distance_to(combat_target.global_position) > chase_distance:
			cancel_action()
		elif global_position.distance_to(combat_target.global_position) <= combat_reach():
			_stop_moving()
			face_point(combat_target.global_position)
			if attack_cooldown <= 0.0 and can_start_attack(combat_target):
				attack_cooldown = combat_interval()
				pending_hit = combat_target
				hit_clock = combat_hit_delay()
				_visual_root.action(combat_animation(),combat_interval()*0.94)
		else:
			_destination = combat_target.global_position
			_has_destination = true
			_agent.target_position = WorldNavigation.nearest(self,_destination)
	_visual_root.set_equipped(state != null and state.spear)
	_visual_root.locomotion(Vector2(velocity.x,velocity.z).length())
	if _pending_interactable != null and is_instance_valid(_pending_interactable):
		if global_position.distance_to(_pending_interactable.global_position) <= interaction_range:
			_arrive_and_interact()

	var desired_velocity := Vector3.ZERO
	var manual_direction := manual_movement_direction()
	if not manual_direction.is_zero_approx():
		desired_velocity = manual_direction * move_speed
		rotation.y = lerp_angle(rotation.y, atan2(-manual_direction.x, -manual_direction.z), minf(1.0, delta * 10.0))
	elif _has_destination:
		var next_position := global_position
		if is_instance_valid(_agent):
			var navigation_map: RID = _agent.get_navigation_map()
			if navigation_map.is_valid() and NavigationServer3D.map_get_iteration_id(navigation_map) > 0:
				# Advance the path before reading reachability; those flags describe
				# the previous query until get_next_path_position() updates it.
				var navigation_next := _agent.get_next_path_position()
				var navigation_offset := navigation_next - global_position
				navigation_offset.y = 0.0
				if navigation_offset.length_squared() > 0.0004:
					next_position = navigation_next
				elif _agent.is_navigation_finished():
					next_position = _agent.get_final_position()
		var direction := next_position - global_position
		direction.y = 0.0
		var remaining := Vector2(_destination.x - global_position.x, _destination.z - global_position.z).length()
		if remaining <= arrival_distance:
			_stop_moving()
			if _pending_interactable != null:
				_arrive_and_interact()
		elif direction.length_squared() > 0.001:
			direction = direction.normalized()
			desired_velocity = direction * move_speed
			var target_yaw := atan2(-direction.x, -direction.z)
			rotation.y = lerp_angle(rotation.y, target_yaw, minf(1.0, delta * 10.0))

	if not manual_direction.is_zero_approx():
		var horizontal := Vector2(velocity.x, velocity.z).move_toward(Vector2(desired_velocity.x, desired_velocity.z), acceleration * delta)
		velocity.x = horizontal.x
		velocity.z = horizontal.y
	else:
		velocity.x = move_toward(velocity.x, desired_velocity.x, acceleration * delta)
		velocity.z = move_toward(velocity.z, desired_velocity.z, acceleration * delta)
	if is_on_floor():
		velocity.y = -0.1
	else:
		velocity.y -= _gravity * delta
	move_and_slide()

func _stop_moving() -> void:
	_has_destination = false
	velocity.x = 0.0
	velocity.z = 0.0

func _arrive_and_interact() -> void:
	_stop_moving()
	var target := _pending_interactable
	_pending_interactable = null
	if is_instance_valid(target) and target.has_method("interact"):
		face_point(target.global_position)
		target.interact(self)

func add_resource(resource_name: String, amount: int) -> void:
	if state != null:
		state.add(resource_name, amount)
		resource_changed.emit(resource_name, state.count(resource_name))
		return
	var current := int(_inventory.get(resource_name, 0))
	_inventory[resource_name] = current + amount
	resource_changed.emit(resource_name, current + amount)

func get_resource_count(resource_name: String) -> int:
	if state != null:
		return state.count(resource_name)
	return int(_inventory.get(resource_name, 0))

func get_inventory_snapshot() -> Dictionary:
	if state != null:
		return state.inventory.duplicate(true)
	return _inventory.duplicate(true)

func emit_status(message: String) -> void:
	status_changed.emit(message)

func is_moving() -> bool:
	return _has_destination

func get_destination() -> Vector3:
	return _destination

func _display_name(target: Node) -> String:
	if target.has_method("get_display_name"):
		return str(target.get_display_name())
	return target.name

func attack(enemy: Node3D) -> void:
	if not is_instance_valid(enemy) or enemy.dead:
		return
	if enemy.boss and state != null and state.quest < 3:
		emit_status("Speak to Mara after clearing both Stalkers first.")
		return
	cancel_action()
	combat_target = enemy
	emit_status("Attacking " + enemy.display_name + " with Ember")

func take_damage(amount: float, attacker: Node3D = null) -> void:
	if amount <= 0.0:
		return
	action_token += 1
	if state != null: amount = state.incoming_damage(amount)
	health = maxf(0.0, health - amount)
	damage_taken.emit(amount)
	if is_instance_valid(adventure):
		adventure.show_damage(global_position+Vector3(0,2.5,0),amount,false,true)
		if is_instance_valid(adventure.audio): adventure.audio.play("hit",-18)
	if health <= 0.0 and is_instance_valid(adventure):
		adventure.respawn_player()
	elif not is_instance_valid(combat_target) and is_instance_valid(attacker) and not is_moving():
		attack(attacker)

func heal(amount: float) -> void:
	health = clampf(health + amount, 0.0, 100.0)

func face_point(point: Vector3) -> void:
	var direction := point-global_position
	direction.y = 0
	if direction.length_squared() > 0.001:
		rotation.y = atan2(-direction.x,-direction.z)

# Overridable equipment hooks; retained prototype scenes keep their original values.
func combat_reach() -> float: return 2.3
func combat_hit_reach() -> float: return 2.6
func combat_interval() -> float: return 0.85
func combat_hit_delay() -> float: return 0.32
func combat_animation() -> String: return "attack" if state != null and state.spear else "unarmed"
func take_area_damage(amount: float, attacker: Node3D = null) -> void:
	take_damage(amount,attacker)

# Legacy scenes return zero; M9.1 adds keyboard travel without replacing mouse navigation.
func manual_movement_direction() -> Vector3:
	return Vector3.ZERO

func can_start_attack(_target:Node3D)->bool:return true
func resolve_combat_hit(target:Node3D)->void:
	target.take_damage(state.attack_damage() if state != null else 4.0,false)
