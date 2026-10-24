extends Node

var checks:=0
var failures:Array[String]=[]

func check(ok:bool,message:String)->void:
	checks+=1
	if ok:print("  PASS: "+message)
	else:failures.append(message);push_error("FAIL: "+message)

func clean(path:String)->void:
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix):DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))

func source_m26()->Dictionary:
	var state:=GrowthState.new()
	state.creature_wallet.bones=9876
	return {"version":GrowthSave.GROWTH_VERSION,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}

func run()->void:
	print("[Primalbound World] M28 profession state/save regression")
	var state:=ProfessionState.new()
	check(ProfessionCatalog.SKILLS==["Foraging","Woodcraft","Quarrying","Crafting","Combat","Fossil Excavation"],"M28 extends the existing skills with Fossil Excavation")
	state.xp["Foraging"]=2450
	state.xp["Fossil Excavation"]=2450
	check(state.level("Foraging")==50 and state.level("Fossil Excavation")==50,"all M28 skills preserve the existing XP curve and stop at level 50")
	state.award_xp("Fossil Excavation",200000)
	check(int(state.xp["Fossil Excavation"])==ProfessionState.PROFESSION_XP_CAP,"Fossil Excavation XP is capped safely")
	for item in [{"actions":49,"rank":0},{"actions":50,"rank":1},{"actions":249,"rank":1},{"actions":250,"rank":2},{"actions":999,"rank":2},{"actions":1000,"rank":3}]:
		state.profession_meta.actions["Foraging"]=int(item.actions)
		check(state.mastery_rank("Foraging")==int(item.rank),"mastery threshold %d yields rank %d"%[int(item.actions),int(item.rank)])
	state.profession_meta.actions["Foraging"]=50
	state.profession_meta.remainders["Foraging"]=0.0
	var gathered:=0
	for _i in range(10):gathered+=state.complete_gather("Foraging",1)
	check(gathered==11 and state.action_count("Foraging")==60 and is_zero_approx(float(state.profession_meta.remainders.Foraging)),"small gathering bonuses carry fractions until they grant an extra item")
	state.profession_meta.actions["Crafting"]=50
	state.profession_meta.remainders["Crafting"]=0.0
	var job:={"kind":"ammo","amount":10}
	var first:int=state.workshop_output_amount(job);state.workshop_output_collected(job,first)
	var second:int=state.workshop_output_amount(job);state.workshop_output_collected(job,second)
	check(first==10 and second==11 and state.action_count("Crafting")==52,"Workshop mastery counts collected output and preserves its fractional carry")
	check(state.action_count("Woodcraft")==0 and state.action_count("Quarrying")==0 and state.action_count("Fossil Excavation")==0,"unrelated worker production cannot increment a personal profession counter")
	check(ProfessionCatalog.site_for_map(1,"bones").key=="fossil_quarry" and ProfessionCatalog.site_for_map(3,"bones").key=="amber_bonebed" and ProfessionCatalog.site_for_map(6,"bones").key=="titan_graveyard","fossil sites progress by tier")
	check(ProfessionCatalog.site_for_map(2,"marsh").key=="advanced_reedbed" and ProfessionCatalog.site_for_map(2,"lava").key=="deep_ash_seam" and ProfessionCatalog.site_for_map(5,"rift").key=="relic_excavation","advanced field sites use their biome and tier gates")
	check(ProfessionCatalog.tool_id("Foraging")=="sickle" and ProfessionCatalog.tool_id("Woodcraft")=="axe" and ProfessionCatalog.tool_id("Quarrying")=="pickaxe" and ProfessionCatalog.tool_id("Fossil Excavation")=="fossil_brush","each field profession equips its matching non-durability tool")
	for id in ["fossil_quarry","amber_bonebed","titan_graveyard","advanced_reedbed","deep_ash_seam","relic_excavation"]:
		for index in range(3):check(WorldResourceCatalog.valid_node("m28_%s_%d"%[id,index],"1"),"M28 site node ID persists for "+id)

	var source_path:=ProjectSettings.globalize_path(GrowthSave.GROWTH_PATH)
	var target_path:=ProjectSettings.globalize_path(ProfessionSave.PROFESSION_PATH)
	clean(source_path);clean(target_path)
	var source:=source_m26()
	var source_store:=GrowthSave.new()
	check(GrowthSave.valid(source) and source_store.write_save(source,GrowthSave.GROWTH_PATH),"valid M27 baseline fixture is ready for safe migration")
	var original_source:=FileAccess.get_file_as_string(GrowthSave.GROWTH_PATH)
	var store:=ProfessionSave.new()
	var migrated:=store.load_save()
	check(ProfessionSave.valid(migrated) and int(migrated.version)==ProfessionSave.PROFESSION_VERSION and store.migrated_legacy,"M28 migrates valid prior progress into schema 280")
	check(FileAccess.get_file_as_string(GrowthSave.GROWTH_PATH)==original_source,"migration leaves the source save byte-for-byte unchanged")
	var invalid:=migrated.duplicate(true);invalid.state.profession_meta.actions.erase("Foraging")
	check(not ProfessionSave.valid(invalid),"strict M28 validation rejects malformed profession metadata")
	var persisted:=ProfessionState.new();persisted.restore(migrated.state)
	persisted.profession_meta.actions["Foraging"]=250
	persisted.profession_meta.actions["Crafting"]=50
	persisted.profession_meta.remainders["Foraging"]=0.75
	persisted.creature_wallet.bones=4321
	var final_data:=migrated.duplicate(true);final_data.state=persisted.snapshot()
	check(ProfessionSave.valid(final_data) and store.write_save(final_data),"schema-280 save writes atomically to the separate M28 path")
	check(FileAccess.get_file_as_string(GrowthSave.GROWTH_PATH)==original_source,"writing M28 progress still leaves the source save unchanged")
	print("[Primalbound World] M28 PROFESSION PASS: %d checks completed"%checks if failures.is_empty() else "FAIL: M28 profession state/save checks %d / %d"%[checks,failures.size()])
	get_tree().quit(0 if failures.is_empty() else 1)

func _ready()->void:call_deferred("run")
