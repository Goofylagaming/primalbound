extends Node

var checks:=0
var failures:Array[String]=[]
var world:M36World

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func frames(count:int)->void:
	for _index in count:await get_tree().physics_frame

func _ready()->void:call_deferred("run")

func run()->void:
	world=load("res://scenes/m36_world.tscn").instantiate() as M36World
	add_child(world)
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play:break
	check(world.ready_for_play and world.fstate is M33State and world.hud is M36HUD,"M36.3 starts the existing campaign and HUD")
	if not world.ready_for_play:get_tree().quit(1);return
	await frames(3)
	check(world.snapshot().version==M33Save.M33_VERSION,"M36.3 keeps the existing schema-330 progress save")
	var cues:Array[String]=["melee_hit","ranged_hit","magic_hit","melee_ability","ranged_ability","magic_ability"]
	var expected_captions:Dictionary={
		"melee_hit":"Melee strike",
		"ranged_hit":"Ranged hit",
		"magic_hit":"Magic impact",
		"melee_ability":"Shield guard raised",
		"ranged_ability":"Ranged shot released",
		"magic_ability":"Spell cast"
	}
	var observed:Array[String]=[]
	world.audio.cue_played.connect(func(kind:String):observed.append(kind))
	var played_before:=world.audio.played_count
	world.audio.set_muted(true)
	for cue in cues:
		check(world.audio.sounds.has(cue),"synthesized combat cue is available: "+cue)
		world.audio.play(cue)
	world.audio.set_muted(false)
	check(observed==cues and world.audio.played_count==played_before,"muted cue playback stays silent but still reaches caption listeners")
	var previous_captions:bool=bool(M35Preferences.settings.get("captions",false))
	M35Preferences.settings["captions"]=true
	for cue in cues:
		world.hud._on_audio_cue(cue)
		check(world.hud.status_text.text=="CAPTION / "+str(expected_captions[cue]),"caption identifies the cue: "+cue)
	M35Preferences.settings["captions"]=previous_captions
	var active_release := str(ProjectSettings.get_setting("application/config/version")).trim_prefix("0.")
	check(world.hud.root_control.find_children("*","Label",true,false).any(func(label:Label)->bool:return label.text=="PRIMALBOUND / M"+active_release),"HUD shows the current configured World patch version")
	M24Music.stop_for_exit();world.queue_free();await frames(3)
	print("[Primalbound World] M36.3 AUDIO %s: %d checks"%["PASS" if failures.is_empty() else "FAIL",checks])
	get_tree().quit(1 if not failures.is_empty() else 0)
