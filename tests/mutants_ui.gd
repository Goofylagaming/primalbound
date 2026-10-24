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
	var probe:=MutantGuardian.new();probe.configure(world,"two-headed-tyrant",2,"m25_mechanics_probe_token_0000000001",1000.0,10.0);world.zone_root.add_child(probe);await frames(2)
	var mechanic_ids:=["two-headed-tyrant","rex-raptor-chimera","abyss-splicer","ironjaw-abomination","void-stalker","frosthowl-leviathan"]
	var warning_times:=[0.9,1.0,1.0,1.0,0.8,1.2];var health_before:=world.player.health
	for i in mechanic_ids.size():
		probe.mutant_id=str(mechanic_ids[i]);probe.health=probe.max_health;probe.warning_remaining=0.0;probe.special_remaining=0.0;probe.hazard_positions.clear()
		probe._begin_special()
		check(is_equal_approx(probe.warning_remaining,float(warning_times[i])) and world.player.health==health_before,"%s begins with its frozen telegraph before damage"%str(mechanic_ids[i]))
		if str(mechanic_ids[i])=="abyss-splicer":check(probe.hazard_positions.size()==3,"Abyss Splicer marks three standard caustic pools")
		probe.warning_remaining=0.0;probe.warning_mesh.hide()
	probe.mutant_id="abyss-splicer";probe.health=probe.max_health*0.39;probe.hazard_positions.clear();probe._begin_special()
	check(probe.hazard_positions.size()==5,"Abyss Splicer adds two tighter pools below 40% health")
	probe.mutant_id="ironjaw-abomination";probe.health=probe.max_health;probe.armor_phase=true;var armored_health:=probe.health;probe.take_damage(100.0,true)
	check(probe.health==armored_health-30.0,"Ironjaw armour phase reduces incoming damage by exactly 70%")
	probe.armor_phase=false;var exposed_health:=probe.health;probe.take_damage(100.0,true)
	check(probe.health==exposed_health-100.0,"Ironjaw exposed phase receives full incoming damage")
	probe.hazard_positions.clear();world.show_mutant_frost_zones(probe,world.player.global_position,false)
	check(probe.hazard_positions.size()==4,"Frosthowl has four standard slow zones")
	world.show_mutant_frost_zones(probe,world.player.global_position,true)
	check(probe.hazard_positions.size()==8,"Frosthowl final howl adds four cardinal zones")
	for visual in world.get_tree().get_nodes_in_group("mutant_hazard_visual"):if is_instance_valid(visual):visual.queue_free()
	probe.queue_free();await frames(1)
	world.fstate.frontier=1001;world.tier=2
	var started:Dictionary=world.start_mutant_hunt("rex-raptor-chimera")
	check(started.ok and is_instance_valid(world.active_mutant),"Tier 2 hunt starts at physical lair with a live Guardian")
	if started.ok:world.active_mutant.reset_without_rewards()
	check(world.active_mutant==null and (world.fstate as MutantState).mutant_rewards.first_clear_claimed.is_empty(),"reset returns Guardian without DNA, currency, gear or clear credit")
	var victory_start:Dictionary=world.start_mutant_hunt("rex-raptor-chimera")
	check(victory_start.ok and is_instance_valid(world.active_mutant),"a fresh hunt can start after an unrewarded reset")
	if victory_start.ok:
		var live_boss:=world.active_mutant
		live_boss.take_damage(live_boss.health+1.0,true)
	var mutant_state:=world.fstate as MutantState
	check(world.active_mutant==null and mutant_state.dna_count("apex-chimera")==8 and mutant_state.wallet_count("prime_essence")==1,"only the live Guardian defeated terminal event grants exact DNA and first-clear rewards")
	check(mutant_state.mutant_research["rex-raptor-chimera"].defeated and mutant_state.gear_used()==1,"live victory updates Field Guide research and stores its guaranteed set piece")
	world.queue_free();await frames(2)
	if failures.is_empty():print("[Primalbound World] M25 UI PASS: physical gates, Field Guide, reset/no-reward and finalized victory")
	get_tree().quit(1 if not failures.is_empty() else 0)
