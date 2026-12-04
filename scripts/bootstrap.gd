extends Node

func _ready() -> void:
	if OS.get_cmdline_user_args().has("--ironhorn-capture"):
		var runner := load("res://tests/ironhorn_capture.gd") as Script
		if runner == null or not runner.can_instantiate():
			push_error("Cannot start Ironhorn capture")
			get_tree().quit(1)
			return
		add_child(runner.new())
		return
	if _start_shared_world_test():
		return
	if OS.get_cmdline_user_args().has("--pb-c05-encounter-audit"):
		add_child(load("res://tests/pb_c05_encounter_audit.gd").new())
		return
	if OS.get_cmdline_user_args().has("--pb-c03-visual-test"):
		add_child(load("res://tests/pb_c03_visual_test.gd").new())
		return
	if OS.get_cmdline_user_args().has("--pb-c02-embedded-test"):
		add_child(load("res://tests/pb_c02_embedded_smoke.gd").new())
		return
	if OS.get_cmdline_user_args().has("--m36-6-species-test"):
		add_child(load("res://tests/m36_6_species_test.gd").new())
		return
	if OS.get_cmdline_user_args().has("--mini-rex-test"):
		add_child(load("res://tests/mini_rex_smoke.gd").new())
		return
	if OS.get_cmdline_user_args().has("--mini-rex-world-test"):
		add_child(load("res://tests/mini_rex_world_test.gd").new())
		return
	for mode in ["m36-7-exit", "m36-7-ui", "m36-7-visual", "m36-7-models", "m36-4-test", "m36-4-prepare", "m36-4-reload", "m36-4-ui", "m36-3-audio", "m36-2-performance", "m36-1-test", "m36-1-ui", "m36-test", "m36-prepare", "m36-reload", "m36-ui", "m35-test", "m35-preferences-prepare", "m35-preferences-reload", "m35-ui", "m34-test", "m34-prepare", "m34-reload", "m34-reload-check", "m34-ui", "m33-test", "m33-prepare", "m33-reload", "m33-clock", "m33-ui", "m32-test", "m32-prepare", "m32-reload", "m32-clock", "m32-ui", "m31-test", "m31-reload", "m31-clock", "m31-controls-prepare", "m31-controls-reload", "m31-ui", "m30-test", "m30-reload", "m30-clock", "m30-ui", "m30-1-test", "m30-1-reload", "m30-1-clock", "m30-1-ui", "contracts-test", "contracts-reload", "contracts-clock", "contracts-ui", "profession-test", "profession-reload", "profession-clock", "profession-ui", "training-test", "training-reload", "training-ui", "growth-test", "growth-reload", "growth-ui", "mutants-test", "mutants-reload", "mutants-clock", "mutants-ui", "genetics-test", "genetics-reload", "genetics-clock", "genetics-ui", "hybrid-abilities-test"]:
		if OS.get_cmdline_user_args().has("--"+mode):
			var path: String = "res://tests/" + mode.replace("-", "_") + ".gd"
			var runner := load(path) as Script
			if runner == null or not runner.can_instantiate():
				push_error("Cannot start test: " + path)
				get_tree().quit(1)
				return
			add_child(runner.new())
			return
	for mode in ["nursery-test", "nursery-reload", "nursery-clock", "nursery-ui", "companion-party-test", "companion-party-reload", "companion-party-clock", "companion-party-ui", "mission-lodge-ui", "mission-lodge-test", "mission-lodge-reload", "mission-lodge-clock", "launcher-test", "world-resources-test", "world-resources-reload", "world-resources-maps", "world-polish-test", "world-polish-reload", "living-bestiary-test", "living-bestiary-reload", "field-guide-test", "field-guide-reload", "field-guide-capture", "workshop-test", "workshop-reload", "workshop-capture", "magic-test", "magic-reload", "magic-capture", "ranged-test", "ranged-reload", "ranged-capture", "frontier-stronghold-test", "frontier-stronghold-reload", "frontier-stronghold-capture", "frontier-siege-test", "frontier-siege-reload", "frontier-siege-capture", "frontier-trade-test", "frontier-trade-reload", "frontier-trade-capture", "frontier-home-test", "frontier-home-reload", "frontier-home-capture", "settlement-test", "settlement-reload", "settlement-capture", "homestead-test", "homestead-reload", "homestead-capture", "wasd-test", "riding-test", "riding-reload", "riding-capture", "squad-test", "squad-reload", "squad-capture", "gear-test", "gear-reload", "gear-capture", "expedition-test", "expedition-reload", "expedition-capture", "expedition-travel-test"]:
		if OS.get_cmdline_user_args().has("--"+mode):
			var path: String = "res://tests/" + mode.replace("-", "_") + ".gd"
			var runner := load(path) as Script
			if runner == null or not runner.can_instantiate():
				push_error("Cannot start test: " + path)
				get_tree().quit(1)
				return
			add_child(runner.new())
			return
	if OS.get_cmdline_user_args().has("--sanctuary-test"):
		add_child(load("res://tests/sanctuary_test.gd").new())
		return
	if OS.get_cmdline_user_args().has("--sanctuary-reload"):
		add_child(load("res://tests/sanctuary_reload.gd").new())
		return
	if OS.get_cmdline_user_args().has("--sanctuary-capture"):
		add_child(load("res://tests/frontier_capture.gd").new())
		return
	if OS.get_cmdline_user_args().has("--frontier-test"):
		add_child(load("res://tests/frontier_test.gd").new())
		return
	if OS.get_cmdline_user_args().has("--frontier-reload"):
		add_child(load("res://tests/frontier_reload.gd").new())
		return
	if OS.get_cmdline_user_args().has("--frontier-capture"):
		add_child(load("res://tests/frontier_capture.gd").new())
		return
	if OS.get_cmdline_user_args().has("--self-test"):
		add_child(load("res://tests/adventure_test.gd").new())
	elif OS.get_cmdline_user_args().has("--verify-persistence"):
		add_child(load("res://tests/reload_test.gd").new())
	elif OS.get_cmdline_user_args().has("--presentation-test"):
		add_child(load("res://tests/presentation_test.gd").new())
	elif OS.get_cmdline_user_args().has("--capture"):
		add_child(load("res://tests/capture.gd").new())
	elif OS.get_cmdline_user_args().has("--play"):
		add_child(load("res://scenes/m36.tscn").instantiate())
	else:
		add_child(load("res://scenes/launcher.tscn").instantiate())

func _start_shared_world_test() -> bool:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	var integration: bool = args.has("--shared-world-integration")
	var interface_test: bool = args.has("--shared-world-ui")
	if not integration and not interface_test:
		return false
	var test_root: String = OS.get_environment("PB_SHARED_WORLD_TEST_ROOT").replace("\\", "/").simplify_path().trim_suffix("/")
	var user_directory: String = OS.get_user_data_dir().replace("\\", "/").simplify_path()
	if OS.get_name() == "Windows":
		test_root = test_root.to_lower()
		user_directory = user_directory.to_lower()
	if integration == interface_test or test_root.is_empty() or not test_root.is_absolute_path() or not user_directory.begins_with(test_root + "/"):
		push_error("Shared World tests require one allowlisted mode and a verified disposable profile root. Use tools/shared_world_verify.py.")
		get_tree().quit(2)
		return true
	# Fixed bundled resources only: no arbitrary scene/script path override is accepted.
	var path: String = "res://tests/shared_world_integration.gd" if integration else "res://tests/shared_world_ui.gd"
	var runner := load(path) as Script
	if runner == null or not runner.can_instantiate():
		push_error("Cannot start bundled Shared World test: " + path)
		get_tree().quit(1)
		return true
	add_child(runner.new())
	return true
