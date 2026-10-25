extends Node3D

const WORLD_LAYER := 1
const INTERACTABLE_LAYER := 2

var player: PlayerController
var companion: CompanionController
var gathering_node: ResourceNode
var camera_controller: CameraController
var hud: AdventureHUD
var state := AdventureState.new()
var store := SaveStore.new()
var resources: Array[ResourceNode] = []
var enemies: Array[WildEnemy] = []
var keeper: OutpostInteractable
var bench: OutpostInteractable
var marker: MeshInstance3D
var autosave_clock := 15.0
var testing := false
var dirty := false
var save_blocked := false
var scenery: WorldArt
var audio: FeedbackAudio
var feedback: InteractionFeedback

func _ready() -> void:
	name = "PrimalboundWorld"
	_create_environment()
	_create_ground()
	scenery = WorldArt.new()
	add_child(scenery)
	scenery.build()
	_create_outpost()
	_create_wilderness()
	_terrain_details()
	_create_navigation_region()
	_create_actors()
	_create_camera()
	_create_adventure()
	_create_hud()
	audio = FeedbackAudio.new()
	audio.world = self
	add_child(audio)
	feedback = InteractionFeedback.new()
	feedback.world = self
	add_child(feedback)
	player.status_changed.connect(_on_status_audio)
	state.changed.connect(func(): dirty = true)
	testing = OS.get_cmdline_user_args().has("--self-test") or OS.get_cmdline_user_args().has("--capture") or OS.get_cmdline_user_args().has("--verify-persistence") or OS.get_cmdline_user_args().has("--presentation-test")
	get_tree().auto_accept_quit = false
	if not testing:
		load_progress(false)

func _create_environment() -> void:
	var world_environment := WorldEnvironment.new()
	world_environment.name = "WorldEnvironment"
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = PrimalPalette.SKY
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("#c1d0c4")
	environment.ambient_light_energy = 0.8
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.fog_enabled = true
	environment.fog_light_color = Color("90a99a")
	environment.fog_density = 0.003
	world_environment.environment = environment
	add_child(world_environment)

	var sunlight := DirectionalLight3D.new()
	sunlight.name = "Sunlight"
	sunlight.light_color = Color("#fff3e0")
	sunlight.light_energy = 0.85
	sunlight.rotation_degrees = Vector3(-56, -34, 0)
	sunlight.shadow_enabled = true
	add_child(sunlight)

func _create_navigation_region() -> void:
	var region := NavigationRegion3D.new()
	region.name = "NavigationRegion"
	add_child(region)
	WorldNavigation.bake(region,scenery.obstacles)

func _create_ground() -> void:
	VisualFactory.add_static_box(self, "Ground", Vector3(60, 0.4, 60), Vector3(0, -0.2, 0), Color("445b37"), WORLD_LAYER)
	var ground_material := ShaderMaterial.new()
	ground_material.shader = load("res://assets/terrain.gdshader")
	for child in get_node("Ground").get_children():
		if child is MeshInstance3D: child.material_override = ground_material

