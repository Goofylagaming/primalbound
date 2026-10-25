extends Node

var checks:=0
var failures:Array[String]=[]
var world:M33World

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func frames(count:int)->void:
	for _index in count:await get_tree().physics_frame

func modal_copy()->String:
	var text:=""
	for node in world.hud.modal.find_children("*","Label",true,false):text+=(node as Label).text+"\n"
	for node in world.hud.modal.find_children("*","Button",true,false):text+=(node as Button).text+"\n"
	return text

func _ready()->void:
	call_deferred("run")

func run()->void:
	world=load("res://scenes/m33.tscn").instantiate() as M33World
	add_child(world)
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play:break
	check(world.ready_for_play and world.fstate is M33State and world.hud is M33HUD,"M33 reaches Mosswatch with its state and HUD over the retained M32 world")
	if not world.ready_for_play:
		get_tree().quit(1);return
	check(M33Save.valid(world.snapshot()),"M33 initial world snapshot validates its schema 330 wrapper")
	world.hud.open_visual_atlas()
	check(world.hud.modal.visible and modal_copy().contains("CREATURE MODEL ATLAS") and modal_copy().contains("MUTANT GUARDIANS"),"Journal atlas groups field species, hybrids and Mutant Guardians")
	world.hud.open_creature_inspection("deinosuchus")
	var preview:=world.hud.modal.find_child("CreaturePreview",true,false) as SubViewportContainer
	check(world.hud.modal.visible and modal_copy().contains("crocodilian") and is_instance_valid(preview),"Deinosuchus inspection shows its crocodilian fallback and a 3D model preview")
	world.player.global_position=world.armoury_point.global_position
	await frames(3)
	world.hud.open_companion_party()
	var inspect_button:Button
	for node in world.hud.modal.find_children("*","Button",true,false):
		var candidate:=node as Button
		if candidate.text.begins_with("INSPECT /"):
			inspect_button=candidate;break
	check(is_instance_valid(inspect_button) and modal_copy().contains("3D CREATURE INSPECTION"),"Sanctuary roster exposes model inspection for owned companions")
	if is_instance_valid(inspect_button):
		var species_id:=""
		for id in world.m33_state().owned_creature_ids():
			var record:Dictionary=world.m33_state().creature(str(id))
			if inspect_button.text.contains(str(record.get("display_name",""))):species_id=str(record.get("species_id",""));break
		inspect_button.emit_signal("pressed")
		check(not species_id.is_empty() and modal_copy().contains("SPECIES INSPECTION") and modal_copy().contains(species_id),"Sanctuary Inspect opens the selected companion's stable species model")
	var archive:=world.specialist_points.get("archive") as Node3D
	check(is_instance_valid(archive),"physical Fossil Archive station is available at the Mosswatch outpost")
	if is_instance_valid(archive):
		world.player.global_position=archive.global_position
		await frames(3)
		world.m33_state().facility_meta.levels.archive=1
		world._refresh_facility_visuals()
		world.hud.open_specialist_facilities("archive")
		check(world.specialist_facility_available("archive") and modal_copy().contains("OPEN PALAEONTOLOGY INDEX"),"Archive station exposes research from its physical Mosswatch service")
		var id:=M33Catalog.specimen_for_excavation("fossil-quarry-0",0,"m28_fossil_quarry_0")
		for _index in 3:world.record_fossil_sample("fossil-quarry-0","1","m28_fossil_quarry_0")
		world.hud.open_palaeontology_index()
		check(modal_copy().contains(M33Catalog.species_name(id)) and modal_copy().contains("STUDY TWO"),"Index lists specimen counts and the physical two-duplicate research action")
		var study_button:Button
		for node in world.hud.modal.find_children("*","Button",true,false):
			var candidate:=node as Button
			if candidate.text=="STUDY TWO" and not candidate.disabled:study_button=candidate;break
		check(is_instance_valid(study_button),"sufficient specimens enable a research action only while at the physical Archive")
		if is_instance_valid(study_button):study_button.emit_signal("pressed")
		check(world.m33_state().researched(id) and world.m33_state().specimen_count(id)==1,"physical Archive action studies two copies while keeping one specimen")
		var display:=world.specialist_art.archive as SpecialistFacilityArt
		check(display.exhibit_bits.find_child("SpeciesExhibit_"+id,true,false)!=null and display.exhibit_bits.find_child("PalaeontologyTrophyBoard",true,false)!=null,"Archive physically displays the species model and visible collection completion board")
	world.player.global_position=Vector3(-49.0,0.2,45.0)
	world.hud.open_palaeontology_index()
	var disabled_offsite:=true
	for node in world.hud.modal.find_children("*","Button",true,false):
		var button:=node as Button
		if button.text=="STUDY TWO" and not button.disabled:disabled_offsite=false
	check(disabled_offsite,"Journal status remains available elsewhere while research remains tied to the Lodge Archive")
	var retained_collection:Dictionary=world.m33_state().m33_meta.duplicate(true)
	world.hud.modal.hide()
	await world.new_expedition()
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play and world.tier==1:break
	check(world.ready_for_play and world.tier==1 and JSON.stringify(world.m33_state().m33_meta)==JSON.stringify(retained_collection),"new expedition resets campaign progress but keeps the permanent palaeontology collection")
	M24Music.stop_for_exit()
	await frames(2)
	print("[Primalbound World] M33 UI PASS: %d checks / 3D atlas, species inspection, physical Archive research and museum displays"%checks if failures.is_empty() else "FAIL: M33 UI / %d failures"%failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)
