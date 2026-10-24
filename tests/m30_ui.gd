extends Node

var checks := 0
var failures:Array[String] = []
var world:M30World

func check(ok:bool,message:String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func frames(count:int) -> void:
	for _i in range(count): await get_tree().physics_frame

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	world = load("res://scenes/m30.tscn").instantiate() as M30World
	add_child(world)
	for _i in range(900):
		await get_tree().physics_frame
		if world.ready_for_play: break
	check(world.ready_for_play, "M30 scene starts in the playable Mosswatch world")
	if not world.ready_for_play:
		get_tree().quit(1)
		return
	check(world.fstate is M30State and world.hud is M30HUD, "M30 state and player-facing facility UI are active")
	check(world.specialist_points.size() == SpecialistFacilityCatalog.IDS.size(), "all six global facilities have physical management points")
	for id in SpecialistFacilityCatalog.IDS:
		var point := world.specialist_points[id] as SpecialistFacilityPoint
		world.player.global_position = point.global_position
		await frames(2)
		point.interact(world.player)
		var found_title := false
		for node in world.hud.modal.find_children("*","Label",true,false):
			if (node as Label).text.begins_with(str(SpecialistFacilityCatalog.definition(id).name).to_upper()):
				found_title = true
		check(world.hud.modal.visible and world.hud.facility_id == id and found_title, "%s physical station opens its own facility screen" % str(SpecialistFacilityCatalog.definition(id).name))
		if id == "lodge":
			var lodge_text := ""
			for node in world.hud.modal.find_children("*","Label",true,false): lodge_text += (node as Label).text + "\n"
			check(lodge_text.contains("40 Bones in 15 minutes") and lodge_text.contains("120 Bones in 30 minutes"), "Lodge facility screen explains the first two Bones routes")
		world.hud.modal.hide()
		await frames(1)
	check(world.specialist_art.has("archive") and world.specialist_art.has("herbalist"), "new Fossil Archive and Herbalist Hut have physical buildings")
	print("[Primalbound World] M30 UI PASS: %d checks / six physical facilities and management screens" % checks if failures.is_empty() else "FAIL: M30 UI / %d failures" % failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)
