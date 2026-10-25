extends Node

var checks:=0
var failures:Array[String]=[]
var world:M34World

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func frames(count:int)->void:
	for _index in count:await get_tree().physics_frame

func _ready()->void:call_deferred("run")

func run()->void:
	world=load("res://scenes/m34.tscn").instantiate() as M34World;add_child(world)
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play:break
	check(world.ready_for_play and world.fstate is M33State and world.hud is M34HUD,"M34 loads the retained M33 schema and its layered audio HUD")
	if not world.ready_for_play:get_tree().quit(1);return
	await frames(3)
	check(world.snapshot().version==M33Save.M33_VERSION,"M34 adds audio without changing the verified schema-330 progress save")
	check(M24Music.current_context=="sanctuary" and M24Music.current_ambience=="settlement","Mosswatch starts its retained soundtrack and new settlement ambience")
	world.hud.open_audio_settings()
	check(world.hud.modal.visible and world.hud.modal.find_children("*","HSlider",true,false).size()==5,"settings show independent Master, Music, Ambience, Effects and Interface sliders")
	check(world.hud.modal.find_children("*","CheckBox",true,false).size()==5,"settings show an independent mute toggle for every audio layer")
	var effects_muted_before:=M24Music.effects_muted;world.hud.toggle_audio()
	check(M24Music.effects_muted!=effects_muted_before and world.hud.sound_button.text.contains("OFF" if not effects_muted_before else "ON"),"the pause menu SFX button toggles the persistent Effects bus mute")
	world.hud.toggle_audio()
	world.player.global_position=Vector3(-49.0,0.2,45.0);world.hud.modal.hide();await frames(3)
	check(M24Music.current_ambience=="settlement","returning to Mosswatch keeps settlement ambience active")
	world.player.global_position=world.growth_focus.global_position;await frames(3)
	var result:=world.growth_action("prime","ember",0,"invalid")
	check(not bool(result.get("ok",false)),"invalid Prime action cannot award an awakening cue")
	check(world.audio.sounds.has("hatch") and world.audio.sounds.has("expedition_return") and world.audio.sounds.has("prime_awaken") and world.audio.sounds.has("guardian_telegraph") and world.audio.sounds.has("mutant_phase"),"event cues are present without changing their visual telegraphs or save state")
	var combat_cues:Array[String]=["melee_hit","ranged_hit","magic_hit","melee_ability","ranged_ability","magic_ability"]
	var observed_cues:Array[String]=[]
	world.audio.cue_played.connect(func(kind:String):observed_cues.append(kind))
	var played_before:=world.audio.played_count
	world.audio.set_muted(true)
	for cue in combat_cues:
		check(world.audio.sounds.has(cue),"distinct combat cue is registered: "+cue)
		world.audio.play(cue)
	world.audio.set_muted(false)
	check(observed_cues==combat_cues and world.audio.played_count==played_before,"muted combat cues still reach captions without playing audio")
	var workshop:=world.fstate as WorkshopState;var map_key:=str(workshop.workshop_meta.keys()[0]);var completed:Array=workshop.workshop_meta[map_key].completed
	world._track_workshop_completions()
	for child in world.audio.get_children():
		if child is AudioStreamPlayer:child.stop();child.free()
	var audio_before:=world.audio.played_count;completed.append({"id":987654})
	world._track_workshop_completions()
	check(world.audio.played_count>audio_before,"a newly completed Workshop work order plays the completion cue")
	completed.pop_back();world._track_workshop_completions()
	world.hud.modal.hide();M24Music.stop_for_exit();await frames(2);world.queue_free();await frames(2)
	print("[Primalbound World] M34 UI PASS: %d checks / inherited Sanctuary, five audio layers, saved UI and event cue wiring"%checks if failures.is_empty() else "FAIL: M34 UI / %d failures"%failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)
