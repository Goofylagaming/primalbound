extends Node
var checks := 0
var failures: Array[String] = []
var world: Node
var clicks := 0
var root: Window
func _ready() -> void:
	root = get_tree().root
	call_deferred("run")
func check(ok: bool, description: String) -> void:
	checks += 1
	if ok:
		print("  PASS: " + description)
	else:
		failures.append(description)
		push_error("FAIL: " + description)
func frames(count: int) -> void:
	for _i in range(count):
		await get_tree().physics_frame
func horizontal(a: Vector3, b: Vector3) -> float:
	return Vector2(a.x-b.x,a.z-b.z).length()
func click_at(point: Vector3) -> void:
	var camera: Camera3D = world.camera_controller.get_camera()
	var screen := camera.unproject_position(point)
	print("  INFO click ",point," => ",screen)
	check(root.get_visible_rect().has_point(screen),"mouse target inside viewport")
	for pressed in [true,false]:
		var event := InputEventMouseButton.new()
		event.button_index = MOUSE_BUTTON_LEFT
		event.button_mask = MOUSE_BUTTON_MASK_LEFT if pressed else 0
		event.position = screen
		event.global_position = screen
		event.pressed = pressed
		root.push_input(event,true)
func place_player(pos: Vector3) -> void:
	world.player.cancel_action()
	world.player.global_position = pos + Vector3(0,0.1,0)
	world.player.velocity = Vector3.ZERO
	world.companion.global_position = pos + Vector3(-1.5,0.2,1.5)
	world.companion.velocity = Vector3.ZERO
	world.camera_controller.setup(world.player)
	world.hud.modal.hide()
	await frames(8)
func gather(node: ResourceNode) -> void:
	await place_player(node.get_interaction_position())
	while node.cooldown > 0:
		await frames(1)
	var before: int = world.state.count(node.resource_name)
	world.player.request_interaction(node)
	await frames(100)
	check(world.state.count(node.resource_name) == before+1,"gather one " + node.resource_name)
func fight(enemy: WildEnemy) -> void:
	await place_player(enemy.home + Vector3(-3,0,1))
	world.player.attack(enemy)
	for _i in range(1000):
		await frames(1)
		if enemy.dead:
			break
	check(enemy.dead,"combat defeats " + enemy.enemy_id)
	check(enemy.damage_from_companion > 0,"Ember damages " + enemy.enemy_id)