func _create_outpost() -> void:
	var outpost := Node3D.new()
	outpost.name = "MosswatchOutpost"
	add_child(outpost)
	var platform := VisualFactory.add_static_box(outpost, "Platform", Vector3(11, 0.45, 9), Vector3(-13, -0.225, 9), PrimalPalette.BARK, WORLD_LAYER)
	# Keep the flat collision floor and raised-floor regression fixture without
	# drawing a second coplanar ground surface.
	for child in platform.get_children():
		if child is MeshInstance3D: child.hide()
	for i in range(11):
		VisualFactory.add_box(outpost,"Decking",Vector3(0.91,0.008,8.8),Vector3(-18+i,0.005,9),Color("6a573c"))
	scenery.awning(Vector3(-15,0,10))
	for pole_position in [Vector3(-16.8, 1.8, 7.4), Vector3(-11.2, 1.8, 7.4), Vector3(-16.8, 1.8, 11.4), Vector3(-11.2, 1.8, 11.4)]:
		VisualFactory.add_cylinder(outpost, "CanopyPole", 0.12, 3.6, pole_position, PrimalPalette.BARK)
	VisualFactory.add_box(outpost, "SupplyCrateA", Vector3(1.4, 1.1, 1.2), Vector3(-16.2, 0.78, 10.7), PrimalPalette.CHARCOAL_LIGHT)
	VisualFactory.add_box(outpost, "SupplyCrateB", Vector3(1.1, 0.8, 1.0), Vector3(-14.8, 0.63, 11.2), PrimalPalette.MOSS_DARK)
	VisualFactory.add_cylinder(outpost, "CampfireRing", 0.75, 0.14, Vector3(-10.4, 0.18, 8.6), PrimalPalette.STONE)
	scenery.fire(Vector3(-10.4,0,8.6))
	var sign := Label3D.new()
	sign.name = "OutpostSign"
	sign.text = "MOSSWATCH OUTPOST"
	sign.position = Vector3(-14.5,3.2,-4.5)
	sign.pixel_size = 0.012
	sign.rotation_degrees = Vector3(0, 0, 0)
	sign.modulate = PrimalPalette.AMBER_PALE
	sign.outline_modulate = PrimalPalette.CHARCOAL
	sign.outline_size = 10
	sign.font_size = 32
	sign.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	outpost.add_child(sign)

func _create_wilderness() -> void:
	var wilderness := Node3D.new()
	wilderness.name = "MosswoodWilderness"
	add_child(wilderness)
	var tree_positions := [
		Vector3(14, 0, -7), Vector3(20, 0, -12), Vector3(22, 0, 7), Vector3(16, 0, 13),
		Vector3(4, 0, -16), Vector3(-4, 0, -20), Vector3(8, 0, 20), Vector3(-20, 0, -13),
		Vector3(25, 0, 18), Vector3(-23, 0, 20), Vector3(26, 0, -22)
	]
	for index in range(tree_positions.size()):
		_create_tree(wilderness, tree_positions[index], index)
	for index in range(18):
		var angle := TAU * float(index) / 18.0
		var radius := 19.0 + float(index % 3) * 2.7
		var position := Vector3(cos(angle) * radius, 0, sin(angle) * radius)
		_create_fern_cluster(wilderness, position, index)

	gathering_node = _resource("fern_a", "Mosswood Fibre", "Foraging", "Mosswood Fern", Vector3(-4,0,4))
	_resource("fern_b", "Mosswood Fibre", "Foraging", "Mosswood Fern", Vector3(7.5,0,-1))
	_resource("log_a", "Mosswood", "Woodcraft", "Fallen Mosswood", Vector3(-2,0,-3))
	_resource("log_b", "Mosswood", "Woodcraft", "Fallen Mosswood", Vector3(4,0,8))
	_resource("flint_a", "Flint", "Quarrying", "Flint Deposit", Vector3(5,0,3))
	_resource("flint_b", "Flint", "Quarrying", "Flint Deposit", Vector3(11,0,-5))

func _create_tree(_parent: Node3D, position: Vector3, index: int) -> void:
	scenery.tree(position,index,1.0 + float(index % 3)*0.12)

func _create_fern_cluster(parent: Node3D, position: Vector3, index: int) -> void:
	var cluster := Node3D.new()
	cluster.name = "FernCluster%d" % index
	cluster.position = position
	cluster.rotation.y = float(index) * 0.73
	parent.add_child(cluster)
	for leaf_index in range(4):
		var angle := TAU * float(leaf_index) / 4.0
		var leaf := VisualFactory.add_capsule(cluster, "Leaf%d" % leaf_index, 0.14, 0.95, Vector3(cos(angle) * 0.25, 0.45, sin(angle) * 0.25), PrimalPalette.MOSS_DARK, Vector3(65, rad_to_deg(angle), 0))
		leaf.scale = Vector3(0.55, 1.0, 0.25)

