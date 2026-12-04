class_name IronhornVisual
extends GearVisual
## The Mosswatch player body. KayKit stays available for NPCs and older scenes.
var axe_node: Node3D
var staff_node: Node3D
var grip: IronhornGrip
var using_staff := false

func configure(role: String, tint_override: Color = Color.WHITE) -> void:
	kind = "ironhorn"
	var packed := load("res://assets/ironhorn/ironhorn.glb") as PackedScene
	if packed == null:
		push_error("Missing Ironhorn model")
		return
	var imported := packed.instantiate() as Node3D
	if imported == null:
		push_error("Ironhorn model could not be created")
		return
	model = imported
	model.name = "IronhornModel"
	add_child(model)
	var skeletons := model.find_children("*", "Skeleton3D", true, false)
	var players := model.find_children("*", "AnimationPlayer", true, false)
	if skeletons.is_empty() or players.is_empty():
		push_error("Ironhorn model has no skeleton or animation player")
		return
	skeleton = skeletons[0] as Skeleton3D
	animator = players[0] as AnimationPlayer
	# Match the KayKit rigs: the imported model faces +Z, gameplay faces -Z.
	model.rotation.y = PI
	_map_clips()
	for key in ["idle", "walk", "run"]:
		var clip_name := str(clips.get(key, ""))
		if clip_name != "" and animator.has_animation(clip_name):
			animator.get_animation(clip_name).loop_mode = Animation.LOOP_LINEAR
	_claim_weapons()
	_fit_height()
	if is_instance_valid(axe_node):
		# Shifts the haft from beside the forearm into the closed right hand.
		axe_node.position += Vector3(0.0, 0.05, -0.18)
		axe_node.rotation_degrees += Vector3(-80.0, 0.0, 0.0)
	_install_grip()
	call_deferred("_bake_when_idle")
	_flatten_materials(model)
	for child in model.find_children("*", "MeshInstance3D", true, false):
		meshes.append(child as MeshInstance3D)
	if dead and clips.has("death"):
		set_dead(true, true)
	else:
		_play("idle", 1.0)
	use_staff_weapon(false)


func _animation_named(wanted: String) -> String:
	if animator.has_animation(wanted):
		return wanted
	for clip_name in animator.get_animation_list():
		var text := str(clip_name)
		if text == wanted or text.ends_with("/" + wanted) or text.ends_with(wanted):
			return text
	return ""


func _pick_clip(options: Array) -> String:
	for option in options:
		var found := _animation_named(str(option))
		if found != "":
			return found
	return _animation_named("Idle")


func _map_clips() -> void:
	var idle := _pick_clip(["Idle"])
	var walk := _pick_clip(["Walking", "Idle"])
	var run := _pick_clip(["Running", "Walking", "Idle"])
	var jump := _pick_clip(["Jump_Run", "Idle"])
	var action_clip := jump if jump != "" else idle
	clips = {
		"idle": idle,
		"walk": walk,
		"run": run,
		"jump": jump,
		"attack": action_clip,
		"unarmed": action_clip,
		"sword": action_clip,
		"spear": action_clip,
		"gather": idle,
		"craft": idle,
		"hit": idle,
		"death": idle,
		"greet": idle,
		"guard": idle,
		"ranged": idle,
		"magic": idle,
	}


func _fit_height() -> void:
	# Highest bone is a horn tip. Fitting that to 2.40 m puts the head near 2.25 m,
	# above the Explorer's 1.82 m capsule and 2.06 m mesh. Weapons keep their own length.
	var span := _bone_span()
	if span < 0.2:
		return
	var factor := 2.40 / span
	model.scale *= Vector3.ONE * factor
	if is_instance_valid(axe_node):
		axe_node.scale /= factor
	if is_instance_valid(staff_node):
		staff_node.scale /= factor


func _bone_span() -> float:
	if skeleton == null:
		return 0.0
	var lowest := 1000.0
	var highest := -1000.0
	for index in skeleton.get_bone_count():
		var point := skeleton.to_global(skeleton.get_bone_global_pose(index).origin)
		lowest = minf(lowest, point.y)
		highest = maxf(highest, point.y)
	return highest - lowest


