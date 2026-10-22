extends SceneTree

# Editor CLI entry point retained for scripts/run_tests.ps1.
# Official release templates do not allow --script path overrides;
# exported builds run the same Node-based assertions via -- --self-test.
func _init() -> void:
	call_deferred("_start")

func _start() -> void:
	var runner: Node = load("res://tests/milestone_1_runner.gd").new()
	root.add_child(runner)
