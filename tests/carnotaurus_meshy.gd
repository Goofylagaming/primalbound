extends Node
## Headless check for Josh's Meshy Carnotaurus, plus optional screenshots.
const MeshyScript = preload("res://scripts/creatures/meshy_carnotaurus.gd")
var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	call_deferred("run")

func frames(count: int) -> void:
	for _index in count:
		await get_tree().process_frame

func run() -> void:
	check(ResourceLoader.exists(MeshyScript.PATH), "Meshy Carnotaurus GLB is a project resource so export embeds it in the PCK")
	var packed := load(MeshyScript.PATH) as PackedScene
	check(packed != null, "Meshy Carnotaurus GLB instantiates")
	var probe := packed.instantiate() as Node3D if packed != null else null
	if probe != null:
		add_child(probe)
		var mesh := probe.find_children("*", "MeshInstance3D", true, false)
		check(not mesh.is_empty(), "imported mesh exists")
		if not mesh.is_empty():
			var box: AABB = (mesh[0] as MeshInstance3D).mesh.get_aabb()
			var length := box.size.z
			var center_z := box.position.z + box.size.z * 0.5
			check(absf(length - 4.13) < 0.05, "base length stays 4.13 m, saw %.3f" % length)
			check(absf(box.size.y - 1.78) < 0.05, "base height stays 1.78 m, saw %.3f" % box.size.y)
			check(absf(center_z) < 0.05, "body Z is centered on the origin, saw %.3f" % center_z)
			check(box.position.y >= -0.02 and box.position.y < 0.05, "feet stay on the origin")
			var texture := (mesh[0] as MeshInstance3D).get_active_material(0)
			if texture is StandardMaterial3D and (texture as StandardMaterial3D).albedo_texture != null:
				var image_size := (texture as StandardMaterial3D).albedo_texture.get_size()
				check(image_size.x <= 1024 and image_size.y <= 1024, "textures are at most 1024, saw %s" % image_size)
			else:
				check(false, "albedo texture is readable")
		probe.queue_free()
	var fallback := ActorVisual.new()
	fallback.set_meta("skip_meshy", true)
	add_child(fallback)
	fallback.configure("field_carnotaurus")
	check(not bool(fallback.get_meta("meshy_carnotaurus", false)) and fallback.meshes.size() > 0, "procedural field_carnotaurus remains when the Meshy install is skipped")
	check(not MeshyScript.try_install(fallback, "res://assets/creatures/meshy_carnotaurus/missing.glb"), "a missing GLB does not replace the procedural model")
	var wild := WorldSpeciesEnemy.new()
	wild.species_id = "carnotaurus"
	wild.boss = false
	add_child(wild)
	await frames(2)
	var wild_shape := _capsule(wild)
	check(bool(wild.visual.get_meta("meshy_carnotaurus", false)), "wild Carnotaurus uses the Meshy mesh")
	check(is_equal_approx(wild.visual.scale.x, 0.65), "wild Carnotaurus is 0.65x")
	check(wild_shape != null and is_equal_approx(wild_shape.radius, 0.42) and is_equal_approx(wild_shape.height, 1.40), "wild capsule is 0.42 x 1.40")
	var alpha := load("res://scripts/named_guardian_enemy.gd").new() as FrontierEnemy
	alpha.set("species_id", "carnotaurus")
	alpha.boss = true
	alpha.configured_hp = 93.0
	alpha.hit_damage = 7.0
	add_child(alpha)
	await frames(2)
	var alpha_shape := _capsule(alpha)
	check(bool(alpha.visual.get_meta("meshy_carnotaurus", false)), "Alpha Carnotaurus uses the Meshy mesh")
	check(is_equal_approx(alpha.visual.scale.x, 1.0), "Alpha keeps the unscaled base mesh")
	check(alpha_shape != null and is_equal_approx(alpha_shape.radius, 0.75) and is_equal_approx(alpha_shape.height, 2.4), "Alpha keeps the boss capsule 0.75 x 2.40")
	check(is_equal_approx(alpha.max_health, 93.0) and is_equal_approx(alpha.hit_damage, 7.0), "installing the mesh does not change Alpha combat stats")
	if DisplayServer.get_name() != "headless":
		await _capture(fallback, wild, alpha)
	fallback.queue_free()
	wild.queue_free()
	alpha.queue_free()
	await frames(2)
	print("[Primalbound World] CARNOTAURUS MESHY %s: %d checks" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(0 if failures.is_empty() else 1)

func _capsule(body: Node) -> CapsuleShape3D:
	for child in body.get_children():
		if child is CollisionShape3D:
			return (child as CollisionShape3D).shape as CapsuleShape3D
	return null

func _capture(procedural: ActorVisual, wild: WorldSpeciesEnemy, alpha: FrontierEnemy) -> void:
	var world := Node3D.new()
	add_child(world)
	var env := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color("6d8f62")
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("d7e2c8")
	environment.ambient_light_energy = 0.9
	env.environment = environment
	world.add_child(env)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, -30, 0)
	world.add_child(sun)
	var ground := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(30, 30)
	ground.mesh = plane
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("4f6a45")
	ground.material_override = mat
	world.add_child(ground)
	var camera := Camera3D.new()
	camera.current = true
	world.add_child(camera)
	procedural.reparent(world)
	procedural.position = Vector3(-3.2, 0, 0)
	wild.reparent(world)
	wild.position = Vector3(0, 0, 0)
	alpha.reparent(world)
	alpha.position = Vector3(3.4, 0, 0)
	# Head is toward -Z, so the camera sits on that side.
	camera.global_position = Vector3(0.2, 2.1, -7.4)
	camera.look_at(Vector3(0.2, 0.85, 0))
	await frames(4)
	await RenderingServer.frame_post_draw
	var image := get_viewport().get_texture().get_image()
	var folder := "user://carnotaurus_meshy"
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(folder))
	var path := folder.path_join("wild-and-alpha.png")
	print("CARNO CAPTURE %s %s" % [image.save_png(path), ProjectSettings.globalize_path(path)])
