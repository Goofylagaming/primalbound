extends Node

func _ready() -> void:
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
	else:
		add_child(load("res://scenes/frontier.tscn").instantiate())
