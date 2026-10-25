extends Node
var failures:Array[String]=[]
var checks:=0
var world:Node
func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)
func frames(count:int)->void:
	for _i in count:await get_tree().physics_frame
func run()->void:
	world=load("res://scenes/genetics_lab.tscn").instantiate();add_child(world)
	for _i in 900:
		if world.ready_for_play:break
		await frames(1)
	check(world.ready_for_play,"M24 Sanctuary initializes")
	if not world.ready_for_play:get_tree().quit(1);return
	world.testing=true
	# Pass the first hybrid's campaign gate so this check asserts the more
	# important zero-DNA Guardian lock, rather than the earlier stage lock.
	world.fstate.frontier=1001
	check(world.fstate is GeneticsState and world.frontier_store is GeneticsSave and world.hud is GeneticsHUD,"M24 State, Save and HUD factories are active")
	check(is_instance_valid(world.genetics_lab_point) and is_instance_valid(world.genetics_lab_art),"physical Mosswatch Genetics Lab point and research crystal exist")
	world.player.global_position=world.genetics_lab_point.global_position+Vector3(0,0.2,0);await frames(3)
	check(world.genetics_available(),"Lab actions are available only beside the physical Sanctuary building")
	world.genetics_lab_point.interact(world.player)
	check(world.hud.genetics_view and world.hud.modal.visible,"physical Genetics Lab opens the blueprint panel")
	var has_locked_text:=false;var disabled_forge:=false
	for label in world.hud.modal.find_children("*","Label",true,false):
		if label.text.contains("Recover DNA from the corresponding Mutant Guardian"):has_locked_text=true
	for button in world.hud.modal.find_children("*","Button",true,false):
		if button.text.begins_with("FORGE") and button.disabled:disabled_forge=true
	check(has_locked_text and disabled_forge,"zero-DNA migrated profile shows the locked Guardian recovery rule")
	world.hud.open_audio_settings()
	check(world.hud.modal.visible and world.hud.modal.find_children("*","HSlider",true,false).size()>=2,"music and effects retain separate visible volume controls")
	check(world.hud.modal.find_children("*","CheckBox",true,false).size()>=2,"music and effects retain independent mute toggles")
	check(M24Music.current_context=="sanctuary","sanctuary soundtrack context starts in Mosswatch")
	var switches:=M24Music.switch_count;M24Music.set_context("sanctuary");check(M24Music.switch_count==switches,"re-entering the current context does not restart its music")
	await frames(110)
	world.audio.set_muted(true)
	M24Music.stop_for_exit();await frames(60)
	world.queue_free();await frames(2)
	if failures.is_empty():print("[Primalbound World] M24 UI PASS: %d physical lab and audio checks"%checks)
	get_tree().quit(1 if not failures.is_empty() else 0)
func _ready()->void:call_deferred("run")
