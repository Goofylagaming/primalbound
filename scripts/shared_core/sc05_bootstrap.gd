extends "res://scripts/bootstrap.gd"
## SC05 uses the same exported executable and a fixed bundled test, never a path override.
func _ready() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	if not args.has("--shared-world-sc05"):
		super._ready()
		return
	for argument in args:
		if argument not in ["--shared-world-sc05", "--pb-detailed-model-preview", "--sc-capture"]:
			push_error("SC05 requires its single fixed acceptance mode.")
			get_tree().quit(2)
			return
	var test_root: String = OS.get_environment("PB_SHARED_WORLD_TEST_ROOT").replace("\\", "/").simplify_path().trim_suffix("/")
	var user_directory: String = OS.get_user_data_dir().replace("\\", "/").simplify_path()
	if OS.get_name() == "Windows":
		test_root = test_root.to_lower()
		user_directory = user_directory.to_lower()
	if test_root.is_empty() or not test_root.is_absolute_path() or not user_directory.begins_with(test_root + "/"):
		push_error("SC05 requires a verified disposable profile root. Use tools/shared_world_verify.py.")
		get_tree().quit(2)
		return
	var runner := load("res://tests/shared_world_sc05_trace.gd") as Script
	if runner == null or not runner.can_instantiate():
		push_error("Cannot load the bundled SC05 acceptance test.")
		get_tree().quit(1)
		return
	add_child(runner.new())
