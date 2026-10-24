extends Node

func button(parent:Node,text:String)->Button:
	for node in parent.find_children("*","Button",true,false):
		if node is Button and (node as Button).text==text:return node as Button
	return null

func close_modal(hud:ProfessionHUD)->bool:
	for node in hud.modal.find_children("*","Button",true,false):
		if node is Button and (node as Button).text.to_lower()=="close":
			(node as Button).pressed.emit()
			return not hud.modal.visible and hud.pause_panel.visible and get_tree().paused
	return false

func open_from_pause(world:ProfessionWorld,label:String)->bool:
	var hud:=world.hud as ProfessionHUD
	var target:=button(hud.pause_panel,label)
	if target==null:return false
	get_tree().paused=true;hud.pause_panel.show();target.pressed.emit()
	var swapped:=hud.modal.visible and not hud.pause_panel.visible and get_tree().paused
	return swapped and close_modal(hud)

func _ready()->void:
	process_mode=Node.PROCESS_MODE_ALWAYS
	call_deferred("run")

func run()->void:
	get_tree().root.size=Vector2i(1280,720)
	var world:=load("res://scenes/professions.tscn").instantiate() as ProfessionWorld
	add_child(world)
	for _i in range(900):
		await get_tree().physics_frame
		if world.ready_for_play:break
	var ok:=world.ready_for_play and world.fstate is ProfessionState and world.hud is ProfessionHUD
	var focus:=Vector2(world.growth_focus.position.x,world.growth_focus.position.z) if is_instance_valid(world.growth_focus) else Vector2.ZERO
	ok=ok and Rect2(-78,21,61,51).has_point(focus)
	var hud:=world.hud as ProfessionHUD
	if ok:
		ok=open_from_pause(world,"MUSIC & SOUND SETTINGS")
		ok=ok and open_from_pause(world,"MUTANT SET COLLECTION")
		ok=ok and open_from_pause(world,"QUICK GEAR GUIDE")
		get_tree().paused=false;hud.pause_panel.hide()
		hud.open_growth_guide()
		var guide_visible:=false
		for node in hud.modal.find_children("*","Label",true,false):
			if (node as Label).text.contains("BETTER GEAR / QUICK GUIDE"):guide_visible=true
		hud.open_growth_focus()
		var focus_replaces_guide:=hud.modal.visible
		var focus_title:=false
		for node in hud.modal.find_children("*","Label",true,false):
			if (node as Label).text.contains("MOSSWATCH / GROWTH & PRIME FOCUS"):focus_title=true
			if (node as Label).text.contains("BETTER GEAR / QUICK GUIDE"):focus_replaces_guide=false
		ok=ok and guide_visible and focus_replaces_guide and focus_title
		var deino:=WorldCreatureRegistry.profile("deinosuchus")
		var trike:=WorldCreatureRegistry.profile("triceratops")
		var stego:=WorldCreatureRegistry.profile("stegosaurus")
		var ptero:=WorldCreatureRegistry.profile("pteranodon")
		var deinocheirus:=WorldCreatureRegistry.profile("deinocheirus")
		ok=ok and str(deino.visual_role)=="crocodile" and str(trike.visual_role)=="ceratopsian"
		ok=ok and str(stego.visual_role)=="stegosaur" and str(ptero.visual_role)=="pterosaur" and str(deinocheirus.visual_role)=="deinocheirus"
		var visual:=ActorVisual.new();add_child(visual);visual.configure(str(deino.visual_role))
		var crocodile_body:=visual.kind=="crocodile" and visual.model.find_child("BroadSnout",true,false)!=null and visual.model.find_child("HeavyTail",true,false)!=null
		visual.queue_free()
		var trike_record:Dictionary=(world.fstate as ProfessionState).creature("ember").duplicate(true)
		trike_record.id="prime-trike-test";trike_record.species_id="triceratops";trike_record.display_name="Prime Trike"
		trike_record.prime=true;trike_record.growth=75;trike_record.erase("legacy_companion_id")
		(world.companion as PartyCompanion).configure_record(trike_record,0,world.fstate as CompanionPartyState)
		var prime_trike_model:bool=(world.companion as PartyCompanion)._visual_root.kind=="ceratopsian"
		prime_trike_model=prime_trike_model and (world.companion as PartyCompanion)._visual_root.model.find_child("FrilledHead",true,false)!=null
		ok=ok and crocodile_body and prime_trike_model
		hud.modal.hide();get_tree().paused=false;hud.pause_panel.hide()
		print("[Primalbound World] M28 UI PASS: pause screens swap cleanly, Growth Focus is inside Mosswatch, and species/Prime models match" if ok else "FAIL: M28 pause UI, settlement placement or species models")
	else:
		print("FAIL: M28 Professions scene did not reach Mosswatch")
	world.queue_free()
	await get_tree().process_frame
	get_tree().quit(0 if ok else 1)
