extends Node

var checks := 0
var failures: Array[String] = []
var world: Node
const TEST_PATH := "user://m5_roundtrip_test.json"

func _ready() -> void:
	call_deferred("run")

func check(ok: bool, message: String) -> void:
	checks += 1
	if ok:
		print("  PASS: " + message)
	else:
		failures.append(message)
		push_error("FAIL: " + message)

func frames(count: int) -> void:
	for _i in range(count):
		await get_tree().physics_frame

func place(position: Vector3) -> void:
	world.player.cancel_action()
	world.player.global_position = WorldNavigation.nearest(world.player, position) + Vector3(0, 0.1, 0)
	world.player.velocity = Vector3.ZERO
	world.companion.global_position = WorldNavigation.nearest(
		world.player,
		position + Vector3(2, 0, 1)
	) + Vector3(0, 0.1, 0)
	world.companion.velocity = Vector3.ZERO
	world.camera_controller.setup(world.player)
	world.hud.modal.hide()
	world.hud.atlas_panel.hide()
	await frames(8)

func point(kind: String) -> FrontierPoint:
	for candidate in world.points:
		if candidate.kind == kind:
			return candidate
	return null

func unit_tests() -> void:
	check(CompanionCatalog.ORDER == ["ember", "cinder", "tide"], "three authored Sanctuary companions are catalogued")
	var roles: Array[String] = []
	for id in CompanionCatalog.ORDER:
		var profile := CompanionCatalog.profile(id)
		check(not profile.is_empty() and float(profile.base_damage) > 0, "companion profile has combat data: " + id)
		check(str(profile.visual_role) in ["raptor", "stalker", "alpha"], "companion uses a licensed placeholder archetype: " + id)
		roles.append(str(profile.role))
	check(roles == ["Vanguard", "Breaker", "Skirmisher"], "companions provide distinct combat roles")
	check(CompanionCatalog.level_from_xp(0) == 1 and CompanionCatalog.level_from_xp(80) == 2, "companion XP produces bounded levels")
	check(CompanionCatalog.level_from_xp(999999) == CompanionCatalog.MAX_LEVEL, "companion level is capped")
	check(CompanionCatalog.attack_damage("cinder", 0) > CompanionCatalog.attack_damage("ember", 0), "breaker starts with heavier attacks")
	check(float(CompanionCatalog.profile("tide").attack_interval) < float(CompanionCatalog.profile("ember").attack_interval), "skirmisher attacks faster")

	var state := SanctuaryState.new()
	check(state.unlocked_companions == ["ember"] and state.active_companion == "ember", "new expedition starts with Ember only")
	var original := state.snapshot()
	state.claim_companion("cinder")
	check(state.snapshot() == original, "Cinder cannot be recruited before stage ten")
	for _i in range(10):
		check(state.complete_stage(state.frontier), "sequential first clear accepted")
	check(state.frontier == 11 and state.unlock_ready("cinder"), "first guardian makes Cinder recruitable")
	check(int(state.companion_xp.ember) == 92 and state.companion_level("ember") == 2, "Ember gains first-clear XP and levels")
	state.claim_companion("cinder")
	check(state.active_companion == "cinder" and state.unlocked_companions.has("cinder"), "Cinder joins and becomes active")
	var cinder_before := int(state.companion_xp.cinder)
	var ember_before := int(state.companion_xp.ember)
	state.complete_stage(11)
	check(
		int(state.companion_xp.cinder) > cinder_before and int(state.companion_xp.ember) == ember_before,
		"only the active companion gains stage XP"
	)
	state.select_companion("ember")
	for index in range(3):
		state.discover(index)
	state.clear_dungeon(0)
	check(state.unlock_ready("tide"), "landmarks plus a dungeon seal make Tide recruitable")
	state.claim_companion("tide")
	check(state.active_companion == "tide" and state.unlocked_companions.size() == 3, "Tide joins the persistent roster")
	var tide_xp := int(state.companion_xp.tide)
	state.clear_dungeon(0)
	check(int(state.companion_xp.tide) == tide_xp, "dungeon replay does not duplicate companion first-clear XP")
	original = state.snapshot()
	state.select_companion("unknown")
	check(state.snapshot() == original, "unknown companion selection is atomic")
	check(SanctuarySave.SAVE_PATH != FrontierSave.PATH, "M5 save path is isolated from M4")

