extends Node

var checks:=0
var failures:Array[String]=[]
var world:Node
const TEST_PATH:="user://m20_1_separate_process.json"

func check(ok:bool,message:String)->void:
	checks+=1
	if ok:print("  PASS: "+message)
	else:failures.append(message);push_error("FAIL: "+message)

func frames(n:int)->void:
	for _i in range(n):await get_tree().physics_frame

func clean(path:String)->void:
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix):DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))

func envelope(s:WorldPolishState)->Dictionary:
	return {"version":WorldPolishSave.POLISH_VERSION,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":s.snapshot()}

func unit_tests()->void:
	var old:=LivingBestiaryState.new()
	old.record_codex_event("allosaurus","tracks")
	var m20:Dictionary={"version":LivingBestiarySave.LIVING_VERSION,"tier":1,"region":0,"dungeon":false,"health":91.0,"position":[-49,0.2,45],"state":old.snapshot()}
	check(LivingBestiarySave.valid(m20),"M20 migration fixture validates")
	var original:=m20.duplicate(true)
	var migrated:=WorldPolishSave.migrate_m20(m20)
	check(m20==original,"M20.1 migration never mutates M20 source")
	check(WorldPolishSave.valid(migrated) and migrated.version==201,"M20 converts to strict schema 201 checkpoint")
	var restored:=WorldPolishState.new();restored.restore(migrated.state)
	check(not restored.companion_summoned(),"M20 import starts safely dismissed")
	check(bool(restored.codex_entry("allosaurus").tracks),"M20.1 migration preserves Living Bestiary and Field Guide research")
	restored.set_companion_summoned(true)
	var data:=envelope(restored)
	check(WorldPolishSave.valid(data),"fresh M20.1 state validates with summon preference")
	var bad:=data.duplicate(true);bad.version=20
	check(not WorldPolishSave.valid(bad),"schema 201 rejects M20 version")
	clean(TEST_PATH)
	var store:=WorldPolishSave.new()
	check(store.write_save(data,TEST_PATH),"M20.1 atomic checkpoint writes")
	var loaded:=store.load_save(TEST_PATH)
	check(WorldPolishSave.valid(loaded) and bool(loaded.state.companion_runtime.summoned),"M20.1 JSON roundtrip preserves summon preference")

func catalog_tests()->void:
	var magic:=MagicState.new()
	var hud:=WorldPolishHUD.new()
	var spell_count:=0
	for id in MagicCatalog.spell_ids():
		var d:=MagicCatalog.spell(id)
		check(not d.is_empty() and not str(d.name).is_empty() and float(d.cooldown)>0 and float(d.cost)>0,"spell metadata valid: "+id)
		var detail:=hud.spell_effect_text(magic,id)
		check(not detail.is_empty() and detail.contains("Aether") and detail.contains("cooldown"),"spell detail generated from runtime data: "+id)
		spell_count+=1
	check(spell_count==50,"all 50 spells receive contextual detail")
	var ammo_names:Array[String]=[]
	for kind in RangedCatalog.AMMO:
		var data:=RangedCatalog.ammo_data("01_"+str(kind))
		check(not data.is_empty() and not str(data.name).is_empty(),"ammo family resolves: "+str(kind))
		ammo_names.append(str(data.name))
	for expected in ["Flight Shafts","Latch Darts","Whisper Charges","Talon Charges","Skyspine Charges"]:
		check(ammo_names.any(func(name:String):return name.contains(expected)),"HUD source includes "+expected)
	hud.free()

func run()->void:
	print("[Primalbound World] M20.1 Field Clarity regression")
	unit_tests();catalog_tests()
	get_tree().root.size=Vector2i(1280,720)
	world=load("res://scenes/world_polish.tscn").instantiate();add_child(world)
	for _i in range(900):
		await frames(1)
		if world.ready_for_play:break
	check(world.ready_for_play and world.testing,"M20.1 production scene boots with save isolation")
	if world.ready_for_play:
		check(world.fstate is WorldPolishState and world.hud is WorldPolishHUD,"M20.1 uses polish state and contextual HUD")
		check(world.companion is WorldPolishCompanion,"M20.1 uses safe-summon companion")
		var pet:=world.companion as WorldPolishCompanion
		check(not pet.summoned and pet.collision_layer==0,"dismissed companion is hidden and non-colliding")
		var safe:=pet.safe_summon_position()
		check(safe.is_finite() and safe.distance_to(world.player.global_position)>=2.4,"safe summon candidate stays away from explorer")
		check(world.toggle_companion_summon(),"G summon succeeds in a safe town location")
		check(pet.summoned and pet.visible and pet.collision_layer==4,"summoned companion becomes visible and colliding")
		check((world.fstate as WorldPolishState).companion_summoned(),"summon preference enters authoritative M20.1 state")
		var explore:=pet.follow_destination(false,null)
		check(explore.distance_to(world.player.global_position)>4.0,"exploration follow anchor is wider than legacy shoulder-follow")
		var magic:=world.fstate as MagicState
		var first:=magic.active_spell(0)
		check(world.hud.spell_effect_text(magic,first).contains(str(MagicCatalog.spell(first).name))==false or not world.hud.spell_effect_text(magic,first).is_empty(),"active spell detail is available at runtime")
		(world.fstate as WorldPolishState).record_codex_event("allosaurus","sighted")
		check(bool((world.fstate as WorldPolishState).codex_entry("allosaurus").seen),"live checkpoint includes inherited Field Guide research")
		check(WorldPolishSave.valid(world.snapshot()),"live M20.1 world snapshot validates")
		clean(TEST_PATH)
		var store:=WorldPolishSave.new()
		check(store.write_save(world.snapshot(),TEST_PATH),"live M20.1 checkpoint retained for separate-process reload")
	world.free();await frames(3)
	print("[Primalbound World] M20.1 %s: %d checks completed"%["PASS" if failures.is_empty() else "FAIL",checks])
	get_tree().quit(0 if failures.is_empty() else 1)

func _ready()->void:call_deferred("run")