func _create_actors() -> void:
	player = PlayerController.new()
	player.state = state
	player.adventure = self
	player.position = Vector3(-12.0, 0.40, 7.6)
	add_child(player)
	companion = CompanionController.new()
	companion.position = Vector3(-9.0, 0.40, 10.2)
	add_child(companion)
	companion.setup(player)

func _create_camera() -> void:
	camera_controller = CameraController.new()
	add_child(camera_controller)
	camera_controller.setup(player)

func _create_hud() -> void:
	hud = AdventureHUD.new()
	add_child(hud)
	hud.setup(self)

func _unhandled_input(event: InputEvent) -> void:
	if not event is InputEventMouseButton:
		return
	if event.button_index != MOUSE_BUTTON_LEFT or not event.pressed:
		return
	var camera := get_viewport().get_camera_3d()
	if not is_instance_valid(camera):
		return
	var ray_origin := camera.project_ray_origin(event.position)
	var ray_end := ray_origin + camera.project_ray_normal(event.position) * 500.0
	var query := PhysicsRayQueryParameters3D.create(ray_origin, ray_end)
	query.collision_mask = WORLD_LAYER | INTERACTABLE_LAYER
	query.collide_with_areas = true
	query.collide_with_bodies = true
	var hit := get_world_3d().direct_space_state.intersect_ray(query)
	if hit.is_empty():
		return
	var collider := hit.get("collider") as Node
	var interactable := _find_interactable(collider)
	if is_instance_valid(interactable):
		if interactable is WildEnemy:
			player.attack(interactable)
		else:
			player.request_interaction(interactable)
	else:
		var point: Vector3 = hit.get("position", player.global_position)
		point.x = clampf(point.x, -27, 27)
		point.z = clampf(point.z, -27, 27)
		player.set_destination(point)
		marker.position = Vector3(point.x,0.04,point.z)
		marker.visible = true
	get_viewport().set_input_as_handled()

func _find_interactable(start: Node) -> Node:
	var current := start
	while is_instance_valid(current):
		if current.is_in_group("interactable"):
			return current
		current = current.get_parent()
	return null

func _resource(id: String, item: String, skill: String, title: String, pos: Vector3) -> ResourceNode:
	var node := ResourceNode.new()
	node.node_id = id
	node.resource_name = item
	node.skill = skill
	node.display_name = title
	node.position = pos
	add_child(node)
	resources.append(node)
	return node

func _station(kind: String, title: String, pos: Vector3) -> OutpostInteractable:
	var node := OutpostInteractable.new()
	node.kind = kind
	node.display_name = title
	node.adventure = self
	node.position = pos
	add_child(node)
	return node

func _create_adventure() -> void:
	keeper = _station("keeper","Keeper Mara / Quest",Vector3(-10,0,4))
	bench = _station("bench","Workbench / Craft",Vector3(-16,0,4.5))
	_station("camp","Campfire / Rest",Vector3(-10.4,0,8.6))
	_station("sanctuary","Sanctuary / Ember",Vector3(-20,0,12))
	for i in range(3):
		var enemy := WildEnemy.new()
		enemy.adventure = self
		enemy.enemy_id = ["stalker_a","stalker_b","alpha"][i]
		enemy.display_name = "Ridgeback Alpha" if i == 2 else "Scrub Stalker"
		enemy.boss = i == 2
		enemy.position = [Vector3(14,0,-11),Vector3(21,0,-9),Vector3(20,0,-22)][i]
		add_child(enemy)
		enemies.append(enemy)
	for i in range(15):
		var t := float(i)/14
		VisualFactory.add_cylinder(self,"Trail",0.12,0.035,Vector3(lerpf(0,20,t),0.035,lerpf(2,-22,t)),PrimalPalette.AMBER)
	for z in [-29.5,29.5]:
		VisualFactory.add_static_box(self,"Boundary",Vector3(60,1.2,0.8),Vector3(0,0.4,z),PrimalPalette.MOSS_DARK)
	for x in [-29.5,29.5]:
		VisualFactory.add_static_box(self,"Boundary",Vector3(0.8,1.2,60),Vector3(x,0.4,0),PrimalPalette.MOSS_DARK)
	for i in range(8):
		var angle := TAU*float(i)/8
		VisualFactory.add_sphere(self,"AlphaStandingStone",0.55,Vector3(20+cos(angle)*4.5,0.75,-22+sin(angle)*4.5),PrimalPalette.STONE,Vector3(0.7,2,0.7))
	marker = MeshInstance3D.new()
	var ring := TorusMesh.new()
	ring.inner_radius = 0.35
	ring.outer_radius = 0.48
	marker.mesh = ring
	marker.material_override = PrimalPalette.material(PrimalPalette.AMBER)
	marker.scale.y = 0.18
	marker.visible = false
	add_child(marker)

