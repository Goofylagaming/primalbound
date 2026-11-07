class_name MedievalArmyUnit
extends CharacterBody3D

var adventure: Node
var faction: String = "player"
var unit_type: String = "infantry"
var unit_id: String = ""
var display_name: String = "Soldier"
var is_lord: bool = false
var warband: bool = false
var persist_roster: bool = false
var order: String = "hold"
var objective: Vector3 = Vector3.ZERO
var health: float = 60.0
var max_health: float = 60.0
var damage: float = 9.0
var attack_range: float = 2.2
var move_speed: float = 3.8
var attack_interval: float = 1.1
var attack_clock: float = 0.0
var dead: bool = false
var visual: ActorVisual
var label: Label3D
var agent: NavigationAgent3D
var _target_refresh: float = 0.0

func configure(world: Node, side: String, kind: String, id_value: String, lord: bool = false, roster: bool = false) -> void:
	adventure = world
	faction = side
	unit_type = kind
	unit_id = id_value
	is_lord = lord
	persist_roster = roster
	match unit_type:
		"archer":
			max_health = 48.0
			damage = 8.0
			attack_range = 9.0
			move_speed = 3.5
			attack_interval = 1.65
		"cavalry":
			max_health = 92.0
			damage = 16.0
			attack_range = 2.5
			move_speed = 6.8
			attack_interval = 1.25
		_:
			max_health = 68.0
			damage = 10.0
			attack_range = 2.2
			move_speed = 4.0
			attack_interval = 1.05
	if is_lord:
		max_health = 185.0
		damage = 15.0
		move_speed = 4.2
	health = max_health
	display_name = ("Lord Ashcombe" if is_lord else unit_type.capitalize())
	if faction == "player":
		display_name = "Hollow Vale " + display_name
	elif not is_lord:
		display_name = "Ashcombe " + display_name

func _ready() -> void:
	name = "Army_" + unit_id
	add_to_group("medieval_army_unit")
	add_to_group("medieval_player_army" if faction == "player" else "medieval_enemy_army")
	collision_layer = 4
	collision_mask = 1
	floor_snap_length = 0.45
	_create_collision()
	_create_visual()
	agent = WorldNavigation.make_agent(self, 0.7)
	label = Label3D.new()
	label.position.y = 3.0 if unit_type == "cavalry" else 2.45
	label.font_size = 20
	label.pixel_size = 0.011
	label.outline_size = 4
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.modulate = Color("9fc2ff") if faction == "player" else Color("f0a08d")
	add_child(label)
	_update_label()

func _create_collision() -> void:
	var shape: CapsuleShape3D = CapsuleShape3D.new()
	shape.radius = 0.42 if unit_type != "cavalry" else 0.55
	shape.height = 1.85 if unit_type != "cavalry" else 2.3
	var collision: CollisionShape3D = CollisionShape3D.new()
	collision.shape = shape
	collision.position.y = shape.height * 0.5
	add_child(collision)

func _create_visual() -> void:
	visual = ActorVisual.new()
	add_child(visual)
	var tint: Color = Color("6f8fc5") if faction == "player" else Color("a95c4f")
	visual.configure("human", tint)
	if unit_type == "cavalry":
		visual.position.y = 1.05
		_build_horse()

func _build_horse() -> void:
	var root: Node3D = Node3D.new()
	root.name = "ArmyHorse"
	add_child(root)
	var coat: Color = Color("5b3b25")
	VisualFactory.add_box(root, "Body", Vector3(0.78, 0.72, 1.55), Vector3(0, 0.95, 0), coat)
	VisualFactory.add_box(root, "Neck", Vector3(0.45, 0.72, 0.45), Vector3(0, 1.42, -0.56), coat)
	VisualFactory.add_box(root, "Head", Vector3(0.48, 0.40, 0.58), Vector3(0, 1.78, -0.78), coat.lightened(0.05))
	for x_value in [-0.26, 0.26]:
		for z_value in [-0.46, 0.46]:
			VisualFactory.add_box(root, "Leg", Vector3(0.16, 0.95, 0.16), Vector3(float(x_value), 0.34, float(z_value)), coat.darkened(0.08))
	VisualFactory.add_box(root, "Saddle", Vector3(0.62, 0.14, 0.72), Vector3(0, 1.35, 0.04), Color("3c281b"))

func set_order(value: String, point: Vector3 = Vector3.ZERO) -> void:
	order = value
	objective = point
	if is_instance_valid(agent) and value in ["march","hold"]:
		agent.target_position = WorldNavigation.nearest(self, objective)

