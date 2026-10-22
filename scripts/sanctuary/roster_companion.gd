class_name RosterCompanionController
extends CompanionController
## Runtime companion presentation and combat stats for the selected Sanctuary resident.

var companion_id := "ember"
var display_name := "Ember"
var species := "Velociraptor"
var role := "Vanguard"
var attack_power := 6.0
var attack_interval := 1.0

func configure_profile(profile: Dictionary) -> void:
	if profile.is_empty():
		profile = CompanionCatalog.profile("ember")
		profile["id"] = "ember"
		profile["level"] = 1
		profile["damage"] = CompanionCatalog.attack_damage("ember", 0)
	companion_id = str(profile.get("id", "ember"))
	display_name = str(profile.get("name", "Ember"))
	species = str(profile.get("species", "Velociraptor"))
	role = str(profile.get("role", "Vanguard"))
	attack_power = maxf(1.0, float(profile.get("damage", 6.0)))
	attack_interval = maxf(0.35, float(profile.get("attack_interval", 1.0)))
	move_speed = maxf(4.0, float(profile.get("move_speed", 9.5)))
	name = display_name.replace(" ", "") + "Companion"
	pending_hit = null
	hit_clock = 0.0
	attack_cooldown = 0.0

	var visual_role := str(profile.get("visual_role", "raptor"))
	# Ember is already created by the inherited controller. Reuse an existing
	# matching visual so startup never tears down an AnimationPlayer mid-frame.
	if is_instance_valid(_visual_root) and _visual_root.kind == visual_role:
		_visual_root.name = display_name + "Model"
		return

	# A queued-for-deletion ActorVisual can still receive one physics callback
	# after it leaves the tree. Stop it and free it synchronously before the new
	# companion visual is installed, otherwise its detached AnimationPlayer may
	# attempt to play with a null animation tree.
	if is_instance_valid(_visual_root):
		_visual_root.set_physics_process(false)
		if _visual_root.get_parent() == self:
			remove_child(_visual_root)
		_visual_root.free()

	_visual_root = ActorVisual.new()
	_visual_root.name = display_name + "Model"
	add_child(_visual_root)
	_visual_root.configure(visual_role)

func _physics_process(delta: float) -> void:
	_time += delta
	if not is_instance_valid(_visual_root):
		return
	_visual_root.locomotion(Vector2(velocity.x, velocity.z).length())
	if not is_instance_valid(player):
		return

	if is_instance_valid(pending_hit):
		hit_clock -= delta
		if hit_clock <= 0:
			var target := pending_hit
			pending_hit = null
			if not target.dead and player.combat_target == target and global_position.distance_to(target.global_position) <= 2.9:
				target.take_damage(attack_power, true)

	attack_cooldown = maxf(0.0, attack_cooldown - delta)
	var desired_position := player.global_position + player.global_transform.basis * Vector3(1.4, 0, 2.0)
	var enemy: Node3D = player.combat_target
	var fighting: bool = is_instance_valid(enemy) and not enemy.dead and global_position.distance_to(player.global_position) < 16.0
	if fighting:
		desired_position = enemy.global_position
		if global_position.distance_to(desired_position) <= 2.7 and attack_cooldown <= 0:
			attack_cooldown = attack_interval
			var direction := desired_position - global_position
			rotation.y = atan2(-direction.x, -direction.z)
			_visual_root.action("attack", minf(0.8, attack_interval))
			pending_hit = enemy
			hit_clock = minf(0.32, attack_interval * 0.35)

	var distance_to_player := global_position.distance_to(player.global_position)
	if distance_to_player > teleport_distance:
		global_position = WorldNavigation.nearest(self, player.global_position + Vector3(1.5, 0.2, 1.5)) + Vector3(0, 0.1, 0)
		velocity = Vector3.ZERO
	_target_refresh -= delta
	if _target_refresh <= 0:
		_agent.target_position = WorldNavigation.nearest(self, desired_position)
		_target_refresh = 0.25
	var offset := desired_position - global_position
	offset.y = 0.0
	var distance := offset.length()
	var stopping := 2.2 if fighting else 1.4
	if distance > (2.7 if fighting else 2.6):
		following = true
	if distance <= stopping:
		following = false
	var desired := Vector3.ZERO
	if following and distance > 0.001:
		desired = WorldNavigation.direction(self, _agent) * move_speed
		rotation.y = lerp_angle(rotation.y, atan2(-desired.x, -desired.z), minf(1.0, delta * 9))
	velocity.x = move_toward(velocity.x, desired.x, 20.0 * delta)
	velocity.z = move_toward(velocity.z, desired.z, 20.0 * delta)
	velocity.y = -0.1 if is_on_floor() else velocity.y - _gravity * delta
	move_and_slide()
