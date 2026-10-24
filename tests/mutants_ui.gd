extends Node
var failures:Array[String]=[]
func check(ok:bool,message:String)->void:
	if not ok:failures.append(message);push_error("FAIL: "+message)
func frames(n:int)->void:
	for _i in n:await get_tree().physics_frame
func _ready()->void:call_deferred("run")
func run()->void:
	var world:MutantWorld=(load("res://scenes/mutant_guardians.tscn") as PackedScene).instantiate();add_child(world)
	for _i in 900:
		if world.ready_for_play:break
		await frames(1)
	check(world.ready_for_play and world.fstate is MutantState and world.frontier_store is MutantSave and world.hud is MutantHUD,"M25 World, state, save and HUD factories initialize")
	if not world.ready_for_play:get_tree().quit(1);return
	world.testing=true
	check(is_instance_valid(world.mutant_lair_point) and world.mutant_lair_point.mutant_id=="rex-raptor-chimera","physical M25 lair appears beside Forest special landmark")
	world.player.global_position=world.mutant_lair_point.global_position+Vector3(0,0.2,0);await frames(3)
	check(world.mutant_lair_available("rex-raptor-chimera"),"Guardian review is available only at its physical home-region lair")
	world.hud.open_mutant_lair("rex-raptor-chimera")
	var disabled:=false
	for b in world.hud.modal.find_children("*","Button",true,false):if b.text.begins_with("BEGIN") and b.disabled:disabled=true
	check(disabled,"Tier 1 Guardian start remains locked")
	world.hud.open_field_guide()
	var guide_has_mutants:=false
	for label in world.hud.modal.find_children("*","Label",true,false):if label.text.contains("MUTANT GUARDIANS / RESEARCH"):guide_has_mutants=true
	check(guide_has_mutants,"mutant sightings and victory research appear in the existing Field Guide")
	world.hud.open_set_collection()
	check(world.hud.modal.visible and world.hud.modal.find_children("*","Label",true,false).any(func(label):return label.text.contains("Twinfang")),"set collection uses the existing journal modal")
	world.fstate.frontier=1001;world.tier=2
	var started:Dictionary=world.start_mutant_hunt("rex-raptor-chimera")
	check(started.ok and is_instance_valid(world.active_mutant),"Tier 2 hunt starts at physical lair with a live Guardian")
	if started.ok:world.active_mutant.reset_without_rewards()
	check(world.active_mutant==null and (world.fstate as MutantState).mutant_rewards.first_clear_claimed.is_empty(),"reset returns Guardian without DNA, currency, gear or clear credit")
	world.queue_free();await frames(2)
	if failures.is_empty():print("[Primalbound World] M25 UI PASS: physical gates, existing Field Guide, set collection and reset/no-reward")
	get_tree().quit(1 if not failures.is_empty() else 0)