func _physics_process(delta: float) -> void:
	if dead or not is_instance_valid(adventure) or adventure.transitioning or not adventure.ready_for_play:
		return
	attack_clock = maxf(0.0, attack_clock - delta)
	_target_refresh -= delta
	_update_label()
	var target: Node3D = _nearest_hostile()
	if is_instance_valid(target):
		_fight(target, delta)
	else:
		_follow_order(delta)
	visual.locomotion(Vector2(velocity.x, velocity.z).length())
	velocity.y = -0.1 if is_on_floor() else velocity.y - 24.0 * delta
	move_and_slide()

func _nearest_hostile() -> Node3D:
	var best: Node3D = null
	var best_distance: float = 999999.0
	var group_name: String = "medieval_enemy_army" if faction == "player" else "medieval_player_army"
	for node_value in get_tree().get_nodes_in_group(group_name):
		if not node_value is Node3D:
			continue
		var unit: Node3D = node_value as Node3D
		if unit == self or bool(unit.get("dead")):
			continue
		var distance: float = global_position.distance_to(unit.global_position)
		if distance < 15.0 and distance < best_distance:
			best = unit
			best_distance = distance
	if faction == "player":
		for enemy_value in adventure.enemies:
			if not is_instance_valid(enemy_value) or bool(enemy_value.dead):
				continue
			if not str(enemy_value.enemy_id).begins_with("ashcombe_"):
				continue
			var distance: float = global_position.distance_to(enemy_value.global_position)
			if distance < 15.0 and distance < best_distance:
				best = enemy_value
				best_distance = distance
	else:
		var explorer: Node3D = adventure.player
		var player_distance: float = global_position.distance_to(explorer.global_position)
		if player_distance < 12.0 and player_distance < best_distance:
			best = explorer
	return best

func _fight(target: Node3D, delta: float) -> void:
	var distance: float = global_position.distance_to(target.global_position)
	if unit_type == "archer" and distance < 4.0:
		var retreat: Vector3 = global_position + (global_position - target.global_position).normalized() * 3.0
		_move_to(retreat, delta)
		return
	if distance > attack_range:
		_move_to(target.global_position, delta)
		return
	velocity.x = 0.0
	velocity.z = 0.0
	var facing: Vector3 = target.global_position - global_position
	if facing.length_squared() > 0.01:
		rotation.y = atan2(-facing.x, -facing.z)
	if attack_clock <= 0.0:
		attack_clock = attack_interval
		visual.action("attack", minf(0.9, attack_interval))
		_apply_damage(target)

func _apply_damage(target: Node3D) -> void:
	if target is MedievalArmyUnit:
		(target as MedievalArmyUnit).take_unit_damage(damage, self)
	elif target is FrontierEnemy:
		(target as FrontierEnemy).take_damage(damage, false)
	elif target == adventure.player:
		adventure.player.take_damage(damage, self)

func _follow_order(delta: float) -> void:
	var destination: Vector3 = global_position
	match order:
		"follow":
			if faction == "player":
				destination = adventure.player.global_position + Vector3(1.5, 0, 2.0)
			else:
				destination = objective
		"march":
			destination = objective
		"hold":
			destination = objective
		_:
			destination = objective
	if warband and faction == "ashcombe" and global_position.distance_to(adventure.HOMESTEAD_TARGET) <= 3.0:
		adventure.enemy_warband_arrived(self)
		return
	if global_position.distance_to(destination) > 0.8:
		_move_to(destination, delta)
	else:
		velocity.x = move_toward(velocity.x, 0.0, 18.0 * delta)
		velocity.z = move_toward(velocity.z, 0.0, 18.0 * delta)

func _move_to(destination: Vector3, delta: float) -> void:
	if _target_refresh <= 0.0:
		agent.target_position = WorldNavigation.nearest(self, destination)
		_target_refresh = 0.22
	var direction: Vector3 = WorldNavigation.direction(self, agent)
	var desired: Vector3 = direction * move_speed
	velocity.x = move_toward(velocity.x, desired.x, 20.0 * delta)
	velocity.z = move_toward(velocity.z, desired.z, 20.0 * delta)
	if direction.length_squared() > 0.001:
		rotation.y = lerp_angle(rotation.y, atan2(-direction.x, -direction.z), minf(1.0, delta * 8.0))

func take_unit_damage(amount: float, _attacker: Node3D = null) -> void:
	if dead or amount <= 0.0:
		return
	health = maxf(0.0, health - amount)
	if health <= 0.0:
		defeat()

func defeat() -> void:
	if dead:
		return
	dead = true
	collision_layer = 0
	velocity = Vector3.ZERO
	visual.set_dead(true)
	_update_label()
	if is_instance_valid(adventure) and adventure.has_method("army_unit_defeated"):
		adventure.army_unit_defeated(self)

func _update_label() -> void:
	if not is_instance_valid(label):
		return
	label.text = "%s\n%d/%d" % [display_name, ceili(health), ceili(max_health)] if not dead else display_name + "\nDefeated"