func _process(delta: float) -> void:
	if is_instance_valid(marker) and not player.is_moving():
		marker.visible = false
	if testing:
		return
	autosave_clock -= delta
	if autosave_clock <= 0:
		autosave_clock = 15.0
		save_progress(false)

func direction_hint() -> String:
	var target := keeper.global_position
	var title := "Keeper Mara"
	if state.quest == 1:
		if state.count("Mosswood Fibre") < 3:
			target = resources[0].global_position
			title = "Mosswood Fern"
		elif state.count("Mosswood") < 2:
			target = resources[2].global_position
			title = "Fallen Mosswood"
		elif state.count("Flint") < 2:
			target = resources[4].global_position
			title = "Flint Deposit"
		else:
			target = bench.global_position
			title = "Workbench"
	elif state.quest == 2 and state.stalkers_defeated() < 2:
		var enemy: WildEnemy = enemies[1] if enemies[0].dead else enemies[0]
		target = enemy.global_position
		title = "Scrub Stalker"
	elif state.quest == 3:
		target = enemies[2].global_position
		title = "Ridgeback Alpha"
	return "NEXT: %s / %dm\nFollow the amber trail into the wilds." % [title,roundi(player.global_position.distance_to(target))]

func craft_at_bench(recipe: String) -> void:
	if player.global_position.distance_to(bench.global_position) > 2.6:
		player.emit_status("Return to the workbench to craft.")
		return
	player.emit_status(state.craft(recipe))
	save_progress(false)

func use_dressing() -> void:
	if player.health >= 100:
		player.emit_status("Already at full health; no dressing used.")
		return
	if state.consume("Field Dressing",1):
		player.heal(40)
		player.emit_status("Field Dressing used. +40 HP.")
		save_progress(false)
	else:
		player.emit_status("No dressings. Craft one at the workbench, or rest at the campfire.")

func respawn_player() -> void:
	player.cancel_action()
	player.health = 100.0
	player.global_position = Vector3(-12,0.35,7.6)
	player.velocity = Vector3.ZERO
	companion.global_position = Vector3(-9,0.35,10.2)
	companion.velocity = Vector3.ZERO
	for enemy in enemies:
		if not enemy.dead:
			enemy.engaged = false
			enemy.health = enemy.max_health
			enemy.windup = 0
			enemy.warning_ring.visible = false
	player.emit_status("Rescued by Ember. Back at Mosswatch; inventory retained.")

func snapshot() -> Dictionary:
	var cooldowns := {}
	for node in resources:
		cooldowns[node.node_id] = node.cooldown
	var pos := player.global_position
	return {"version":SaveStore.VERSION,"state":state.snapshot(),"position":[pos.x,pos.y,pos.z],"health":player.health,"cooldowns":cooldowns}