func run() -> void:
	print("[Primalbound World] M5 Sanctuary regression")
	unit_tests()
	world = load("res://scenes/frontier.tscn").instantiate()
	add_child(world)
	while not world.ready_for_play:
		await frames(1)
	check(world.fstate is SanctuaryState, "M5 scene boots with Sanctuary state")
	check(world.hud is SanctuaryHUD and world.hud.tabs.get_tab_count() == 4, "HUD includes companion journal")
	check(world.companion is RosterCompanionController, "runtime companion supports roster profiles")
	check(world.companion.companion_id == "ember" and world.companion._visual_root.kind == "raptor", "Ember is rendered at expedition start")
	var sanctuary := point("sanctuary")
	check(sanctuary != null and sanctuary is SanctuaryPoint, "physical Mosswatch Sanctuary exists")
	check(SanctuarySave.SAVE_PATH == "user://m5_progress.json", "runtime writes the M5 checkpoint only")

	var active_before: String = world.fstate.active_companion
	world.select_companion("cinder")
	check(world.fstate.active_companion == active_before, "remote companion swap is rejected")
	await place(sanctuary.global_position + Vector3(0, 0, 1.7))
	sanctuary.interact(world.player)
	check(world.hud.modal.visible and world.service_point == sanctuary, "approaching Sanctuary opens roster service")
	check(world.hud.modal_content.find_children("*", "Button", true, false).size() >= 4, "Sanctuary presents recruit and travel controls")

	for _i in range(10):
		world.fstate.complete_stage(world.fstate.frontier)
	var result: String = world.claim_companion("cinder")
	await frames(2)
	check(result.contains("joined") and world.fstate.active_companion == "cinder", "eligible Cinder recruitment succeeds at Sanctuary")
	check(world.companion.companion_id == "cinder" and world.companion._visual_root.kind == "alpha", "active roster choice rebuilds the companion model")
	check(world.companion.attack_power >= 12 and world.companion.attack_interval > 1.0, "Cinder applies breaker combat stats")

	for index in range(3):
		world.fstate.discover(index)
	world.fstate.clear_dungeon(0)
	result = world.claim_companion("tide")
	await frames(2)
	check(result.contains("joined") and world.fstate.active_companion == "tide", "eligible Tide recruitment succeeds at Sanctuary")
	check(world.companion._visual_root.kind == "stalker" and world.companion.attack_interval < 0.7, "Tide applies fast skirmisher presentation and timing")
	world.select_companion("ember")
	await frames(2)
	check(world.companion.companion_id == "ember", "recruited companion can be swapped back without losing roster progress")

	world.select_companion("cinder")
	await place(CampaignCatalog.CAMP_POINTS[1])
	check(world.begin_stage(1), "stage eleven starts at its physical route")
	await frames(5)
	var enemy: FrontierEnemy = world.enemies[0]
	var live_cinder_before := int(world.fstate.companion_xp.cinder)
	var live_ember_before := int(world.fstate.companion_xp.ember)
	var live_tide_before := int(world.fstate.companion_xp.tide)
	world.player.attack(enemy)
	for _i in range(1100):
		await frames(1)
		if enemy.dead:
			break
	check(enemy.dead and enemy.damage_from_companion > 0, "selected companion assists live combat")
	check(
		int(world.fstate.companion_xp.cinder) > live_cinder_before
		and int(world.fstate.companion_xp.ember) == live_ember_before
		and int(world.fstate.companion_xp.tide) == live_tide_before,
		"active companion alone receives live first-clear XP"
	)

	await world._switch_zone(2, false)
	await frames(6)
	var data: Dictionary = world.snapshot()
	check(SanctuarySave.valid(data), "live M5 state passes strict save validation")
	check(data.version == SanctuarySave.SAVE_VERSION and data.state.active_companion == "cinder", "snapshot records M5 version and active companion")
	check(data.state.unlocked_companions.size() == 3, "snapshot records complete Sanctuary roster")

	var bad := data.duplicate(true)
	bad.state.active_companion = "unknown"
	check(not SanctuarySave.valid(bad), "unknown active companion save is rejected")
	bad = data.duplicate(true)
	bad.state.unlocked_companions = ["ember", "ember", "cinder"]
	check(not SanctuarySave.valid(bad), "duplicate roster entry is rejected")
	bad = data.duplicate(true)
	bad.state.frontier = 10
	check(not SanctuarySave.valid(bad), "impossible early Cinder unlock is rejected")
	bad = data.duplicate(true)
	bad.state.landmarks = []
	check(not SanctuarySave.valid(bad), "impossible Tide unlock is rejected")
	bad = data.duplicate(true)
	bad.state.companion_xp["ghost"] = 1
	check(not SanctuarySave.valid(bad), "orphan companion XP is rejected")

	var store := SanctuarySave.new()
	for suffix in ["", ".bak", ".tmp"]:
		if FileAccess.file_exists(TEST_PATH + suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(TEST_PATH + suffix))
	check(store.write_save(data, TEST_PATH), "atomic M5 checkpoint writes")
	var loaded := store.load_save(TEST_PATH)
	check(SanctuarySave.valid(loaded) and loaded.state.active_companion == "cinder", "M5 JSON roundtrip preserves active roster choice")
	check(store.write_save(data, TEST_PATH), "second M5 save preserves a valid backup")
	var corrupt := FileAccess.open(TEST_PATH, FileAccess.WRITE)
	corrupt.store_string("{broken")
	corrupt.close()
	loaded = store.load_save(TEST_PATH)
	check(store.recovered_backup and SanctuarySave.valid(loaded), "corrupt M5 primary recovers the previous valid backup")
	check(store.write_save(data, TEST_PATH), "valid checkpoint restored for second-process test")

	world.fstate.select_companion("ember")
	world.apply_active_companion()
	world.player.health = 25
	check(world.apply_snapshot(data), "validated M5 snapshot is accepted")
	while world.transitioning:
		await frames(1)
	await frames(5)
	check(world.region == 2 and world.player.health == float(data.health), "region and health restore after M5 scene transition")
	check(world.fstate.active_companion == "cinder" and world.companion.companion_id == "cinder", "active companion and model restore together")
	check(world.fstate.unlocked_companions.size() == 3 and int(world.fstate.companion_xp.cinder) > 0, "roster and personal XP survive restoration")

	print("[Primalbound World] SANCTUARY %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(0 if failures.is_empty() else 1)