func run() -> void:
	print("[Primalbound World] M3 full adventure regression")
	root.size = Vector2i(1280,720)
	for suffix in ["",".bak",".tmp"]:
		var old_path: String = "user://m3_roundtrip_test.json"+suffix
		if FileAccess.file_exists(old_path):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(old_path))
	var unit := AdventureState.new()
	check(not unit.add("invalid",1),"unknown inventory item rejected")
	check(not unit.add("Flint",-1),"negative inventory amount rejected")
	check(unit.add("Flint",40),"inventory accepts exact capacity")
	check(not unit.add("Flint",1),"inventory capacity enforced")
	check(not unit.consume("Flint",41),"insufficient inventory cannot underflow")
	check(unit.count("Flint") == 40,"failed consume changes nothing")
	unit = AdventureState.new()
	unit.add("Mosswood Fibre",3)
	var before := unit.snapshot()
	unit.craft("spear")
	check(unit.snapshot() == before,"failed recipe is atomic")
	unit.add("Mosswood",2)
	unit.add("Flint",2)
	unit.craft("spear")
	check(unit.spear and unit.used() == 0,"recipe spends seven ingredients and equips spear")
	before = unit.snapshot()
	unit.craft("spear")
	check(unit.snapshot() == before,"duplicate spear craft gives no free XP or item")
	unit.record_defeat("stalker_a",false)
	before = unit.snapshot()
	unit.record_defeat("stalker_a",false)
	check(unit.snapshot() == before,"duplicate enemy reward is idempotent")
	world = load("res://scenes/main.tscn").instantiate()
	add_child(world)
	await frames(30)
	check(world.testing,"test mode isolates the real prototype save")
	check(world.resources.size() == 6,"six gathering locations exist")
	check(world.enemies.size() == 3,"two enemies and one boss exist")
	check(world.player != null and world.companion != null,"human and raptor instantiated")
	check(world.hud != null and world.bench != null,"journal and workbench instantiated")
	world.camera_controller.set_zoom(999)
	check(world.camera_controller.get_zoom() == 18,"camera max zoom clamp")
	world.camera_controller.set_zoom(-999)
	check(world.camera_controller.get_zoom() == 7,"camera min zoom clamp")
	world.camera_controller.set_zoom(18)
	await frames(3)
	world.player.destination_changed.connect(func(_p: Vector3): clicks += 1)
	var start: Vector3 = world.player.global_position
	var target := Vector3(-8,0,6)
	click_at(target)
	check(clicks == 1,"one mouse press-release sets exactly one destination")
	await frames(30)
	check(horizontal(start,world.player.global_position) > 0.5,"movement continues after button release")
	await frames(170)
	check(horizontal(target,world.player.global_position) < 0.4,"single click reaches target from actual spawn")
	check(not world.player.is_moving(),"character stops at destination")
	world.player.set_destination(Vector3(-12,0,7.6))
	await frames(150)
	check(horizontal(Vector3(-12,0,7.6),world.player.global_position) < 0.4,"outpost is re-enterable without platform lip")
	var platform: StaticBody3D = world.get_node("MosswatchOutpost/Platform")
	platform.position.y = 0.02
	await place_player(Vector3(-12,0.4,7.6))
	world.player.set_destination(Vector3(-10,0.245,6))
	await frames(180)
	check(horizontal(Vector3(-10,0,6),world.player.global_position) < 0.4,"M1.1 raised-floor movement regression remains fixed")
	platform.position.y = -0.225
	world.companion.global_position = world.player.global_position + Vector3(-10,0.2,0)
	await frames(180)
	check(world.companion.global_position.distance_to(world.player.global_position) < 6.0,"raptor catches up without repeated input")
	var alpha: WildEnemy = world.enemies[2]
	alpha.take_damage(999,false)
	check(alpha.health == alpha.max_health,"boss cannot be damaged before quest unlock")
	await place_player(world.keeper.get_interaction_position())
	world.keeper.interact(world.player)
	check(world.state.quest == 1,"keeper starts original quest")
	world.hud.modal.hide()
	var fern: ResourceNode = world.resources[0]
	await place_player(fern.get_interaction_position())
	world.player.request_interaction(fern)
	await frames(12)
	world.player.set_destination(world.player.global_position + Vector3(4,0,0))
	await frames(110)
	check(world.state.count("Mosswood Fibre") == 0,"moving cancels gathering before rewards")
	check(fern.actor == null,"cancelled node releases its gather lock")
	fern.interact(world.player)
	await frames(90)
	check(world.state.count("Mosswood Fibre") == 0,"out-of-range gathering is rejected")
	await place_player(fern.get_interaction_position())
	fern.interact(world.player)
	fern.interact(world.player)
	fern.interact(world.player)
	await frames(95)
	check(world.state.count("Mosswood Fibre") == 1,"repeated interact cannot duplicate harvest reward")
	check(fern.cooldown > 0,"harvest starts regrowth cooldown")
	await frames(185)
	check(fern.cooldown == 0,"resource regrows")
	await gather(fern)
	await gather(world.resources[1])
	await gather(world.resources[2])
	await gather(world.resources[3])
	await gather(world.resources[4])
	await gather(world.resources[5])
	check(int(world.state.xp.get("Foraging",0)) == 30,"gathering awards correct skill XP")
	world.craft_at_bench("spear")
	check(not world.state.spear,"crafting from remote wilderness is rejected")
	await place_player(world.bench.get_interaction_position())
	world.bench.interact(world.player)
	check(world.hud.modal.visible,"physical workbench opens crafting interface")
	world.craft_at_bench("spear")
	check(world.state.spear and world.state.quest == 2,"gathered ingredients craft spear and advance quest")
	check(world.state.used() == 0,"craft removes gathered materials exactly once")
	world.hud.modal.hide()
	world.state.add("Mosswood Fibre",2)
	world.state.add("Mosswood",1)
	world.craft_at_bench("dressing")
	check(world.state.count("Field Dressing") == 1,"dressing recipe produces usable healing item")
	world.use_dressing()
	check(world.state.count("Field Dressing") == 1,"full-health healing does not waste item")
	world.player.health = 45
	world.use_dressing()
	check(world.player.health == 85 and world.state.count("Field Dressing") == 0,"dressing restores 40 HP and consumes once")
	world.player.health = 100
	await fight(world.enemies[0])
	await fight(world.enemies[1])
	check(world.state.stalkers_defeated() == 2,"quest tracks two distinct enemies")
	await place_player(world.keeper.get_interaction_position())
	world.keeper.interact(world.player)
	check(world.state.quest == 3,"return to keeper unlocks boss")
	world.hud.modal.hide()
	world.player.health = 100
	await fight(alpha)
	check(world.state.quest == 4,"boss victory advances return objective")
	await place_player(world.keeper.get_interaction_position())
	world.keeper.interact(world.player)
	check(world.state.quest == 5,"complete quest chain returns to keeper")
	check(world.state.count("Amber Seal") == 1,"final reward grants one Amber Seal")
	var reward_xp: int = world.state.bond_xp
	world.keeper.interact(world.player)
	check(world.state.count("Amber Seal") == 1 and world.state.bond_xp == reward_xp,"repeated quest turn-in cannot duplicate rewards")
	check(world.state.bond_level() > 1,"companion bond level develops through adventure")
	world.player.take_damage(999)
	check(world.player.health == 100 and horizontal(world.player.global_position,Vector3(-12,0,7.6)) < 0.1,"defeat returns player safely to outpost")
	check(world.state.count("Amber Seal") == 1,"rescue preserves earned inventory")
	world.hud.modal.hide()
	await place_player(world.resources[0].global_position + Vector3(-1,0,3.8))
	var click_before: int = world.state.count("Mosswood Fibre")
	click_at(world.resources[0].global_position + Vector3(0,0.9,0))
	await frames(180)
	check(world.state.count("Mosswood Fibre") == click_before+1,"one world click approaches and gathers through input picking")
	check(int(world.state.xp.get("Foraging",0)) == 40,"mouse-driven harvest grants exactly one XP award")
	var store := SaveStore.new()
	var test_path := "user://m3_selftest_%d.json" % Time.get_ticks_usec()
	var saved: Dictionary = world.snapshot()
	check(SaveStore.valid(saved),"world snapshot passes strict validation")
	check(store.write_save(saved,test_path),"local save writes to isolated test file")
	check(same_snapshot(store.load_save(test_path), saved),"local save round-trips all progress")
	check(store.write_save(saved,test_path),"second atomic save succeeds")
	check(FileAccess.file_exists(test_path+".bak"),"known-good backup retained")
	var corrupt := FileAccess.open(test_path,FileAccess.WRITE)
	corrupt.store_string("{broken")
	corrupt.close()
	check(same_snapshot(store.load_save(test_path), saved) and store.recovered_backup,"corrupt primary recovers valid backup")
	var invalid := saved.duplicate(true)
	invalid["version"] = 900
	check(not SaveStore.valid(invalid),"unsupported save version rejected")
	invalid = saved.duplicate(true)
	invalid["state"]["inventory"]["Flint"] = -5
	check(not SaveStore.valid(invalid),"negative saved item count rejected")
	invalid = saved.duplicate(true)
	invalid["position"] = [9999,0,0]
	check(not SaveStore.valid(invalid),"out-of-world saved position rejected")
	check(not store.write_save(invalid,test_path),"invalid write cannot replace recoverable save")
	check(same_snapshot(store.load_save(test_path), saved),"invalid write leaves backup intact")
	world.queue_free()
	await frames(2)
	world = load("res://scenes/main.tscn").instantiate()
	add_child(world)
	await frames(10)
	check(world.apply_snapshot(store.load_save(test_path)),"fresh world loads saved adventure")
	check(world.state.quest == 5 and world.state.spear,"quest and equipped weapon survive fresh scene load")
	check(world.enemies[0].dead and world.enemies[1].dead and world.enemies[2].dead,"defeated enemies stay defeated after load")
	check(world.state.bond_xp == reward_xp and world.state.count("Amber Seal") == 1,"companion progression and reward survive load")
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(test_path+suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(test_path+suffix))
	check(store.write_save(world.snapshot(),"user://m3_roundtrip_test.json"),"write checkpoint for separate-process persistence test")
	world.queue_free()
	await frames(2)
	if failures.is_empty():
		print("[Primalbound World] PASS: %d checks completed" % checks)
		get_tree().quit(0)
	else:
		printerr("[Primalbound World] FAIL: %d / %d checks" % [failures.size(),checks])
		get_tree().quit(1)

# JSON numbers reload as floats. Discrete fields are normalized by SaveStore;
# position/timer values are compared with a small numerical tolerance.
func same_snapshot(a: Variant, b: Variant) -> bool:
	if a is Dictionary and b is Dictionary:
		if a.size() != b.size(): return false
		for key in a:
			if not b.has(key) or not same_snapshot(a[key], b[key]): return false
		return true
	if a is Array and b is Array:
		if a.size() != b.size(): return false
		for i in range(a.size()):
			if not same_snapshot(a[i], b[i]): return false
		return true
	if a is float and b is float:
		return absf(a-b) < 0.000001
	return a == b