func _claim_weapons() -> void:
	for node in model.find_children("*", "Node3D", true, false):
		var node_name := str(node.name)
		if node_name == "IronhornAxe" or node_name.begins_with("IronhornAxe"):
			axe_node = node
		elif node_name == "IronhornStaff" or node_name.begins_with("IronhornStaff"):
			staff_node = node
	weapon = axe_node
	if axe_node == null or staff_node == null:
		push_warning("Ironhorn weapons were not found on the hand bone")


func _install_grip() -> void:
	grip = IronhornGrip.new()
	grip.name = "IronhornGrip"
	grip.staff = staff_node
	skeleton.add_child(grip)


func _bake_when_idle() -> void:
	await get_tree().process_frame
	if not is_instance_valid(grip) or skeleton == null:
		return
	grip.combat = IronhornAnims.load_or_bake(skeleton)


func action(state: String, duration := 0.8) -> void:
	if state in ["attack", "unarmed", "sword", "spear", "axe"]:
		var kind := "staff" if using_staff else "axe"
		if is_instance_valid(grip):
			grip.start_swing(kind)
		# Leave action_clock alone so the legs keep idle, walk and run under the swing.
		return
	super.action(state, duration)


func _staff_hold_rotations() -> Dictionary:
	var result := {}
	var clip_name := _animation_named("StaffHold")
	if clip_name == "":
		push_warning("Ironhorn staff pose is missing; the axe remains usable")
		return result
	var animation := animator.get_animation(clip_name)
	for track in animation.get_track_count():
		if animation.track_get_type(track) != Animation.TYPE_ROTATION_3D:
			continue
		var path := str(animation.track_get_path(track))
		var colon := path.find(":")
		if colon < 0:
			continue
		var bone_name := path.substr(colon + 1)
		if not _is_arm_bone(bone_name):
			continue
		result[bone_name] = animation.track_get_key_value(track, 0)
	return result


func _is_arm_bone(bone_name: String) -> bool:
	if "Leg" in bone_name or "Foot" in bone_name or "Toe" in bone_name:
		return false
	if "Spine" in bone_name or "Hips" in bone_name or "Head" in bone_name or "Neck" in bone_name:
		return false
	return "Arm" in bone_name or "Hand" in bone_name or "Shoulder" in bone_name


func use_staff_weapon(enabled: bool) -> void:
	using_staff = enabled
	if is_instance_valid(axe_node):
		axe_node.visible = not enabled
	if is_instance_valid(staff_node):
		staff_node.visible = enabled
	if is_instance_valid(grip):
		grip.cancel_swing()
		grip.use_staff = enabled
	weapon = staff_node if enabled else axe_node


func toggle_weapon() -> void:
	use_staff_weapon(not using_staff)


func weapon_label() -> String:
	return "double-bladed staff" if using_staff else "axe"


func apply_loadout(value: Dictionary) -> void:
	# Gear still changes the player's stats. The visible weapon is the axe or staff.
	shown_loadout = value.duplicate(true)


func apply_explorer_profile(profile: Dictionary) -> void:
	explorer_profile = M31State.normalize_profile(profile)


func set_guard(value: bool) -> void:
	if guarding == value:
		return
	guarding = value
	if guarding:
		action_clock = 0.0
		_play("idle", 1.0)
	else:
		cancel_action()


func _physics_process(_delta: float) -> void:
	if is_instance_valid(grip):
		grip.advance(_delta)
	# Planted guard used to leave the last walk or run playing, because the player
	# stops sending locomotion while the shield is up. Hold idle. The weapon pose stays on the arms.
	if guarding:
		if animator != null and (not animator.is_playing() or current_state != "idle"):
			_play("idle", 1.0)
		return
	super._physics_process(_delta)


func _flatten_materials(root: Node) -> void:
	if root is MeshInstance3D:
		var mesh_node := root as MeshInstance3D
		if mesh_node.mesh != null:
			for surface in mesh_node.mesh.get_surface_count():
				var source := mesh_node.get_active_material(surface) as StandardMaterial3D
				if source == null:
					continue
				var material := source.duplicate() as StandardMaterial3D
				material.roughness = 0.94
				material.metallic = 0.0
				material.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
				mesh_node.set_surface_override_material(surface, material)
	for child in root.get_children():
		_flatten_materials(child)
