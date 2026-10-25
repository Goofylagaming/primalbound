extends Node

const M30_TEST_PATH := "user://m30_1_test_m30_progress.json"
const M301_TEST_PATH := "user://m30_1_test_m30_1_progress.json"

var checks:=0
var failures:Array[String]=[]

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:
		failures.append(message)
		push_error("FAIL: "+message)

func clean(path:String)->void:
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))

func _ready()->void:
	clean(M301_TEST_PATH)
	clean(M30_TEST_PATH)
	var source_state:=M30State.new()
	source_state.coins=500
	source_state.frontier=1000
	source_state.facility_meta.levels.herbalist=1
	var source:Dictionary={"version":M30Save.M30_VERSION,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":source_state.snapshot()}
	var m30_store:=M30Save.new()
	check(M30Save.valid(source) and m30_store.write_save(source,M30_TEST_PATH),"verified M30 test source fixture is valid in an isolated path")
	var source_bytes:=FileAccess.get_file_as_bytes(M30_TEST_PATH)
	var store:=M301Save.new()
	var migrated:=store.load_save_with_m30_source(M301_TEST_PATH,M30_TEST_PATH)
	check(M301Save.valid(migrated) and store.migrated_legacy,"M30.1 migrates M30 into schema 301")
	check(FileAccess.get_file_as_bytes(M30_TEST_PATH)==source_bytes,"M30 test source remains byte-for-byte unchanged during migration")
	check(migrated.state.m301_meta==M301State.empty_herbal_meta(),"M30 migration initializes empty M30.1 plant and tonic records")

	var state:=M301State.new()
	state.coins=100000
	state.shared_stockpile={"River Reed":500,"Mosswood Fibre":500,"Ash Ore":100,"Ancient Fragment":100}
	state.facility_meta.levels.herbalist=1
	var quote:=state.plant_research_quote()
	check(bool(quote.ok) and int(quote.next_level)==1,"Plant Research Rank I is available at Herbalist Level I")
	var stale:=str(quote.token)
	state.coins+=1
	check(not bool(state.research_plants(stale).ok) and int(state.herbal_meta.plant_research)==0,"stale plant research reviews cannot spend or advance research")
	state.coins-=1
	quote=state.plant_research_quote()
	check(bool(state.research_plants(str(quote.token)).ok) and int(state.herbal_meta.plant_research)==1,"Plant Research Rank I consumes reviewed existing materials atomically")
	check(not bool(state.processed_tonic_quote(2,1).ok),"Refined tonics remain locked until both Hut Level II and research Rank II")

	state.facility_meta.levels.herbalist=2
	quote=state.plant_research_quote()
	check(bool(state.research_plants(str(quote.token)).ok) and int(state.herbal_meta.plant_research)==2,"Plant Research Rank II follows the physical facility level")
	var refined:=state.processed_tonic_quote(2,10)
	check(bool(refined.ok) and bool(state.craft_processed_tonics(2,10,str(refined.token)).ok) and int(state.herbal_meta.refined_tonics)==10,"Herbalist processes a reviewed batch of ten Refined Tonics")
	state.active_party=["ember"]
	state._sync_legacy_mirrors()
	state.creatures.ember.health=1
	var healed:=state.consume_processed_tonic(2)
	check(bool(healed.ok) and int(state.creatures.ember.health)>1 and int(state.herbal_meta.refined_tonics)==9,"Refined Tonic heals living companions and keeps stock persistent")

	state.facility_meta.levels.herbalist=3
	quote=state.plant_research_quote()
	check(bool(state.research_plants(str(quote.token)).ok) and int(state.herbal_meta.plant_research)==3,"Plant Research Rank III requires Herbalist Level III")
	var prime:=state.processed_tonic_quote(3,1)
	check(bool(prime.ok) and bool(state.craft_processed_tonics(3,1,str(prime.token)).ok) and int(state.herbal_meta.prime_tonics)==1,"Prime Tonic processing uses River Reed, fibre and existing fossil material")
	var saved:Dictionary={"version":M301Save.M301_VERSION,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}
	check(M301Save.valid(saved) and not M30Save.valid(saved),"M30.1 save validates its extension while the prior M30 validator rejects the new version")
	check(store.write_save(saved,M301_TEST_PATH),"M30.1 stores new plant progress in its isolated test path")
	check(FileAccess.get_file_as_bytes(M30_TEST_PATH)==source_bytes,"writing M30.1 progress never changes its M30 test source")
	check(state.plant_research_quote().get("reason","")=="Plant research is complete.","Plant research has a finite three-rank cap")
	print("[Primalbound World] M30.1 FACILITIES PASS: %d checks / safe migration, research, processed tonics and save isolation"%checks if failures.is_empty() else "FAIL: M30.1 facilities / %d failures"%failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)
