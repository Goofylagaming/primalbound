extends "res://scripts/bootstrap.gd"
## Shared World tests use fixed bundled scripts and disposable profiles, never path overrides.
func _ready() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	var style_test: bool = args.has("--shared-world-sc05")
	var tactics_test: bool = args.has("--shared-world-tactics")
	if not style_test and not tactics_test:
		super._ready()
		return
	if style_test and tactics_test:
		push_error("Choose one Shared World acceptance mode.")
		get_tree().quit(2)
		return
	var allowed: Array = ["--shared-world-sc05", "--pb-detailed-model-preview", "--sc-capture"] if style_test else ["--shared-world-tactics", "--sc-capture"]
	for argument in args:
		if argument not in allowed:
			push_error("Shared World acceptance requires its single fixed test mode.")
			get_tree().quit(2)
			return
	var test_root: String = OS.get_environment("PB_SHARED_WORLD_TEST_ROOT").replace("\\", "/").simplify_path().trim_suffix("/")
	var user_directory: String = OS.get_user_data_dir().replace("\\", "/").simplify_path()
	if OS.get_name() == "Windows":
		test_root = test_root.to_lower()
		user_directory = user_directory.to_lower()
	if test_root.is_empty() or not test_root.is_absolute_path() or not user_directory.begins_with(test_root + "/"):
		push_error("Shared World acceptance requires a verified disposable profile root. Use tools/shared_world_verify.py.")
		get_tree().quit(2)
		return
	var path: String = "res://tests/shared_world_sc05.gd" if style_test else "res://tests/shared_world_tactics_diagnostics.gd"
	var runner := load(path) as Script
	if runner == null or not runner.can_instantiate():
		push_error("Cannot load bundled Shared World acceptance.")
		get_tree().quit(1)
		return
	add_child(runner.new())
