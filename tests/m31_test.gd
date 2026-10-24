extends Node

var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func clean(path: String) -> void:
	for suffix in ["", ".bak", ".tmp"]:
		if FileAccess.file_exists(path + suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(path + suffix))

func _ready() -> void:
	clean(M31Save.M31_PATH)
	clean(M301Save.M301_PATH)
	clean(M30Save.M30_PATH)
	M31Controls.reset_defaults()
	var source_state := M301State.new()
	source_state.coins = 1250
	source_state.frontier = 1000
	source_state.herbal_meta.plant_research = 2
	var source: Dictionary = {"version": M301Save.M301_VERSION, "tier": 1, "region": 0, "dungeon": false, "health": 100.0, "position": [-49, 0.2, 45], "state": source_state.snapshot()}
	var source_store := M301Save.new()
	check(M301Save.valid(source) and source_store.write_save(source, M301Save.M301_PATH), "valid M30.1 source save fixture is written")
	var source_bytes := FileAccess.get_file_as_bytes(M301Save.M301_PATH)
	var store := M31Save.new()
	var migrated := store.load_save()
	check(M31Save.valid(migrated) and store.migrated_legacy, "M31 migrates a valid M30.1 save into schema 310")
	check(FileAccess.get_file_as_bytes(M301Save.M301_PATH) == source_bytes, "M30.1 source bytes remain unchanged during migration")
	var state := M31State.new()
	state.restore(migrated.state)
	check(state.profile() == M31State.default_profile(), "M31 migration initializes the default explorer profile")
	check(state.actual_class() == "melee" and state.owned("scout_sword") > 0, "class follows the equipped owned main-hand item")
	var melee := state.class_loadout_quote("melee")
	check(bool(melee.get("ok", false)), "the owned melee equipment preset is available")
	var save_token := state.save_class_loadout_token("melee")
	state.gear.scout_sword = int(state.gear.get("scout_sword", 0)) + 1
	check(not bool(state.save_class_loadout("melee", save_token).get("ok", false)), "a stale class-preset review is rejected")
	state.gear.scout_sword = int(state.gear.scout_sword) - 1
	var ranged_count := int(state.gear.get("r01_reed", 0))
	state.gear.erase("r01_reed")
	var ranged := state.class_loadout_quote("ranged")
	check(not bool(ranged.get("ok", false)) and not state.loadout_issues(ranged.get("loadout", {}), "ranged").is_empty(), "a saved ranged preset cannot create an unowned weapon")
	state.gear["r01_reed"] = ranged_count
	var profile := state.profile()
	profile.name = "Field Tester"
	profile.body = "broad"
	profile.face = "angular"
	profile.hair = "tied"
	profile.skin = "tan"
	profile.hair_color = "silver"
	check(state.set_profile(profile) and state.profile() == profile, "valid explorer profile choices are accepted")
	var invalid_profile := profile.duplicate(true)
	invalid_profile.name = "   "
	check(not state.set_profile(invalid_profile), "blank explorer names are rejected")
	var now := 2000000000000.0
	check(state.effective_now(now) == now and state.effective_now(now - 86400000.0) == now, "M31 retains the Lodge's monotonic effective clock")
	var data: Dictionary = {"version": M31Save.M31_VERSION, "tier": 1, "region": 0, "dungeon": false, "health": 100.0, "position": [-49, 0.2, 45], "state": state.snapshot()}
	check(M31Save.valid(data) and store.write_save(data), "schema 310 validates and writes to its separate M31 save")
	check(FileAccess.get_file_as_bytes(M301Save.M301_PATH) == source_bytes, "writing M31 never changes M30.1 source bytes")
	print("[Primalbound World] M31 CORE PASS: %d checks / profile, ownership-safe presets, migration, clock and save isolation" % checks if failures.is_empty() else "FAIL: M31 core / %d failures" % failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)
