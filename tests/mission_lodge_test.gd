extends Node
var failures:Array[String]=[]
var checks:=0
const NOW:=1800000000000.0
func check(ok:bool,message:String)->void:
 checks+=1
 if not ok:failures.append(message);push_error("FAIL: "+message)
func fixture()->MissionLodgeState:
 var s:=MissionLodgeState.new();s.unlocked_companions=["ember","cinder","tide"];s.frontier=10000;s.companion_xp={"ember":0,"cinder":0,"tide":0};s.map_visits=[0,1,2];s.map_landmarks=[0,1,2];s.map_dungeons=[0];s.visited=[0,1,2];s.landmarks=[0,1,2];s.dungeon_claims=[0]
 return s
func envelope(s:WorldResourcesState,version:int=210)->Dictionary:
 return {"version":version,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":s.snapshot()}
func dispatch(s:MissionLodgeState,ids:Array=["cinder","tide"])->Dictionary:
 var q:=s.quote_mission("fernwood",ids,NOW)
 return s.dispatch_mission("fernwood",ids,q.get("token",""),NOW)
func _ready()->void:
 var old:=WorldResourcesState.new();old.frontier=100;old.set_companion_summoned(true)
 var original:=envelope(old,202);var legacy:=WorldResourcesSave.new();var source:="user://m21_import_source.json"
 check(legacy.write_save(original,source),"schema 202 fixture")
 var bytes:=FileAccess.get_file_as_bytes(source)
 var migrated:=MissionLodgeSave.migrate_m20_2(legacy.load_save(source))
 check(MissionLodgeSave.valid(migrated),"schema 210 migration")
 check(bytes==FileAccess.get_file_as_bytes(source),"source save bytes unchanged")
 var stripped:Dictionary=migrated.state.duplicate(true);stripped.erase("creature_wallet");stripped.erase("mission_lodge")
 check(MissionLodgeState.same(stripped,original.state),"all inherited state preserved")
 var s:=fixture()
 for kind in MissionLodgeCatalog.WALLET_CAPS:
  check(s.wallet_count(kind)==0,"zero wallet "+kind)
  check(s.add_wallet(kind,MissionLodgeCatalog.WALLET_CAPS[kind]),"wallet cap accepted "+kind)
  check(not s.add_wallet(kind,1) and not s.add_wallet(kind,-1),"wallet overflow/negative rejected "+kind)
 s=fixture()
 var expected_cargo:Array=[{"Mosswood Fibre":6,"River Reed":2},{"Flint":4},{"Mosswood":4,"Mosswood Fibre":6,"Flint":4},{"Mosswood Fibre":6,"Flint":6,"Ash Ore":2},{"River Reed":8,"Ancient Fragment":1},{"Flint":24,"Ash Ore":12,"Ancient Fragment":2},{"Ash Ore":10,"River Reed":4,"Ancient Fragment":2},{"Ash Ore":16,"River Reed":10,"Ancient Fragment":4}]
 var expected_tags:Array=[["Support","Forager","Scout"],["Tank","Brawler","Guardian"],["Defender","Guardian","Support"],["Hunter","Ambusher","Scout"],["Scout","Support","Hunter"],["Guardian","Tank","Brawler"],["Defender","Ambusher","Striker"],["Apex","Hunter","Guardian"]]
 for i in range(8):
  var r:=MissionLodgeCatalog.route(MissionLodgeCatalog.IDS[i])
  check(r.reward.cargo==expected_cargo[i] and r.tags==expected_tags[i],"frozen cargo and final role tags "+r.id)
 for level in [1,4,5,9,10,14,15,19,20]:
  s.companion_xp.tide=CompanionCatalog.xp_floor(level)
  check(s.quote_mission("fernwood",["tide"]).bonus.growth==int(floor(level/5.0))*5,"growth step %d"%level)
 s=fixture()
 for pair in [[0,1],[4,1],[5,2],[19,2],[20,3]]:
  s.mission_lodge.completed_total=pair[0];check(s.mission_slots()==pair[1],"slot threshold")
 for r in MissionLodgeCatalog.all_routes():
  s.frontier=r.frontier;s.mission_lodge.completed_total=r.completed
  check(MissionLodgeCatalog.route_unlocked(s,r.id),"route opens "+r.id)
  s.frontier=r.frontier-1;check(not MissionLodgeCatalog.route_unlocked(s,r.id),"frontier gate "+r.id)
  if r.completed>0:
   s.frontier=r.frontier;s.mission_lodge.completed_total=r.completed-1;check(not MissionLodgeCatalog.route_unlocked(s,r.id),"completion gate "+r.id)
  check(r.duration_seconds==[900,1800,3600,7200,14400,28800,14400,28800][MissionLodgeCatalog.IDS.find(r.id)],"duration "+r.id)
  check(r.reward.bones==[40,120,240,600,1200,2800,3600,8000][MissionLodgeCatalog.IDS.find(r.id)],"Bones "+r.id)
 s=fixture()
 check(not s.quote_mission("fernwood",["ember"]).ok,"active rejected")
 check(not s.quote_mission("fernwood",["tide","tide"]).ok,"duplicate rejected")
 check(not s.quote_mission("fernwood",["unknown"]).ok,"unknown rejected")
 var q:=s.quote_mission("fernwood",["tide"])
 check(not s.dispatch_mission("fernwood",["tide"],q.token,NAN).ok,"invalid dispatch clock")
 s.companion_xp.tide=CompanionCatalog.MAX_XP
 check(not s.dispatch_mission("fernwood",["tide"],q.token,NOW).ok,"growth stales review")
 s.active_companion="cinder";s.companion_xp.ember=CompanionCatalog.MAX_XP
 s.mission_lodge.route_completions.fernwood=30;s.mission_lodge.completed_total=30
 q=s.quote_mission("fernwood",["ember","tide"])
 check(q.bonus.total==55 and s.quote_mission("fernwood",["tide"]).bonus.total==40,"maximum bonuses 55 and 40")
 for pair in [[0,0],[4,0],[5,5],[14,5],[15,10],[29,10],[30,15]]:
  s.mission_lodge.route_completions.fernwood=pair[0];check(s.mission_mastery("fernwood").bonus==pair[1],"mastery boundaries")
 s=fixture();var result:=dispatch(s);check(result.ok,"dispatch")
 var job:Dictionary=result.job
 check(s.mission_away_ids().size()==2,"Away reserves crew")
 s.mission_lodge.completed_total=5
 check(not s.quote_mission("fernwood",["tide"]).ok,"crew cannot occupy second job")
 s.select_companion("tide");check(s.active_companion=="ember","Away cannot become active")
 check(not s.recall_mission(job.id,"stale",NOW).ok,"recall token")
 check(not s.collect_mission(job.id,NOW).ok,"early collection")
 var frozen:Dictionary=job.reward_snapshot.duplicate(true)
 var catalog:=MissionLodgeCatalog.base_reward("fernwood");catalog.bones=999999;catalog.cargo.clear()
 s.companion_xp.tide=CompanionCatalog.MAX_XP
 check(s.mission_job(job.id).reward_snapshot==frozen,"catalog copy and growth cannot mutate dispatched terms")
 s.effective_now(job.ready_at)
 check(s.effective_now(NOW)==job.ready_at,"backwards clock floor")
 check(not s.recall_mission(job.id,s.mission_job_token(job),NOW).ok,"Ready cannot recall under rollback")
 s.homesteads["0"].stock.clear();s.homesteads["0"].stock.Mosswood=s._record_stock_capacity(s.homesteads["0"]);s.inventory={"Mosswood":s.capacity()}
 var before:=s.snapshot()
 var failed_collect:=s.collect_mission(job.id,NOW);check(not failed_collect.ok and s.snapshot()==before,"failed collection fully atomic")
 s.homesteads["0"].stock.clear();s.homesteads["0"].stock.Mosswood=s._record_stock_capacity(s.homesteads["0"])-2;s.inventory={}
 s.activate_map(1,1);var elsewhere:=s.homestead_record(1)
 check(s.collect_mission(job.id,NOW).ok,"collect with overflow")
 check(s._record_stock_used(s.homesteads["0"])==400 and s.used()>0,"Mosswatch fills before pack")
 check(s.homestead_record(1)==elsewhere,"travelling map stock unchanged")
 check(s.wallet_count("bones")==frozen.bones and s.mission_lodge.route_completions.fernwood==1,"Bones and mastery once")
 before=s.snapshot();check(not s.collect_mission(job.id,NOW).ok and s.snapshot()==before,"duplicate collect rejected")
 s=fixture();job=dispatch(s).job
 check(s.recall_mission(job.id,s.mission_job_token(job),NOW).ok and s.wallet_count("bones")==0 and s.mission_lodge.completed_total==0,"early recall zero reward")
 s=fixture();job=dispatch(s).job
 var valid:=envelope(s);check(MissionLodgeSave.valid(valid),"valid mission envelope")
 for mutation in ["id","crew","edition","time","reward","bonus","next","active","unknown"]:
  var bad:=valid.duplicate(true);var j:Dictionary=bad.state.mission_lodge.jobs[0]
  match mutation:
   "id":bad.state.mission_lodge.jobs.append(j.duplicate(true))
   "crew":j.members=["cinder","cinder"]
   "edition":j.edition=2
   "time":j.ready_at=j.started_at-1
   "reward":j.reward_snapshot.cargo={"DNA":1}
   "bonus":j.bonus_snapshot.total=100
   "next":bad.state.mission_lodge.next_id=1
   "active":j.members=["ember"]
   "unknown":j.route_id="unknown"
  check(not MissionLodgeSave.valid(bad),"malformed save rejected "+mutation)
 var store:=MissionLodgeSave.new();var path:="user://m21_separate_process.json"
 check(store.write_save(valid,path),"separate process fixture")
 check(store.write_save(valid,path),"backup made")
 var f:=FileAccess.open(path,FileAccess.WRITE);f.store_string("{broken");f.close()
 check(not store.load_save(path).is_empty() and store.recovered_backup,"corrupt primary recovers backup")
 check(store.write_save(valid,path),"repaired primary")
 s.effective_now(job.ready_at);valid.state=s.snapshot()
 check(store.write_save(valid,"user://m21_ready_process.json"),"persist Ready floor before separate rollback process")
 print("[Primalbound World] M21 LODGE PASS: %d checks"%checks if failures.is_empty() else "FAIL: M21 state")
 get_tree().quit(0 if failures.is_empty() else 1)