func save_progress(manual: bool = true) -> bool:
	if testing:
		return true
	if save_blocked:
		if manual:
			player.emit_status("Existing save could not be read. New expedition must be confirmed before overwriting.")
		return false
	var ok := store.write_save(snapshot())
	if ok:
		dirty = false
		hud.save_status = "Saved locally / " + Time.get_time_string_from_system()
		if manual:
			player.emit_status("Progress saved locally. No online account connected.")
	else:
		hud.save_status = "SAVE FAILED / Previous save retained"
		player.emit_status(store.last_error)
	return ok

func load_progress(manual: bool = true) -> bool:
	var data := store.load_save()
	if data.is_empty():
		if FileAccess.file_exists(SaveStore.DEFAULT_PATH) or FileAccess.file_exists(SaveStore.DEFAULT_PATH+".bak"):
			save_blocked = true
			hud.save_status = "Save unreadable / autosave blocked"
		if manual:
			player.emit_status(store.last_error)
		return false
	apply_snapshot(data)
	save_blocked = false
	hud.save_status = "Recovered local backup" if store.recovered_backup else "Local save loaded"
	if manual or store.recovered_backup:
		player.emit_status(hud.save_status)
	return true

func apply_snapshot(data: Dictionary) -> bool:
	if not SaveStore.valid(data):
		return false
	player.cancel_action()
	state.restore(data["state"])
	var pos: Array = data["position"]
	player.global_position = Vector3(float(pos[0]),maxf(0.05,float(pos[1])),float(pos[2]))
	player.velocity = Vector3.ZERO
	player.health = float(data["health"])
	companion.global_position = player.global_position + Vector3(1.5,0.3,1.5)
	companion.velocity = Vector3.ZERO
	for node in resources:
		node.actor = null
		node.remaining = 0
		node.cooldown = float(data["cooldowns"].get(node.node_id,0))
	for enemy in enemies:
		enemy.apply_saved_defeat()
	if is_instance_valid(hud):
		hud.modal.hide()
		hud.refresh()
	camera_controller.setup(player)
	return true

func new_expedition() -> void:
	save_blocked = false
	var fresh := AdventureState.new()
	apply_snapshot({"version":2,"state":fresh.snapshot(),"position":[-12,0.35,7.6],"health":100,"cooldowns":{}})
	hud.pause_panel.hide()
	save_progress(true)
	player.emit_status("New expedition. Speak to Keeper Mara to begin.")

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST:
		if save_progress(true) or testing:
			get_tree().quit()
		else:
			hud.show_dialogue("Save failed. Close was cancelled to protect your progress. " + store.last_error)

func _terrain_details() -> void:
	# The M3 ground shader replaces the old flat polygon patches.
	pass

func _on_status_audio(message: String) -> void:
	if not is_instance_valid(audio): return
	if message.begins_with("+1 "): audio.play("gather")
	elif "Crafted" in message or "crafted" in message: audio.play("craft")
	elif "restored" in message or "Rested" in message: audio.play("heal")
	elif "defeated" in message: audio.play("victory")

func show_damage(pos: Vector3, amount: float, ember: bool = false, hurt: bool = false) -> void:
	var pooled := has_method("_acquire_damage_label")
	var text := call("_acquire_damage_label") as Label3D if pooled else Label3D.new()
	text.text = "%d" % ceili(amount)
	text.font_size = 42
	text.pixel_size = 0.012
	text.outline_size = 7
	text.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	text.modulate = Color("f59a7c") if hurt else (Color("a9ddb0") if ember else Color("ffdda1"))
	add_child(text)
	text.global_position = pos
	var tween := create_tween().set_parallel()
	tween.tween_property(text,"position:y",pos.y+0.9,0.8)
	tween.tween_property(text,"modulate:a",0.0,0.8)
	if pooled:
		tween.chain().tween_callback(Callable(self,"_release_damage_label").bind(text))
	else:
		tween.chain().tween_callback(text.queue_free)
