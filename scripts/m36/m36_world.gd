class_name M36World
extends M35World
## M36 stores the M33 campaign in per-profile, checksummed local envelopes.
## M36.6 adds 19 original creature silhouettes to existing World stage slots.
## M36.5 Mini Rex remains the fifth encounter, with identical stage rewards and saves.

const EXPLORER_BODY_PATH := "user://explorer_body.txt"

var mini_rex_spawn_stage := -1
var world_species_spawn_id := ""
var named_guardian_spawn_id := ""

func _mosswatch_courtyard_contains(pos: Vector3) -> bool:
	if tier != 1 or region != 0 or in_dungeon: return false
	var xz := Vector2(pos.x, pos.z)
	return Rect2(-84, -3, 47, 26).has_point(xz) or Rect2(-84, -3, 17, 46).has_point(xz)

func _near_route(pos: Vector3) -> bool:
	return _mosswatch_courtyard_contains(pos) or super._near_route(pos)

func placement_clear(pos: Vector3, ignore: ResourceNode = null) -> bool:
	return not _mosswatch_courtyard_contains(pos) and super.placement_clear(pos, ignore)

func _build_zone() -> void:
	super._build_zone()
	if tier != 1 or region != 0 or in_dungeon: return
	# Joined town courtyards leave the combat camps and their rewards untouched.
	for plot in [[Vector3(-60.5, 0.013, 10), Vector3(47, 0.025, 26)], [Vector3(-75.5, 0.013, 20), Vector3(17, 0.025, 46)]]:
		var courtyard := scenery.box(scenery, plot[0], plot[1], Color("8b8764"))
		courtyard.add_to_group("mosswatch_service_courtyard")
	_install_mosswatch_density()

func _install_mosswatch_density() -> void:
	# Kept in this script. Loading a second script from here made Windows fail
	# to register M36World. Extra trees, rocks and grass use one MultiMesh each
	# and add no collision. On llvmpipe the ring was 3 extra draw calls.
	if tier != 1 or region != 0 or in_dungeon or not is_instance_valid(zone_root):
		return
	var root := Node3D.new()
	root.name = "MosswatchDensity"
	zone_root.add_child(root)
	var rng := RandomNumberGenerator.new()
	rng.seed = 36071
	var center := Vector3(-62, 0, 16)
	_density_scatter(root, "Trees", _density_tree_mesh(), rng, center, 16.0, 54.0, 160, 0.85, 1.45, Color("3d6a4a"), true)
	_density_scatter(root, "Rocks", _density_rock_mesh(), rng, center, 18.0, 56.0, 70, 0.7, 1.8, Color("6d7264"), true)
	_density_scatter(root, "Grass", _density_grass_mesh(), rng, center, 6.0, 58.0, 2200, 0.7, 1.5, Color("6e8a52"), false)

func _density_scatter(root: Node3D, node_name: String, mesh: ArrayMesh, rng: RandomNumberGenerator, center: Vector3, inner: float, outer: float, count: int, scale_min: float, scale_max: float, tint: Color, skip_routes: bool) -> void:
	var multi := MultiMesh.new()
	multi.transform_format = MultiMesh.TRANSFORM_3D
	multi.use_colors = true
	multi.mesh = mesh
	multi.instance_count = count
	var placed := 0
	for _attempt in count * 12:
		if placed >= count:
			break
		var angle := rng.randf() * TAU
		var radius := rng.randf_range(inner, outer)
		var point := center + Vector3(cos(angle) * radius, 0.0, sin(angle) * radius)
		if _density_blocked(point, skip_routes):
			continue
		var scale_value := rng.randf_range(scale_min, scale_max)
		var basis := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(scale_value, rng.randf_range(scale_min, scale_max), scale_value))
		multi.set_instance_transform(placed, Transform3D(basis, point))
		multi.set_instance_color(placed, tint.lerp(Color.WHITE, rng.randf() * 0.25))
		placed += 1
	for index in range(placed, count):
		multi.set_instance_transform(index, Transform3D(Basis.from_scale(Vector3.ZERO), Vector3.ZERO))
		multi.set_instance_color(index, Color(0, 0, 0, 0))
	var node := MultiMeshInstance3D.new()
	node.name = node_name
	node.multimesh = multi
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.roughness = 1.0
	material.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	node.material_override = material
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(node)

func _density_blocked(point: Vector3, skip_routes: bool) -> bool:
	if _mosswatch_courtyard_contains(point):
		return true
	if skip_routes and _near_route(point):
		return true
	return false

