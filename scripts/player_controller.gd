class_name PlayerController
extends CharacterBody3D

signal resource_changed(resource_name: String, total: int)
signal status_changed(message: String)
signal destination_changed(destination: Vector3)

@export var move_speed := 5.2
@export var acceleration := 18.0
@export var arrival_distance := 0.35
@export var interaction_range := 2.15

var _agent: NavigationAgent3D
var _visual_root: Node3D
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
var _gravity := 24.0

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
	_spear_visual = Node3D.new()
	_spear_visual.position = Vector3(0.5, 1.0, -0.2)
	_visual_root.add_child(_spear_visual)
	VisualFactory.add_cylinder(_spear_visual, "SpearShaft", 0.045, 2.2, Vector3(0, 0.1, 0), PrimalPalette.BARK)
	VisualFactory.add_sphere(_spear_visual, "FlintTip", 0.13, Vector3(0, 1.3, 0), PrimalPalette.STONE, Vector3(0.65, 2.3, 0.6))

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
	_visual_root = Node3D.new()
	_visual_root.name = "ExplorerVisual"
	add_child(_visual_root)
	VisualFactory.add_capsule(_visual_root, "Torso", 0.34, 1.18, Vector3(0, 1.20, 0), PrimalPalette.CLOTH)
	VisualFactory.add_sphere(_visual_root, "Head", 0.27, Vector3(0, 2.03, 0), Color("#b98762"))
	VisualFactory.add_cylinder(_visual_root, "LeftArm", 0.10, 0.83, Vector3(-0.43, 1.28, 0), PrimalPalette.CLOTH, Vector3(0, 0, -8))
	VisualFactory.add_cylinder(_visual_root, "RightArm", 0.10, 0.83, Vector3(0.43, 1.28, 0), PrimalPalette.CLOTH, Vector3(0, 0, 8))
	VisualFactory.add_cylinder(_visual_root, "LeftLeg", 0.12, 0.78, Vector3(-0.17, 0.43, 0), PrimalPalette.CHARCOAL_LIGHT)
	VisualFactory.add_cylinder(_visual_root, "RightLeg", 0.12, 0.78, Vector3(0.17, 0.43, 0), PrimalPalette.CHARCOAL_LIGHT)
	VisualFactory.add_box(_visual_root, "Backpack", Vector3(0.58, 0.72, 0.28), Vector3(0, 1.28, 0.32), PrimalPalette.FOREST_GREEN)
	VisualFactory.add_box(_visual_root, "AmberScarf", Vector3(0.50, 0.12, 0.42), Vector3(0, 1.73, -0.02), PrimalPalette.AMBER)
	VisualFactory.add_box(_visual_root, "FacingMarker", Vector3(0.12, 0.12, 0.26), Vector3(0, 1.52, -0.38), PrimalPalette.AMBER_PALE)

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
	_destination = world_position
	_destination.y = global_position.y
	_has_destination = true
	if is_instance_valid(_agent):
		_agent.target_position = world_position
	destination_changed.emit(_destination)

func _physics_process(delta: float) -> void:
	attack_cooldown = maxf(0.0, attack_cooldown - delta)
	_walk_time += delta
	if is_instance_valid(combat_target):
		if combat_target.dead or global_position.distance_to(combat_target.global_position) > 18.0:
			cancel_action()
		elif global_position.distance_to(combat_target.global_position) <= 2.3:
			_stop_moving()
			if attack_cooldown <= 0.0:
				attack_cooldown = 0.85
				var damage := 13 if state != null and state.spear else 4
				combat_target.take_damage(damage, false)
				if is_instance_valid(_spear_visual):
					_spear_visual.rotation.x = -0.65
		else:
			_destination = combat_target.global_position
			_has_destination = true
			_agent.target_position = _destination
	if is_instance_valid(_spear_visual):
		_spear_visual.visible = state != null and state.spear
		_spear_visual.rotation.x = move_toward(_spear_visual.rotation.x, 0.0, delta * 3.0)
	var walking := Vector2(velocity.x, velocity.z).length() > 0.2
	if is_instance_valid(_visual_root):
		_visual_root.get_node("LeftLeg").rotation.x = sin(_walk_time * 9.0) * 0.3 if walking else 0.0
		_visual_root.get_node("RightLeg").rotation.x = -sin(_walk_time * 9.0) * 0.3 if walking else 0.0
	if _pending_interactable != null and is_instance_valid(_pending_interactable):
		if global_position.distance_to(_pending_interactable.global_position) <= interaction_range:
			_arrive_and_interact()

	var desired_velocity := Vector3.ZERO
	if _has_destination:
		var next_position := _destination
		if is_instance_valid(_agent):
			var navigation_map: RID = _agent.get_navigation_map()
			if navigation_map.is_valid() and NavigationServer3D.map_get_iteration_id(navigation_map) > 0:
				# Advance the path before reading reachability; those flags describe
				# the previous query until get_next_path_position() updates it.
				var navigation_next := _agent.get_next_path_position()
				var navigation_offset := navigation_next - global_position
				navigation_offset.y = 0.0
				if _agent.is_target_reachable() and not _agent.is_navigation_finished() and navigation_offset.length_squared() > 0.0004:
					next_position = navigation_next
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
	health = maxf(0.0, health - amount)
	if health <= 0.0 and is_instance_valid(adventure):
		adventure.respawn_player()
	elif not is_instance_valid(combat_target) and is_instance_valid(attacker) and not _has_destination:
		attack(attacker)

func heal(amount: float) -> void:
	health = clampf(health + amount, 0.0, 100.0)
