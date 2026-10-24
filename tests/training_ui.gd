extends Node

func _ready() -> void:
	var world: TrainingWorld = load("res://scenes/training.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(2.0).timeout
	var ok := world.ready_for_play and is_instance_valid(world.training_point) and world.tier == 1 and world.region == 0
	if ok:
		world.player.global_position = world.training_point.global_position
		world.open_training_grounds()
		ok = world.hud.modal.visible and not world.training_session_active
		var labels: Array[Node] = world.hud.modal.find_children("*","Label",true,false)
		var title_found := false
		for node in labels:
			if (node as Label).text.contains("MOSSWATCH / TRAINING GROUNDS"):
				title_found = true
		ok = ok and title_found
	print("[Primalbound World] M27 UI PASS: physical Training Grounds open the reached-target practice and assessment board" if ok else "FAIL: M27 physical Training Grounds UI")
	get_tree().quit(0 if ok else 1)