func _density_tree_mesh() -> ArrayMesh:
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	_density_box(surface, Vector3(0, 1.15, 0), Vector3(0.28, 2.3, 0.28), Color("4a3b2c"))
	_density_cone(surface, Vector3(0, 3.15, 0), 1.35, 2.35, Color("2f6a45"))
	surface.generate_normals()
	return surface.commit()

func _density_rock_mesh() -> ArrayMesh:
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	_density_box(surface, Vector3(0, 0.38, 0), Vector3(1.4, 0.76, 1.1), Color("74796c"))
	_density_box(surface, Vector3(0.15, 0.7, 0.05), Vector3(0.7, 0.4, 0.6), Color("8a8d7c"))
	surface.generate_normals()
	return surface.commit()

func _density_grass_mesh() -> ArrayMesh:
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	surface.set_color(Color("6a8a4e"))
	for vertex in [Vector3(-0.08, 0, 0), Vector3(0.08, 0, 0), Vector3(0.02, 0.55, 0.04)]:
		surface.add_vertex(vertex)
	surface.set_color(Color("7d9a58"))
	for vertex in [Vector3(0, 0, -0.08), Vector3(0, 0, 0.08), Vector3(0.03, 0.48, 0)]:
		surface.add_vertex(vertex)
	surface.generate_normals()
	return surface.commit()

func _density_box(surface: SurfaceTool, center: Vector3, size: Vector3, color: Color) -> void:
	var half := size * 0.5
	var corners := [
		center + Vector3(-half.x, -half.y, -half.z),
		center + Vector3(half.x, -half.y, -half.z),
		center + Vector3(half.x, -half.y, half.z),
		center + Vector3(-half.x, -half.y, half.z),
		center + Vector3(-half.x, half.y, -half.z),
		center + Vector3(half.x, half.y, -half.z),
		center + Vector3(half.x, half.y, half.z),
		center + Vector3(-half.x, half.y, half.z),
	]
	for quad in [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]:
		surface.set_color(color)
		for index in [0, 1, 2, 0, 2, 3]:
			surface.add_vertex(corners[quad[index]])

func _density_cone(surface: SurfaceTool, center: Vector3, radius: float, height: float, color: Color) -> void:
	var sides := 7
	var tip := center + Vector3(0, height * 0.5, 0)
	var base_y := center.y - height * 0.5
	for side in sides:
		var a0 := TAU * float(side) / float(sides)
		var a1 := TAU * float(side + 1) / float(sides)
		var p0 := Vector3(cos(a0) * radius, base_y, sin(a0) * radius)
		var p1 := Vector3(cos(a1) * radius, base_y, sin(a1) * radius)
		surface.set_color(color)
		surface.add_vertex(p0)
		surface.add_vertex(tip)
		surface.add_vertex(p1)

func mini_rex_encounter(stage: int) -> bool:
	var info := ExpeditionCatalog.encounter(stage)
	return not info.is_empty() and not bool(info.boss) and int(info.level) % 10 == 5

func _spawn_stage(stage: int, serial: int) -> void:
	mini_rex_spawn_stage = stage if serial == zone_serial and mini_rex_encounter(stage) else -1
	world_species_spawn_id = WorldSpeciesRoster.species_for_stage(stage) if serial == zone_serial else ""
	named_guardian_spawn_id = WorldSpeciesRoster.guardian_species_for_stage(stage) if serial == zone_serial else ""
	super._spawn_stage(stage, serial)
	if mini_rex_spawn_stage == stage and not enemies.is_empty():
		var current: WildEnemy = enemies[0]
		if is_instance_valid(current) and current is MiniRexEnemy:
			current.display_name = "%d / Mini Rex" % stage
			if is_instance_valid(player):
				player.emit_status("Stage %d: Mini Rex. Click the creature to attack." % stage)
	if not world_species_spawn_id.is_empty() and not enemies.is_empty():
		var wild: WildEnemy = enemies[0]
		if is_instance_valid(wild) and wild is WorldSpeciesEnemy:
			wild.display_name = "%d / %s" % [stage, WorldSpeciesRoster.display_name(world_species_spawn_id)]
			if is_instance_valid(player):
				player.emit_status("Stage %d: %s. Click the creature to attack." % [stage, WorldSpeciesRoster.display_name(world_species_spawn_id)])
	mini_rex_spawn_stage = -1
	world_species_spawn_id = ""
	named_guardian_spawn_id = ""

