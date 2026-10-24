extends Node

var checks:=0
var failures:Array[String]=[]
var world:Node
const TEST_PATH:="user://m18_separate_process.json"

func check(ok:bool,message:String)->void:
 checks+=1
 if ok:print("  PASS: "+message)
 else:failures.append(message);push_error("FAIL: "+message)

func frames(n:int)->void:
 for _i in range(n):await get_tree().physics_frame

func tap(code:int)->void:
 for pressed in [true,false]:
  var event:=InputEventKey.new();event.keycode=code;event.physical_keycode=code;event.pressed=pressed
  get_tree().root.push_input(event,true)

func envelope(s:WorkshopState)->Dictionary:
 return {"version":18,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-61,0.3,36],"state":s.snapshot()}

func stock(s:WorkshopState,amount:int=200)->void:
 s.village_stock={"Mosswood":amount,"Flint":amount,"Mosswood Fibre":amount,"Ash Ore":amount,"River Reed":amount,"Ancient Fragment":20}

func unit_tests()->void:
 check(WorkshopCatalog.queue_capacity(1)==3 and WorkshopCatalog.queue_capacity(3)==10,"Workbench queue capacity scales 3 to 10")
 check(WorkshopCatalog.active_slots(1)==1 and WorkshopCatalog.active_slots(3)==2,"Level 3 unlocks two active production slots")
 check(WorkshopCatalog.speed(2)>WorkshopCatalog.speed(1) and WorkshopCatalog.speed(3)>WorkshopCatalog.speed(2),"Workbench upgrades increase production speed")
 check(WorkshopCatalog.MAX_BATCH==WorkshopCatalog.queue_capacity(3),"batch crafting never exceeds the Level 3 queue")
 var batch:=WorkshopState.new();batch.frontier=1001;stock(batch,100)
 var batch_cost:Dictionary=(GearCatalog.item("t01_dagger").cost as Dictionary).duplicate(true)
 var stock_before:Dictionary=batch.village_stock.duplicate(true)
 check(batch.queue_workshop_job("gear","t01_dagger",3) and batch.workshop_jobs().size()==3,"Level 1 accepts a three-order fill-queue batch")
 for material in batch_cost:check(int(stock_before[material])-int(batch.village_stock[material])==int(batch_cost[material])*3,"batch reserves recipe materials exactly three times: "+str(material))
 var batch_full:Dictionary=batch.snapshot()
 check(not batch.queue_workshop_job("gear","t01_dagger",1) and batch.snapshot()==batch_full,"batch cannot overfill a queue and rejection is atomic")
 batch.workshop().jobs=[];batch.workshop().level=2
 check(batch.queue_workshop_job("gear","t01_dagger",5) and batch.workshop_jobs().size()==5,"Level 2 accepts a five-order batch")
 batch.workshop().jobs=[];batch.workshop().level=3
 check(batch.queue_workshop_job("gear","t01_dagger",10) and batch.workshop_jobs().size()==10,"Level 3 accepts a ten-order batch")
 var s:=WorkshopState.new();s.frontier=1000;stock(s)
 var cost:Dictionary=(GearCatalog.item("t01_dagger").cost as Dictionary).duplicate(true)
 var before:Dictionary=s.village_stock.duplicate(true)
 var locked_snapshot:Dictionary=s.snapshot()
 check(not s.queue_workshop_job("gear","t01_dagger") and s.snapshot()==locked_snapshot,"tier-one gear cannot be queued before tier one is cleared")
 s.frontier=1001
 check(s.queue_workshop_job("gear","t01_dagger"),"gear recipe accepted as Workshop order")
 check(s.workshop_jobs().size()==1 and int(s.workshop_jobs()[0].id)==1,"accepted work order appears in queue")
 for item in cost:check(int(s.village_stock.get(item,0))==int(before.get(item,0))-int(cost[item]),"reserved material removed immediately: "+str(item))
 var after_reserve:Dictionary=s.village_stock.duplicate(true)
 var bad_before:Dictionary=s.snapshot()
 check(not s.queue_workshop_job("gear","t10_greatsword") and s.snapshot()==bad_before,"locked recipe rejection is atomic")
 var duration:float=float((s.workshop_jobs()[0] as Dictionary).duration)
 s.tick_workshops(duration-0.5)
 check(s.workshop_completed().is_empty() and float((s.workshop_jobs()[0] as Dictionary).progress)>0,"active job accumulates progress without early output")
 s.tick_workshops(1.0)
 check(s.workshop_jobs().is_empty() and s.workshop_completed().size()==1,"finished job moves to safe collection tray")
 check(s.village_stock==after_reserve,"completion does not spend reserved materials a second time")
 s.frontier=1000
 check(not s.collect_workshop(0) and s.workshop_completed().size()==1 and s.last_result.contains("Clear campaign stage 1000"),"completed gear stays locked if a saved work order predates its tier clear")
 s.frontier=1001
 s.gear={"scout_sword":GearCatalog.BAG_CAPACITY}
 var loadout:Dictionary={}
 for slot in GearCatalog.SLOTS:loadout[slot]=""
 s.loadout=loadout
 check(not s.collect_workshop(0) and s.workshop_completed().size()==1,"full gear bag leaves completed gear safely at Workbench")
 s.gear={};check(s.collect_workshop(0) and s.owned("t01_dagger")==1 and s.workshop_completed().is_empty(),"gear collection succeeds after space is available")
 stock(s);s.ammunition={"01_arrow":RangedCatalog.QUIVER_LIMIT};s.frontier=1001
 check(s.queue_workshop_job("ammo","01_arrow"),"ammunition can be queued")
 s.tick_workshops(WorkshopCatalog.job_seconds("ammo")+1.0)
 check(not s.collect_workshop(0) and s.workshop_completed().size()==1,"full ammunition stack safely blocks collection")
 s.ammunition.erase("01_arrow");check(s.collect_workshop(0) and int(s.ammunition.get("01_arrow",0))==30,"ammo collection fills matching quiver stack")
 stock(s);check(s.queue_workshop_job("dressing","dressing"),"Field Dressing can be queued")
 s.tick_workshops(WorkshopCatalog.job_seconds("dressing")+1.0)
 s.inventory={}
 check(s.collect_workshop(0) and s.count("Field Dressing")==1,"completed dressing collects into material pack")
 stock(s);s.frontier=1001
 for id in ["t01_dagger","t01_mace","t01_longsword"]:check(s.queue_workshop_job("gear",id),"Level 1 queue accepts order "+id)
 var full:Dictionary=s.snapshot();check(not s.queue_workshop_job("gear","t01_battleaxe") and s.snapshot()==full,"Level 1 fourth queued job is rejected atomically")
 # Clear work and verify upgrades using local resources.
 s.workshop().jobs=[];s.workshop().completed=[];stock(s,500);s.coins=10000
 check(s.upgrade_workbench() and s.workshop_level()==2 and s.workshop_capacity()==6,"Workbench upgrades to Level 2")
 stock(s,500);check(s.upgrade_workbench() and s.workshop_level()==3 and s.workshop_capacity()==10 and s.workshop_active_slots()==2,"Workbench upgrades to Level 3 dual production")
 stock(s,500)
 check(s.queue_workshop_job("gear","t01_dagger") and s.queue_workshop_job("gear","t01_mace"),"two jobs queued for Level 3 concurrency")
 s.tick_workshops(1.0)
 check(float((s.workshop_jobs()[0] as Dictionary).progress)>1.0 and float((s.workshop_jobs()[1] as Dictionary).progress)>1.0,"Level 3 advances two active jobs simultaneously at speed bonus")
 var map0_jobs:=s.workshop_jobs().size();check(s.activate_map(1,1),"switch to another homestead")
 check(s.workshop_level()==1 and s.workshop_jobs().is_empty(),"Workbench progression is independent per map")
 check(s.activate_map(1,0) and s.workshop_level()==3 and s.workshop_jobs().size()==map0_jobs,"returning restores original map Workshop queue")
 # M17 migration adds empty Level 1 Workshops without changing source bytes.
 var old:=MagicState.new();var m17:Dictionary={"version":17,"tier":1,"region":0,"dungeon":false,"health":88.0,"position":[-61,0.3,36],"state":old.snapshot()}
 check(MagicSave.valid(m17),"M17 migration fixture validates")
 var original:=m17.duplicate(true);var migrated:=WorkshopSave.migrate_m17(m17)
 check(m17==original,"M18 migration never mutates M17 source")
 check(WorkshopSave.valid(migrated) and migrated.version==18 and int(migrated.state.workshop_meta["0"].level)==1,"M17 converts to valid M18 Level 1 Workshop state")
 # Strict roundtrip with a real queued/reserved job.
 var persist:=WorkshopState.new();persist.frontier=1;persist.inventory={"Mosswood Fibre":2,"Mosswood":1};persist.workshop().level=2
 check(persist.queue_workshop_job("dressing","dressing"),"persistence fixture reserves dressing materials")
 persist.tick_workshops(4.0)
 var data:=envelope(persist);check(WorkshopSave.valid(data),"queued Workshop snapshot passes strict validator")
 var store:=WorkshopSave.new()
 for suffix in ["",".bak",".tmp"]:
  if FileAccess.file_exists(TEST_PATH+suffix):DirAccess.remove_absolute(ProjectSettings.globalize_path(TEST_PATH+suffix))
 check(store.write_save(data,TEST_PATH),"M18 atomic checkpoint writes queued work")
 var loaded:=store.load_save(TEST_PATH)
 check(WorkshopSave.valid(loaded) and float(loaded.state.workshop_meta["0"].jobs[0].progress)>0,"JSON roundtrip preserves active work progress")
 check(store.write_save(data,TEST_PATH),"second M18 write preserves backup")
 var file:=FileAccess.open(TEST_PATH,FileAccess.WRITE);file.store_string("{broken");file.close()
 loaded=store.load_save(TEST_PATH)
 check(store.recovered_backup and WorkshopSave.valid(loaded),"corrupt M18 primary recovers Workshop from backup")
 check(store.write_save(data,TEST_PATH),"M18 checkpoint retained for separate-process reload")

