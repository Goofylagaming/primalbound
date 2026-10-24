extends Node

var checks:=0
var failures:Array[String]=[]
var rolls:Array[float]=[]
var roll_index:=0
const NOW:=1800000000000.0
const SOURCE_PATH:="user://m23_m22_migration_source.json"
const SAVE_PATH:="user://m23_breeding_test.json"
const RELOAD_PATH:="user://m23_reload_fixture.json"

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func draw()->float:
	if roll_index>=rolls.size():return 0.5
	var value:=rolls[roll_index];roll_index+=1;return value

func fresh_state()->NurseryState:
	var state:=NurseryState.new()
	var imported:=CompanionPartySave.migrate_m21(m21_envelope())
	state.restore(imported.state)
	state.active_party=["tide"];state._sync_legacy_mirrors()
	state.creatures.ember.growth=50;state.creatures.cinder.growth=75
	state.creatures.ember.genes=["apex","shell"];state.creatures.cinder.genes=["adapt"]
	state.creature_wallet.bones=10000;state.shared_stockpile["River Reed"]=1;state.inventory["River Reed"]=8
	state.xp["Foraging"]=1450;state.coins=10000;state.mission_lodge.last_clock_ms=NOW
	return state

func m22_envelope(state:CompanionPartyState)->Dictionary:
	var data:Dictionary={"version":220,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}
	return data

func m21_envelope()->Dictionary:
	var state:=MissionLodgeState.new();state.unlocked_companions=["ember","cinder","tide"];state.companion_xp={"ember":0,"cinder":1520,"tide":800}
	state.active_companion="cinder";state.frontier=10000;state.map_visits=[0,1,2];state.map_landmarks=[0,1,2];state.map_dungeons=[0]
	state.visited=[0,1,2];state.landmarks=[0,1,2];state.dungeon_claims=[0]
	return {"version":211,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}