func _make_enemy() -> FrontierEnemy:
	if not named_guardian_spawn_id.is_empty():
		var guardian := load("res://scripts/named_guardian_enemy.gd").new() as FrontierEnemy
		guardian.set("species_id", named_guardian_spawn_id)
		return guardian
	if mini_rex_spawn_stage > 0:
		return MiniRexEnemy.new()
	if not world_species_spawn_id.is_empty():
		var animal := WorldSpeciesEnemy.new()
		animal.species_id = world_species_spawn_id
		return animal
	return super._make_enemy()

func explorer_body() -> String:
	if not FileAccess.file_exists(EXPLORER_BODY_PATH):
		return "human"
	var text := FileAccess.get_file_as_string(EXPLORER_BODY_PATH).strip_edges()
	return "ironhorn" if text == "ironhorn" else "human"

func set_explorer_body(body: String) -> void:
	var choice := "ironhorn" if body == "ironhorn" else "human"
	var file := FileAccess.open(EXPLORER_BODY_PATH, FileAccess.WRITE)
	if file != null:
		file.store_string(choice)
		file.close()
	_apply_explorer_body()

func _ready() -> void:
	super._ready()
	name = "PrimalboundWorldM36"
	# Campaign saves do not store a body. A missing choice file stays the human Explorer.
	if explorer_body() == "ironhorn":
		_apply_explorer_body()
	if is_instance_valid(hud):
		for label in hud.root_control.find_children("*", "Label", true, false):
			if label.text.begins_with("PRIMALBOUND / M36"):
				label.text = "PRIMALBOUND / M" + str(ProjectSettings.get_setting("application/config/version", "0.36.7")).trim_prefix("0.").trim_suffix(".0")
		if hud.has_method("set_status"):
			hud.call("set_status", "Ready to explore. Open the Journal for routes and services.")

func _apply_explorer_body() -> void:
	if not is_instance_valid(player):
		return
	if explorer_body() == "ironhorn":
		_use_ironhorn()
	else:
		_use_human_explorer()

func _use_ironhorn() -> void:
	if player._visual_root is IronhornVisual:
		return
	var previous: Node = player._visual_root
	var visual := IronhornVisual.new()
	visual.name = "IronhornVisual"
	player.add_child(visual)
	visual.configure("ironhorn")
	player._visual_root = visual
	player._spear_visual = visual.weapon
	if player.has_method("sync_equipment"):
		player.sync_equipment()
	if is_instance_valid(previous):
		previous.queue_free()
	var collision := player.get_node_or_null("ExplorerCollision") as CollisionShape3D
	if collision != null:
		var shape := CapsuleShape3D.new()
		shape.radius = 0.48
		shape.height = 2.25
		collision.shape = shape
		collision.position.y = 1.125
	if is_instance_valid(player._agent):
		player._agent.radius = 0.48
		player._agent.height = 2.2
	player.interaction_range = 2.85
	if is_instance_valid(camera_controller):
		camera_controller.max_zoom = 24.0
		camera_controller.set_zoom(minf(camera_controller.get_zoom(), 22.0))

func _use_human_explorer() -> void:
	if not (player._visual_root is IronhornVisual):
		return
	var previous: Node = player._visual_root
	var visual := GearVisual.new()
	visual.name = "ExplorerVisual"
	player.add_child(visual)
	visual.configure("human")
	player._visual_root = visual
	player._spear_visual = visual.weapon
	if player.has_method("sync_equipment"):
		player.sync_equipment()
	if is_instance_valid(previous):
		previous.queue_free()
	var collision := player.get_node_or_null("ExplorerCollision") as CollisionShape3D
	if collision != null:
		var shape := CapsuleShape3D.new()
		shape.radius = 0.36
		shape.height = 1.82
		collision.shape = shape
		collision.position.y = 0.91
	if is_instance_valid(player._agent):
		player._agent.radius = 0.42
		player._agent.height = 1.8
	player.interaction_range = 2.15
	if is_instance_valid(camera_controller):
		camera_controller.max_zoom = 28.0
		camera_controller.set_zoom(19.0)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey:
		var key := event as InputEventKey
		if key.pressed and not key.echo and key.keycode == KEY_Z and not key.ctrl_pressed and not key.alt_pressed and not key.meta_pressed:
			var focus := get_viewport().gui_get_focus_owner()
			if not (focus is LineEdit or focus is TextEdit) and is_instance_valid(player) and player._visual_root is IronhornVisual:
				var visual := player._visual_root as IronhornVisual
				visual.toggle_weapon()
				player.emit_status("Ironhorn weapon: %s. Press Z to switch." % visual.weapon_label())
				get_viewport().set_input_as_handled()
				return
	super._unhandled_input(event)

