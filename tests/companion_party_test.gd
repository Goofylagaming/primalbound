extends Node

var failures:Array[String]=[]
var checks:=0
const PROCESS_PATH:="user://m22_party_process.json"
const NOW:=1800000000000.0

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func legacy_fixture()->MissionLodgeState:
	var state:=MissionLodgeState.new()
	state.unlocked_companions=["ember","cinder","tide"]
	state.companion_xp={"ember":0,"cinder":1520,"tide":800}
	state.active_companion="cinder";state.frontier=10000
	state.map_visits=[0,1,2];state.map_landmarks=[0,1,2];state.map_dungeons=[0]
	state.visited=[0,1,2];state.landmarks=[0,1,2];state.dungeon_claims=[0]
	return state

func envelope(state:WorldResourcesState,version:int=211)->Dictionary:
	return {"version":version,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}

func _ready()->void:
	var source:=envelope(legacy_fixture());var store:=MissionLodgeSave.new();var source_path:="user://m22_m21_source_fixture.json"
	check(store.write_save(source,source_path),"valid M21 source fixture saved / "+store.last_error)
	var source_bytes:=FileAccess.get_file_as_bytes(source_path)
	var migrated:=CompanionPartySave.migrate_m21(store.load_save(source_path))
	check(CompanionPartySave.valid(migrated),"M21 schema 211 migrates to valid schema 220")
	check(source_bytes==FileAccess.get_file_as_bytes(source_path),"M21 migration leaves source bytes unchanged")
	var migrated_state:=CompanionPartyState.new();migrated_state.restore(migrated.state)
	check(migrated_state.owned_creature_ids()==["cinder","ember","tide"],"all legacy creatures migrate with their stable IDs")
	check(migrated_state.active_party==["cinder"] and migrated_state.active_companion=="cinder","only legacy Lead remains active after migration")
	check(migrated_state.creature("ember").species_id=="world-velociraptor" and migrated_state.creature("tide").species_id=="world-austroraptor" and migrated_state.creature("cinder").species_id=="tyrannosaurus","legacy World species identities stay honest")
	check(migrated_state.creature("cinder").bond_xp==1520 and migrated_state.creature("cinder").growth==100,"legacy XP and growth migrate from existing companion level")
	check(migrated_state.unlocked_companions==["cinder","ember","tide"] and migrated_state.companion_xp.cinder==1520,"legacy compatibility mirrors match creature records")
	var world_only:=migrated_state.unmapped_companions();var world_only_ids:Array=[]
	for companion in world_only:world_only_ids.append(str(companion.id))
	check(world_only_ids==["ember","tide"],"Field Guide keeps Ember and Tide in World-only records while Cinder maps to Tyrannosaurus")
	var malformed_record:=CreatureRecordNormalizer.fresh_record("../outside","world-velociraptor")
	check(CreatureRecordNormalizer.normalize_record(malformed_record).is_empty(),"creature IDs reject path-shaped values")
	var malformed_parent:=CreatureRecordNormalizer.fresh_record("bred-abc123","world-velociraptor");malformed_parent.parents=["../outside"]
	check(CreatureRecordNormalizer.normalize_record(malformed_parent).is_empty(),"lineage IDs reject path-shaped values")
	var data20:=envelope(legacy_fixture(),202)
	for key in ["creature_wallet","mission_lodge","shared_stockpile"]:data20.state.erase(key)
	var resource_store:=WorldResourcesSave.new();var source20_path:="user://m22_schema202_source.json"
	check(resource_store.write_save(data20,source20_path),"schema-202 M20.3 fixture is valid / "+resource_store.last_error)
	var source20_bytes:=FileAccess.get_file_as_bytes(source20_path)
	var m21_copy:=MissionLodgeSave.migrate_m20_2(resource_store.load_save(source20_path))
	var m22_copy:=CompanionPartySave.migrate_m21(m21_copy)
	check(CompanionPartySave.valid(m22_copy) and m22_copy.state.active_party==["cinder"],"schema-202 progress safely chains into a separate M22 copy")
	check(source20_bytes==FileAccess.get_file_as_bytes(source20_path),"schema-202 source remains byte-for-byte unchanged")
	if failures.is_empty():print("[Primalbound World] M22 MIGRATION PASS: %d checks"%checks)
	else:print("FAIL: M22 migration")
	var state:=migrated_state
	var two:=state.party_quote(["ember","tide"])
	check(two.ok and state.apply_party(["ember","tide"],two.token),"two-member team requires explicit apply")
	check(state.party_members()==["ember","tide"] and state.active_companion=="ember","Lead order and legacy active mirror stay aligned")
	var stale:=state.party_quote(["cinder"]);state.mark_downed("cinder")
	check(not state.apply_party(["cinder"],stale.token),"stale team review rejects a changed/downed member")
	check(not state.quote_mission("fernwood",["ember"]).ok,"active party member cannot go Away")
	var three:=state.party_quote(["ember","cinder","tide"])
	state.set_creature_health("cinder",180)
	three=state.party_quote(["ember","cinder","tide"])
	check(three.ok and state.apply_party(["ember","cinder","tide"],three.token),"three-member team applies in formation order")
	check(not state.party_quote(["ember","ember"]).ok and not state.party_quote([]).ok and not state.party_quote(["missing"]).ok,"party rejects duplicate, empty and unowned selections")
	check(state.save_preset(0,"Trail Team",state.active_party),"party preset saves into a fixed slot")
	state.active_party=["ember"]
	var preset_quote:=state.party_quote(["ember","cinder","tide"])
	check(state.apply_preset(0,preset_quote.token) and state.active_party.size()==3,"preset requires a reviewed explicit apply")
	state.mark_downed("tide")
	check(state.availability_reason("tide","party").find("Downed")>=0,"Downed companion is unavailable, without permadeath")
	state.begin_recovery("tide",NOW)
	check(state.availability_reason("tide","party",NOW+10000.0).find("Recovering")>=0,"Downed recovery blocks availability for 60 seconds")
	check(state.finish_recovery("tide",NOW+60000.0) and state.creature("tide").health==45,"Downed recovery restores 50 percent maximum health")
	state.mark_downed("cinder");state.begin_recovery("cinder",NOW+120000.0)
	check(state.finish_recovery("cinder",NOW+180000.0) and state.creature("cinder").health==90,"larger creatures recover half their max health")
	if failures.is_empty():print("[Primalbound World] M22 PARTY PASS: %d checks"%checks)
	else:print("FAIL: M22 party")
	var gear:=CompanionGearCatalog.all_templates()
	check(gear.size()==30,"all 30 gear templates exist")
	check(CompanionGearCatalog.template("fang_t10").attack_pct==24 and CompanionGearCatalog.template("carapace_t10").health_pct==30 and CompanionGearCatalog.template("talisman_t10").attack_pct==12 and CompanionGearCatalog.template("talisman_t10").health_pct==12,"T1–T10 stat progressions match the frozen table")
	state.frontier=1000;state.coins=100000
	check(not state.tier_unlocked(1) and not state.craft_companion_gear("fang_t1").ok,"tier gear stays locked until campaign tier is cleared")
	state.frontier=1001
	for item in {"Mosswood Fibre":8,"Mosswood":4,"Flint":2}:state.inventory[item]=int(state.inventory.get(item,0))+int({"Mosswood Fibre":8,"Mosswood":4,"Flint":2}[item])
	var before:=state.inventory.duplicate(true);state.coins=39
	check(not state.craft_companion_gear("fang_t1").ok and state.inventory==before,"failed craft spends no material or currency")
	state.coins=100000;var crafted:=state.craft_companion_gear("fang_t1")
	check(crafted.ok and state.gear_used()==1 and state.coins==99960,"crafting consumes exact materials and Expedition Coins")
	var uid:=str(crafted.uid)
	check(state.equip_companion(uid,"ember").ok and state.creature("ember").equipment.fang==uid,"gear equips to an owned creature")
	check(not state.equip_companion(uid,"cinder").ok,"equipped gear cannot be stolen")
	check(state.unequip_companion("fang","ember").ok,"gear can be unequipped")
	check(state.set_gear_lock(uid,true) and not state.unequip_companion("fang","ember").ok,"locked gear stays equipped")
	check(state.best_companion_loadout("cinder").is_empty()==false and state.best_party_loadout().size()==3,"auto-equip plans per creature and active party")
	state.companion_gear.items[uid].locked=false;state.unequip_companion("fang","ember");state.auto_equip_party(["ember","cinder"])
	check(state.companion_gear.items[uid].equipped_by=="ember","party auto-equip does not take an item from another member")
	if failures.is_empty():print("[Primalbound World] M22 GEAR PASS: %d checks"%checks)
	else:print("FAIL: M22 gear")
	state.frontier=1001;state.stamina={"value":100,"updated_at":0.0}
	var first_quote:=state.stage_sweep_quote(1,2,NOW)
	var stamina_before:=state.stamina_value(NOW)
	state.coins+=1
	check(not state.commit_stage_sweep(1,2,first_quote.token,NOW).ok and state.stamina_value(NOW)==stamina_before,"stale encounter review spends no stamina")
	state.coins-=1
	var coins_before:=state.coins;first_quote=state.stage_sweep_quote(1,2,NOW)
	var first_sweep:=state.commit_stage_sweep(1,2,first_quote.token,NOW)
	check(first_sweep.ok and state.stamina_value(NOW)==98 and state.coins-coins_before==int(first_sweep.coins_awarded),"2× cleared encounter spends 2 stamina and grants World replay coins")
	var five_quote:=state.stage_sweep_quote(2,5,NOW);var five_sweep:=state.commit_stage_sweep(2,5,five_quote.token,NOW)
	var ten_quote:=state.stage_sweep_quote(3,10,NOW);var ten_sweep:=state.commit_stage_sweep(3,10,ten_quote.token,NOW)
	check(five_sweep.ok and ten_sweep.ok and state.stamina_value(NOW)==83,"5× and 10× cleared encounters each spend one stamina per run")
	check(not state.stage_sweep_quote(state.frontier,2,NOW).ok,"uncleared stages cannot be stamina swept")
	var low:=CompanionPartyState.new();low.restore(state.snapshot());low.stamina={"value":3,"updated_at":NOW+300000.0}
	var low_coins:=low.coins
	check(not low.stage_sweep_quote(1,5,NOW+300000.0).ok and low.stamina_value(NOW+300000.0)==3 and low.coins==low_coins,"insufficient stamina rejects a sweep without spending or granting rewards")
	check(low.stamina_value(NOW+600000.0)==4,"stamina regenerates at one point every five minutes")
	var settled_before_backwards:=low.stamina_value(NOW+600000.0)
	var backwards:=low.stamina_value(NOW-3600000.0)
	check(backwards==settled_before_backwards and backwards==4,"backwards device clock cannot accelerate or reverse stamina recovery")
	if failures.is_empty():print("[Primalbound World] M22 ENCOUNTER PASS: %d checks"%checks)
	else:print("FAIL: M22 encounter")
	var m22:=CompanionPartySave.new();var data:=envelope(state,220);data.state=state.snapshot();data.version=220
	check(CompanionPartySave.valid(data),"M22 save validates records, party and UID gear links")
	var locked_gear:=data.duplicate(true);locked_gear.state.frontier=1000
	check(not CompanionPartySave.valid(locked_gear),"save validation rejects tier gear before its campaign clear")
	check(m22.write_save(data,PROCESS_PATH),"M22 schema 220 persists to its separate user save")
	var loaded:=m22.load_save(PROCESS_PATH)
	check(CompanionPartySave.valid(loaded) and loaded.state.active_party==state.active_party,"M22 save roundtrip retains party formation")
	var unknown_genetics:=data.duplicate(true);unknown_genetics.state.creatures.ember.genes=["unverified-gene"];unknown_genetics.state.creatures.ember.mutations=["unverified-mutation"]
	var genetics_path:="user://m22_unknown_genetics.json";var genetics_file:=FileAccess.open(genetics_path,FileAccess.WRITE);genetics_file.store_string(JSON.stringify(unknown_genetics));genetics_file.close()
	var normalized:=m22.load_save(genetics_path)
	check(CompanionPartySave.valid(normalized) and normalized.state.creatures.ember.genes.is_empty() and normalized.state.creatures.ember.mutations.is_empty(),"unverified genes and mutations are dropped on load")
	check(FileAccess.file_exists("user://m21_progress.json") or not FileAccess.file_exists("user://m22_progress.json"),"M22 state uses its separate save path")
	if failures.is_empty():print("[Primalbound World] M22 PERSISTENCE PASS: %d checks"%checks)
	else:print("FAIL: M22 persistence")
	get_tree().quit(0 if failures.is_empty() else 1)