func _ready()->void:
	var state:=fresh_state()
	var source:=CompanionPartySave.migrate_m21(m21_envelope());var m22_store:=CompanionPartySave.new()
	check(CompanionPartySave.valid(source),"verified schema-220 source fixture validates")
	check(m22_store.write_save(source,SOURCE_PATH),"M22 source fixture writes")
	var source_bytes:=FileAccess.get_file_as_bytes(SOURCE_PATH)
	var imported:=NurserySave.migrate_m22(m22_store.load_save(SOURCE_PATH))
	check(NurserySave.valid(imported) and imported.version==230 and imported.state.nursery.level==0,"M22 import initializes an unbuilt Level 0 Nursery and schema 230")
	check(source_bytes==FileAccess.get_file_as_bytes(SOURCE_PATH),"M23 migration never modifies its M22 source save")
	var plan:=state.breeding_plan("ember","cinder",NOW)
	check(plan.ok and plan.cost.bones==1400 and plan.cost.river_reed==3,"compatible parents pass the exact World breeding cost and eligibility")
	check(plan.duration_ms==2100000 and plan.ready_at==NOW+2100000,"Level 0 uses the exact Web growth calculation before any facility reduction")
	check(NurseryCatalog.incubation_ms(50,75,1)==1890000 and NurseryCatalog.incubation_ms(50,75,2)==1680000 and NurseryCatalog.incubation_ms(50,75,3)==1470000,"all three facility levels apply ceil timing reductions without changing the Web growth steps")
	check(NurseryCatalog.incubation_ms(100,100,3)==1050000,"100% parents use a 25-minute growth-adjusted base followed by Level 3 reduction")
	check(plan.gene_outcomes.size()==2 and abs(float(plan.no_mutation_chance)-1.0)<0.0001,"gene forecast accounts for each parent's inherited pool")
	var stale_token:=str(plan.token);var bones_before:=state.wallet_count("bones");var pack_reed_before:=state.count("River Reed");var stock_reed_before:=int(state.shared_stockpile["River Reed"])
	state.shared_stockpile["River Reed"]+=1
	var stale:=state.breed_egg("ember","cinder",stale_token,NOW,Callable(self,"draw"))
	check(not stale.ok and state.wallet_count("bones")==bones_before and state.count("River Reed")==pack_reed_before and int(state.shared_stockpile["River Reed"])==stock_reed_before+1,"stale breeding review consumes no Bones or materials")
	state.shared_stockpile["River Reed"]-=1;plan=state.breeding_plan("ember","cinder",NOW)
	rolls=[0.99,0.0,0.75];roll_index=0
	var bred:=state.breed_egg("ember","cinder",str(plan.token),NOW,Callable(self,"draw"))
	check(bred.ok and str(bred.egg.genes)=="[\"shell\", \"adapt\"]" and bred.egg.species_id=="tyrannosaurus","breed confirmation freezes parent genes and the selected parent species")
	check(state.wallet_count("bones")==bones_before-1400 and state.count("River Reed")==pack_reed_before-2 and int(state.shared_stockpile.get("River Reed",0))==0,"breeding atomically spends Bones and draws River Reed from the shared stockpile then pack")
	check(state.creatures.ember.breeding_ready_at==NOW+NurseryCatalog.BREED_RECOVERY_MS and state.creatures.cinder.breeding_ready_at==NOW+NurseryCatalog.BREED_RECOVERY_MS,"both parents receive the six-hour recovery timestamp")
	var egg_id:=str(bred.egg.egg_id);var child_id:=str(bred.egg.child_id);var frozen_ready:=float(bred.egg.ready_at)
	check(NurseryCatalog.valid_egg_id(egg_id) and NurseryCatalog.valid_child_id(child_id),"Breed confirmation reserves UUID egg and child identities")
	check(state.egg_status(egg_id,NOW+1000).found and not state.egg_status(egg_id,NOW+1000).ready,"egg remains unavailable before its frozen hatch time")
	check(not state.breeding_plan("ember","tide",NOW+1000).ok and state.availability_reason("ember","mission",NOW+1000).find("Resting after breeding")>=0,"breeding recovery blocks more breeding and Expedition assignment")
	check(state.stamina_value(NOW-60000)==100 and state.effective_now(NOW-60000)==NOW+1000,"backwards clock cannot move the shared effective clock floor")
	state.shared_stockpile["River Reed"]=287;state.shared_stockpile["Flint"]=160
	var gated:=fresh_state();gated.frontier=50;gated.xp["Foraging"]=200
	check(not gated.nursery_upgrade_quote().ok,"Level 1 remains locked before campaign stage 51")
	gated.frontier=51;gated.xp["Foraging"]=150
	check(not gated.nursery_upgrade_quote().ok,"Level 1 remains locked below Foraging 5")
	check(state.nursery_upgrade_quote().ok and state.nursery_upgrade_quote().cost=={"level":1,"name":"Fern Nests","stage":51,"foraging":5,"bones":800,"materials":{"River Reed":30,"Flint":15}},"Level 1 matches its frozen stage, Foraging and material cost")
	var upgrade:=state.nursery_upgrade_quote();state.creature_wallet.bones-=1
	check(not state.upgrade_nursery(str(upgrade.token)).ok and state.nursery_level()==0 and float(state.nursery.eggs[0].ready_at)==frozen_ready,"stale Nursery upgrade changes neither wallet nor egg timing")
	state.creature_wallet.bones+=1;upgrade=state.nursery_upgrade_quote()
	var upgraded:=state.upgrade_nursery(str(upgrade.token))
	check(upgraded.ok and state.nursery_level()==1 and state.wallet_count("bones")==7800 and float(state.nursery.eggs[0].ready_at)==frozen_ready,"Level 1 purchase is atomic and leaves a queued egg's ready time unchanged")
	state.xp["Foraging"]=700
	check(state.nursery_upgrade_quote().cost=={"level":2,"name":"Sheltered Incubators","stage":151,"foraging":15,"bones":2200,"materials":{"River Reed":80,"Flint":45}},"Level 2 matches its frozen stage, Foraging and material cost")
	upgrade=state.nursery_upgrade_quote();upgraded=state.upgrade_nursery(str(upgrade.token))
	check(upgraded.ok and state.nursery_level()==2,"Level 2 purchases with the canonical gates and shared materials")
	state.xp["Foraging"]=1450
	check(state.nursery_upgrade_quote().cost=={"level":3,"name":"Ancient Grove Nursery","stage":351,"foraging":30,"bones":5500,"materials":{"River Reed":180,"Flint":100}},"Level 3 matches its frozen stage, Foraging and material cost")
	upgrade=state.nursery_upgrade_quote();upgraded=state.upgrade_nursery(str(upgrade.token))
	check(upgraded.ok and state.nursery_level()==3 and float(state.nursery.eggs[0].ready_at)==frozen_ready,"Level 3 purchase remains atomic and never retimes a queued egg")
	var m23_store:=NurserySave.new();var save_data:=m22_envelope(state);save_data.version=230;save_data.state=state.snapshot()
	check(NurserySave.valid(save_data),"schema-230 save validates egg, cooldown and shared stockpile")
	check(m23_store.write_save(save_data,SAVE_PATH),"schema-230 state saves through a verified temporary file")
	var reload_data:=m23_store.load_save(SAVE_PATH)
	check(NurserySave.valid(reload_data) and reload_data.state.nursery.eggs[0].child_id==child_id and reload_data.state.nursery.eggs[0].ready_at==frozen_ready,"reload preserves reserved child identity and exact incubation timestamp")
	check(m23_store.write_save(save_data,RELOAD_PATH),"separate-process Nursery fixture is ready")
	if failures.is_empty():print("[Primalbound World] M23 BREEDING PASS: %d checks"%checks)
	else:print("FAIL: M23 breeding")
	var kin:=fresh_state();var child:=CreatureRecordNormalizer.fresh_record("bred-00000000-0000-4000-8000-000000000001","tyrannosaurus","Named Hatchling","bred")
	child.parents=["ember","cinder"];child.generation=1;child.hatched_at=NOW;kin.creatures[child.id]=child;kin.nursery.total_hatched=1;kin._sync_legacy_mirrors()
	check(kin.relative_reason("ember",child.id).find("Parents")>=0,"parent and child are blocked even after the offspring is renamed")
	var sibling:=CreatureRecordNormalizer.fresh_record("bred-00000000-0000-4000-8000-000000000002","tyrannosaurus","Sibling","bred");sibling.parents=["ember","tide"];sibling.generation=1;sibling.hatched_at=NOW;kin.creatures[sibling.id]=sibling;kin.nursery.total_hatched=2;kin._sync_legacy_mirrors()
	check(kin.relative_reason(child.id,sibling.id).find("Siblings")>=0,"shared parents block siblings")
	var grandchild:=CreatureRecordNormalizer.fresh_record("bred-00000000-0000-4000-8000-000000000003","tyrannosaurus","Grandchild","bred");grandchild.parents=[child.id,"tide"];grandchild.generation=2;grandchild.hatched_at=NOW;kin.creatures[grandchild.id]=grandchild
	check(kin.relative_reason("ember",grandchild.id).find("grandparents")>=0,"grandparent and grandchild are blocked")
	check(kin.lineage_record(child.id).parents==["ember","cinder"] and child.id in kin.lineage_record("ember").offspring,"pedigree follows immutable IDs across display-name changes")
	if failures.is_empty():print("[Primalbound World] M23 LINEAGE PASS: %d checks"%checks)
	else:print("FAIL: M23 lineage")
	var mutation_state:=fresh_state();mutation_state.creatures.ember.mutations=["predator-instinct"];var mutation_plan:=mutation_state.breeding_plan("ember","cinder",NOW)
	check(abs(float(mutation_plan.mutation_outcomes[0].chance)-0.28)<0.0001 and abs(float(mutation_plan.no_mutation_chance)-0.72)<0.0001,"known parent mutations inherit at the canonical 28% total chance")
	mutation_state.creatures.ember.mutations=["prime-resonance"];mutation_plan=mutation_state.breeding_plan("ember","cinder",NOW)
	check(mutation_plan.mutation_outcomes.is_empty() and mutation_plan.no_mutation_chance==1.0,"Prime Resonance cannot pass from a non-Prime parent")
	mutation_state.creatures.ember.prime=true;mutation_plan=mutation_state.breeding_plan("ember","cinder",NOW)
	check(mutation_plan.mutation_outcomes.size()==1 and abs(float(mutation_plan.mutation_outcomes[0].chance)-0.28)<0.0001,"Prime Resonance becomes inheritable from a Prime parent")
	mutation_state.creatures.ember.mutations=["predator-instinct"];mutation_state.creatures.ember.prime=false;mutation_plan=mutation_state.breeding_plan("ember","cinder",NOW)
	rolls=[0.2,0.4,0.9,0.1,0.0];roll_index=0;var mutation_egg:=mutation_state.breed_egg("ember","cinder",str(mutation_plan.token),NOW,Callable(self,"draw"))
	check(mutation_egg.ok and mutation_egg.egg.inherited_mutations==["predator-instinct"],"deterministic RNG fixture freezes a compatible inherited mutation")
	var mutation_values:=NurseryCatalog.mutation_multiplier(["predator-instinct","iron-hide"])
	check(abs(float(mutation_values.attack)-1.13)<0.0001 and abs(float(mutation_values.health)-1.16)<0.0001,"inherited mutation stat effects are applied once per distinct mutation")
	if failures.is_empty():print("[Primalbound World] M23 LINEAGE PASS: mutation inheritance / %d checks"%checks)
	else:print("FAIL: M23 mutation")
	if failures.is_empty():print("[Primalbound World] M23 CLOCK PASS: backwards clock and frozen duration / %d checks"%checks)
	else:print("FAIL: M23 clock")
	if failures.is_empty():print("[Primalbound World] M23 PERSISTENCE PASS: %d checks"%checks)
	else:print("FAIL: M23 persistence")
	get_tree().quit(1 if not failures.is_empty() else 0)
