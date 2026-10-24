extends Node

func _ready()->void:
	var world:GrowthWorld=load("res://scenes/growth.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(2.0).timeout
	var ok:=is_instance_valid(world.growth_focus) and world.tier==1 and world.region==0
	if ok:
		world.player.global_position=world.growth_focus.global_position
		world.open_growth_focus()
		ok=world.hud.modal.visible
	print("[Primalbound World] M26 UI PASS: physical Mosswatch focus opens the growth and Prime review" if ok else "FAIL: M26 physical focus UI")
	get_tree().quit(0 if ok else 1)