func run()->void:
 print("[Primalbound World] M18 Workshop regression")
 unit_tests()
 get_tree().root.size=Vector2i(1280,720)
 world=load("res://scenes/workshop.tscn").instantiate();add_child(world)
 for _i in range(900):
  await frames(1)
  if world.ready_for_play:break
 check(world.ready_for_play and world.testing,"M18 production scene boots with saves isolated")
 if world.ready_for_play:
  check(world.fstate is WorkshopState and world.hud is WorkshopHUD,"M18 uses Workshop state and physical-board HUD")
  check(world.companion is WorkshopCompanion and not world.companion_is_summoned(),"M18 companion starts dismissed instead of standing on the explorer")
  check(not world.companion.visible and world.companion.collision_layer==0 and world.companion.collision_mask==0,"dismissed companion is invisible and cannot block clicks or movement")
  tap(KEY_G);await frames(3)
  check(world.companion_is_summoned() and world.companion.visible and world.companion.collision_layer==4,"physical G summons the active companion and restores collision")
  var summon_distance:float=world.player.global_position.distance_to(world.companion.global_position)
  check(summon_distance>2.2 and summon_distance<3.5,"summoned companion appears off the explorer instead of on top of them")
  check((world.companion as WorkshopCompanion).follow_offset.z>=4.0 and (world.companion as WorkshopCompanion).follow_offset.x>=2.5,"summoned companion uses a wider trailing formation")
  tap(KEY_G);await frames(3)
  check(not world.companion_is_summoned() and not world._near_companion(),"second G dismisses companion and removes nearby interaction target")
  check(world.recall_companion() and world.companion_is_summoned() and world.fstate.companion_mode=="passive","X-style Recall also summons a dismissed companion in Passive mode")
  tap(KEY_G);await frames(3)
  check(not world.companion_is_summoned(),"companion can be dismissed again after Recall")
  check(is_instance_valid(world.hud.summon_button) and world.hud.summon_button.text=="SUMMON [G]","HUD exposes summon/dismiss control")
  check(is_instance_valid(world.workshop_board) and "WORKSHOP LV.1" in world.workshop_board.text,"physical Workbench job board displays Workshop state")
  var smith:FrontierPoint=null
  for point in world.points:
   if point.kind=="smith":smith=point;break
  check(is_instance_valid(smith),"physical town Outfitter remains Workshop interaction point")
  if is_instance_valid(smith):
   world.player.global_position=smith.global_position+Vector3(0,0.1,1.5);await frames(3)
   smith.interact(world.player);await frames(2)
   var s:=world.fstate as WorkshopState;s.frontier=1;stock(s)
   world.fstate.frontier=1001
   check(world.service_near("smith") and world.workshop_queue("gear","t01_dagger"),"physical Workbench accepts a work order after its gear tier is cleared")
   WorkshopArt.refresh(world.workshop_board,s)
   check("ACTIVE 1" in world.workshop_board.text,"in-world board immediately reflects active order")
   world.hud.open_workshop();await frames(2)
   check(world.hud.workshop_view and world.hud.modal.visible and not world.hud.workshop_job_rows.is_empty(),"Workshop queue opens as visible station UI")
   check(world.hud._order_batch_values()==[1,3],"Level 1 Workbench offers one-order and fill-queue batch choices")
   s.workshop().level=2
   check(world.hud._order_batch_values()==[1,5,6],"Level 2 Workbench offers 1, 5 and 6 order batches")
   s.workshop().level=3
   check(world.hud._order_batch_values()==[1,5,10],"Level 3 Workbench offers 1, 5 and 10 order batches")
   check(Rect2(Vector2.ZERO,Vector2(1280,720)).encloses(world.hud.modal.get_global_rect()),"Workshop interface fits 1280x720 viewport")
 world.free();await frames(2)
 print("[Primalbound World] WORKSHOP %s: %d checks completed"%["PASS" if failures.is_empty() else "FAIL",checks])
 get_tree().quit(0 if failures.is_empty() else 1)

func _ready()->void:call_deferred("run")
