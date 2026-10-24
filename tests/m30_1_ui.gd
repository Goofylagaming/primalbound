extends Node

var checks:=0
var failures:Array[String]=[]
var world:M301World

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:
		failures.append(message)
		push_error("FAIL: "+message)

func frames(count:int)->void:
	for _i in count:await get_tree().physics_frame

func modal_copy()->String:
	var copy:=""
	for node in world.hud.modal.find_children("*","Label",true,false):
		copy+=(node as Label).text+"\n"
	for node in world.hud.modal.find_children("*","Button",true,false):
		copy+=(node as Button).text+"\n"
	return copy

func _ready()->void:
	call_deferred("run")

func run()->void:
	world=load("res://scenes/m30_1.tscn").instantiate() as M301World
	add_child(world)
	for _i in 900:
		await get_tree().physics_frame
		if world.ready_for_play:break
	check(world.ready_for_play,"M30.1 scene starts in Mosswatch")
	if not world.ready_for_play:
		get_tree().quit(1)
		return
	check(world.fstate is M301State and world.hud is M301HUD,"M30.1 state, separate save and facility UI are active")
	check(M301Save.valid(world.snapshot()),"M30.1 world snapshot validates its own save schema")
	check(world.specialist_points.size()==SpecialistFacilityCatalog.IDS.size(),"all six facility interaction points remain available")
	check(is_instance_valid(world.training_art) and is_instance_valid(world.nursery_art) and is_instance_valid(world.genetics_lab_art) and is_instance_valid(world.lodge_art),"existing facilities have real upgradeable physical art")
	var state:=world.m301_state()
	world._refresh_facility_visuals()
	await frames(2)
	check(world.nursery_art.nursery_bits.get_child_count()>=2,"Nursery shows its two starting incubator spaces")
	check(world.training_art.facility_bits.get_child_count()>=1,"Training Yard displays its facility level")
	check(world.genetics_lab_art.display_bits.get_child_count()==state.dna_display_slots(),"Genetics Wing physically builds every specimen storage slot")
	check((world.specialist_art.archive as SpecialistFacilityArt).exhibit_bits.get_child_count()<=3,"Fossil Archive displays up to three discovered Field Guide specimens")
	check((world.specialist_art.herbalist as SpecialistFacilityArt).plant_bits.get_child_count()==int(state.herbal_meta.plant_research),"Herbalist plants appear as research ranks are completed")
	for id in SpecialistFacilityCatalog.IDS:
		var point:=world.specialist_points[id] as SpecialistFacilityPoint
		world.player.global_position=point.global_position
		await frames(2)
		point.interact(world.player)
		var found_title:=false
		for node in world.hud.modal.find_children("*","Label",true,false):
			if (node as Label).text.begins_with(str(SpecialistFacilityCatalog.definition(id).name).to_upper()):
				found_title=true
		check(world.hud.modal.visible and world.hud.facility_id==id and found_title,"%s opens its own physical facility screen"%str(SpecialistFacilityCatalog.definition(id).name))
		if id=="herbalist":
			var copy:=modal_copy()
			check(copy.contains("PLANT RESEARCH") and copy.contains("CRAFT SELECTED TONICS"),"Herbalist screen offers research and tiered tonic work orders")
		world.hud.modal.hide()
		await frames(1)
	print("[Primalbound World] M30.1 UI PASS: %d checks / physical facility upgrades, displays and Herbalist screens"%checks if failures.is_empty() else "FAIL: M30.1 UI / %d failures"%failures.size())
	get_tree().quit(0 if failures.is_empty() else 1)