func _make_mission_save() -> MissionLodgeSave:
	return M36Save.new()

func _make_mission_hud() -> MissionLodgeHUD:
	return M36HUD.new()

func m36_save() -> M36Save:
	return frontier_store as M36Save

func m36_profile_id() -> String:
	return str(M36Profiles.active_profile_id)

func m36_profile_path() -> String:
	return M36Profiles.profile_path(m36_profile_id())

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.version = M33Save.M33_VERSION
	return data

func save_progress(manual: bool = false) -> bool:
	if training_session_active:
		return true
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():
		return false
	if testing:
		return true
	if save_blocked or not is_instance_valid(fstate) or not M36Save.profile_id_valid(m36_profile_id()):
		return false
	m33_state().effective_now()
	var store := m36_save()
	var ok := store.write_profile(m36_profile_id(), snapshot(), m36_profile_path())
	hud.save_status = "M36 saved locally · %s" % str(M36Profiles.active_profile().get("name", "Profile")) if ok else "SAVE FAILED"
	if manual or not ok:
		player.emit_status(hud.save_status if ok else store.last_error)
	return ok

func load_progress(manual: bool = false) -> bool:
	if transitioning or pending_spawn or in_combat() or training_session_active:
		return false
	var store := m36_save()
	var profile_id := m36_profile_id()
	var path := m36_profile_path()
	var data := store.load_profile(profile_id, path, M36Profiles.legacy_path)
	if data.is_empty():
		var existing := false
		var source_paths: Array[String] = [path, path + ".bak"]
		source_paths.append_array(M36Profiles.legacy_save_paths())
		for source_path in source_paths:
			if FileAccess.file_exists(source_path):
				existing = true
				break
		save_blocked = existing
		if manual or save_blocked:
			player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_profile(profile_id, data, path):
		save_blocked = true
		if manual:
			player.emit_status(store.last_error)
		return false
	save_blocked = false
	return apply_snapshot(data)

func _restore_progress(data: Dictionary) -> void:
	await super._restore_progress(data)
	if is_instance_valid(hud):
		var recovery := " · recovered from history" if m36_save().recovered_history else (" · recovered from backup" if m36_save().recovered_backup else "")
		hud.save_status = "M36 profile loaded%s" % recovery
		hud.refresh()

func sync_cloud_profile() -> Dictionary:
	if not M36CloudClient.is_signed_in():
		return {"ok": false, "reason": "Sign in from the profile screen before syncing."}
	if not M36CloudClient.preview_acknowledged and bool(M36CloudClient.capabilities.get("temporaryDatabase", false)):
		return {"ok": false, "reason": "Review the temporary cloud storage notice on the profile screen before syncing."}
	var profile := M36Profiles.active_profile()
	if str(profile.get("cloud_user_id", "")) != M36CloudClient.user_id:
		return {"ok": false, "reason": "This local profile is not linked to the signed-in account. Sign in from the profile screen and compare copies first."}
	if not save_progress(false):
		return {"ok": false, "reason": "Save locally first; cloud sync is unavailable during combat, travel, or a blocked save."}
	var payload := snapshot()
	var remote := await M36CloudClient.fetch_world_save()
	if not bool(remote.get("ok", false)):
		return {"ok": false, "reason": str(remote.get("error", "Cloud save could not be read."))}
	var revision := int(remote.get("revision", 0))
	var checksum := M36Save.payload_checksum(payload)
	if remote.get("payload") is Dictionary and M36Save.payload_checksum(remote.payload) == checksum:
		M36Profiles.record_cloud_revision(m36_profile_id(), revision, str(remote.get("updated_at", "")), checksum)
		return {"ok": true, "reason": "Local and cloud saves already match at revision %d." % revision}
	if revision != int(profile.get("cloud_revision", 0)):
		return {"ok": false, "reason": "The cloud save changed since this profile last checked it. Nothing was overwritten; return to the profile screen to compare both copies."}
	var result := await M36CloudClient.upload_world_save(payload, revision)
	if not bool(result.get("ok", false)):
		return {"ok": false, "reason": str(result.get("error", "Cloud upload failed."))}
	M36Profiles.record_cloud_revision(m36_profile_id(), int(result.revision), str(result.get("updated_at", "")), str(result.get("checksum", checksum)))
	return {"ok": true, "reason": "Cloud save updated to revision %d. Local progress remains saved on this device." % int(result.revision)}
