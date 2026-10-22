extends Node

# Both the normal game and the release-binary self-test use this entry point.
# No network access, accounts, or persistent state are involved.
func _ready() -> void:
	if OS.get_cmdline_user_args().has("--self-test"):
		var runner: Node = load("res://tests/milestone_1_runner.gd").new()
		add_child(runner)
	else:
		var world: Node = load("res://scenes/main.tscn").instantiate()
		add_child(world)
