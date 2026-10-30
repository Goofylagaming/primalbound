extends Node

var failures:Array[String]=[]
var checks:=0
var world:Node
const NOW:=1800000000000.0

class FailingNurserySave extends NurserySave:
	func write_save(_data:Dictionary,_path:String=NURSERY_PATH)->bool:
		last_error="test write failure";return false

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func frames(count:int)->void:
	for _i in count:await get_tree().physics_frame

func _ready()->void:call_deferred("run")

func _fixture()->Dictionary:
	var state:=MissionLodgeState.new();state.unlocked_companions=["ember","cinder","tide"]
	state.companion_xp={"ember":0,"cinder":1520,"tide":800};state.active_companion="cinder";state.frontier=10000
	state.map_visits=[0,1,2];state.map_landmarks=[0,1,2];state.map_dungeons=[0];state.visited=[0,1,2];state.landmarks=[0,1,2];state.dungeon_claims=[0]
	return CompanionPartySave.migrate_m21({"version":211,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()})

func run()->void:
	world=load("res://scenes/nursery.tscn").instantiate();add_child(world)
	for _i in 900:
		if world.ready_for_play:break
		await frames(1)
	check(world.ready_for_play,"M23 Sanctuary initializes")
	if not world.ready_for_play:get_tree().quit(1);return
	world.testing=true
	check(world.fstate is NurseryState and world.frontier_store is NurserySave and world.hud is NurseryHUD,"M23 State, Save and HUD factories are active")
	check(is_instance_valid(world.nursery_point) and is_instance_valid(world.nursery_art) and world.lodge_art is NurseryMissionLodgeArt,"physical Nursery and bred-crew Lodge staging exist")
	var source:=_fixture();var migrated:=NurserySave.migrate_m22(source)
	check(NurserySave.valid(migrated),"test fixture migrates from verified M22 into schema 230")
	var state:=world.fstate as NurseryState;state.restore(migrated.state)
	state.creatures.ember.growth=50;state.creatures.cinder.growth=75
	state.creature_wallet.bones=10000;state.inventory["River Reed"]=8;state.shared_stockpile["River Reed"]=1;state.coins=10000
	state.mission_lodge.last_clock_ms=NOW;state._sync_legacy_mirrors()
	var bones:=state.wallet_count("bones");var reeds:=state.material_count("River Reed")
	var plan:=state.breeding_plan("ember","cinder",NOW)
	world.player.global_position=world.armoury_point.global_position+Vector3(0,0.2,0);await frames(2)
	check(not world.nursery_available(),"Nursery-only actions stay locked away from its physical site")
	check(not world.nursery_action("breed","ember","cinder",str(plan.token)).ok and state.wallet_count("bones")==bones and state.material_count("River Reed")==reeds,"remote breeding cannot spend stockpile resources")
	world.player.global_position=world.nursery_point.global_position+Vector3(0,0.2,-2);await frames(2)
	check(world.nursery_available(),"Nursery actions unlock beside the Tier 1 Mosswatch shelter")
	world.nursery_point.interact(world.player)
	check(world.hud.nursery_view and world.hud.modal.visible,"physical Nursery opens the breeding panel")
	var breed_button:Button
	for button in world.hud.modal.find_children("*","Button",true,false):
		if button.text.begins_with("BREED /"):breed_button=button
	check(breed_button!=null and not breed_button.disabled,"eligible parent pair has a reviewed Breed action")
	plan=state.breeding_plan("ember","cinder",NOW)
	var result:Dictionary=world.nursery_action("breed","ember","cinder",str(plan.token))
	check(result.ok and state.nursery.eggs.size()==1,"physical breed action stores one frozen egg")
	check(state.wallet_count("bones")==bones-NurseryCatalog.BREED_BONES and state.material_count("River Reed")==reeds-NurseryCatalog.BREED_REED,"physical breeding spends the exact Bones and shared River Reed cost")
	check(world.hud.mission_summary().contains("NURSERY") and world.hud.mission_summary().contains("remaining"),"Journal reports Nursery level and incubation status anywhere")
	# Freeze a Field Guide-mapped parent species for deterministic hatch-event coverage.
	state.nursery.eggs[0].species_id="tyrannosaurus"
	var egg_id:=str(state.nursery.eggs[0].egg_id);var child_id:=str(state.nursery.eggs[0].child_id)
	check(not state.hatch_egg(egg_id,NOW).ok and not state.creatures.has(child_id),"early hatch is rejected without creating its reserved child")
	state.effective_now(float(state.nursery.eggs[0].ready_at));check(state.egg_status(egg_id).ready,"ready egg reaches a saved terminal hatch time")
	world.nursery_action("hatch",egg_id);check(state.creatures.has(child_id) and state.offspring_count()==1,"hatching adds the reserved bred creature to the roster")
	var hatched_species:=str((state.creatures[child_id] as Dictionary).get("species_id",""));var hatch_entry:=state.codex_entry(hatched_species)
	check(bool(hatch_entry.get("hatched",false)),"hatching the frozen mapped species records the existing Field Guide event")
	world.hud.open_nursery();check(world.hud.nursery_view and world.hud.modal.visible,"pedigree remains in the physical Nursery panel")
	check(world.hud.modal.find_children("*","OptionButton",true,false).size()>=3,"breeding and pedigree selectors include the full creature roster")
	var saved_store:NurserySave=world.frontier_store;world.frontier_store=FailingNurserySave.new();world.testing=false
	var favourites_before:Array=state.nursery.favourites.duplicate(true);var failed_action:Dictionary=world.nursery_action("favourite",child_id)
	check(not failed_action.ok and state.nursery.favourites==favourites_before,"failed save rolls a Nursery state change back atomically")
	world.frontier_store=saved_store;world.testing=true
	world.hud.modal.hide();await world._switch_zone(1,false);await frames(5)
	check(not is_instance_valid(world.nursery_point) and world.hud.mission_summary().contains("NURSERY"),"Nursery controls are physical while Journal status remains available elsewhere")
	var snapshot:Dictionary=world.snapshot()
	check(NurserySave.valid(snapshot),"live M23 World snapshot passes full schema validation")
	world.hud._clear_modal();await frames(2)
	saved_store=null;state=null
	M24Music.stop_for_exit()
	var released: WeakRef = weakref(world)
	world.queue_free();world=null;await frames(3)
	check(released.get_ref()==null,"Nursery scene is freed before engine shutdown")
	print("[Primalbound World] M23 UI PASS: %d checks"%checks if failures.is_empty() else "FAIL: M23 Nursery UI")
	get_tree().quit(0 if failures.is_empty() else 1)
