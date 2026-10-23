extends Node

var checks := 0
var failures: Array[String] = []
var world: Node
const TEST_PATH := "user://m12_roundtrip_test.json"

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	var watchdog := Timer.new(); watchdog.wait_time = 150; watchdog.one_shot = true; watchdog.process_mode = Node.PROCESS_MODE_ALWAYS
	watchdog.timeout.connect(func(): push_error("FAIL: M12 watchdog expired"); get_tree().quit(1))
	add_child(watchdog); watchdog.start(); call_deferred("run")

func check(ok: bool, message: String) -> void:
	checks += 1
	if ok: print("  PASS: " + message)
	else: failures.append(message); push_error("FAIL: " + message)

func frames(n: int) -> void:
	for _i in range(n): await get_tree().physics_frame

func clean(path: String) -> void:
	for suffix in ["", ".bak", ".tmp"]:
		if FileAccess.file_exists(path + suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(path + suffix))

func envelope(s: FrontierHomesteadState, tier: int = 1, region: int = 0) -> Dictionary:
	s.activate_map(tier, region)
	s.visit_map(tier, region)
	return {"version":12,"tier":tier,"region":region,"dungeon":false,"health":100.0,"position":[-48.0,0.2,63.0],"state":s.snapshot()}

func funded() -> FrontierHomesteadState:
	var s := FrontierHomesteadState.new()
	s.coins = 100000
	s.bank = {"Mosswood":1000,"Mosswood Fibre":500,"Flint":500}
	return s

func build_worker_map(s: FrontierHomesteadState, tier: int, region: int, job: String, resident: String = "Rowan") -> void:
	s.activate_map(tier, region)
	check(s.build(0,"home"),"build local house on %s" % FrontierHomesteadCatalog.map_name(s.active_map_id()))
	var kind := str(HomesteadCatalog.JOBS[job].building)
	check(s.build(1,kind),"build local workplace on %s" % FrontierHomesteadCatalog.map_name(s.active_map_id()))
	check(s.recruit(resident),"recruit local resident on map %d" % s.active_map_id())
	check(s.assign_job(resident,job),"assign local worker on map %d" % s.active_map_id())

func unit_tests() -> void:
	check(FrontierHomesteadCatalog.HOMESTEADS == 200,"catalog covers all 200 maps")
	for tier in [1,2,5,10]:
		for region in [0,7,19]:
			var id := ExpeditionCatalog.map_id(tier,region)
			check(FrontierHomesteadCatalog.tier_for_id(id)==tier and FrontierHomesteadCatalog.region_for_id(id)==region,"map id roundtrip %d/%d" % [tier,region])
	check(FrontierHomesteadCatalog.production_multiplier(0)==1,"Tier 1 has baseline worker output")
	check(FrontierHomesteadCatalog.production_multiplier(60)==2,"Tier 4 doubles worker output")
	check(FrontierHomesteadCatalog.production_multiplier(180)==4,"Tier 10 quadruples worker output")
	check(FrontierHomesteadCatalog.regional_bonus_item(1)=="Ash Ore","Ashen map adds regional ore")
	check(FrontierHomesteadCatalog.regional_bonus_item(2)=="River Reed","Delta map adds regional reeds")

	var s := funded()
	check(s.active_map_id()==0 and s.homesteads.size()==1,"new expedition starts with only Mosswatch homestead record")
	check(s.village_stock==HomesteadCatalog.STARTER_STOCK,"Mosswatch retains starter stock")
	check(s.build(0,"home"),"Mosswatch house built independently")
	check(s.upgrade_building(0),"Mosswatch house upgrade retained")
	var mosswatch_stock := s.village_stock.duplicate(true)
	check(s.activate_map(2,3),"activate another expedition map")
	check(s.active_map_id()==23 and s.buildings.is_empty() and s.villagers.is_empty() and s.village_stock.is_empty(),"new map starts with separate empty settlement")
	check(s.build(0,"home"),"second map can build its own house")
	check(int(s.building_at(0).level)==1,"second map house has independent level")
	s.village_stock["Flint"] = 17
	check(s.activate_map(1,0),"return to Mosswatch state")
	check(int(s.building_at(0).level)==2 and s.village_stock==mosswatch_stock,"Mosswatch buildings and stock survive map switching")
	check(s.activate_map(2,3) and int(s.building_at(0).level)==1 and int(s.village_stock.Flint)==17,"second homestead keeps separate house and stock")
	check(s.homestead_ids()==[0,23],"sparse network records only visited homesteads")

	s = funded()
	build_worker_map(s,1,0,"logging","Rowan")
	var map0_before := s.homestead_record(0)
	build_worker_map(s,2,2,"foraging","Mira")
	var map22_before := s.homestead_record(22)
	s.tick_village(30.0)
	var map0_after := s.homestead_record(0)
	var map22_after := s.homestead_record(22)
	check(int(map0_after.stock.get("Mosswood",0))==int(map0_before.stock.get("Mosswood",0))+2,"inactive Mosswatch logger keeps producing")
	check(int(map22_after.stock.get("Mosswood Fibre",0))>=int(map22_before.stock.get("Mosswood Fibre",0))+3,"active Delta forager produces base fibre")
	check(int(map22_after.stock.get("River Reed",0))==int(map22_before.stock.get("River Reed",0))+1,"Delta worker also gathers regional reeds")
	check(s.village_stock==map22_after.stock,"active settlement view stays bound after network production")
	check(s.total_residents()==2 and s.developed_homesteads()==2,"network totals include residents across maps")

	s = funded()
	build_worker_map(s,4,1,"quarrying","Edda")
	var id4 := s.active_map_id(); var before4 := s.homestead_record(id4)
	s.tick_village(30.0)
	var after4 := s.homestead_record(id4)
	check(int(after4.stock.get("Flint",0))==int(before4.stock.get("Flint",0))+4,"Tier 4 quarry worker gets 2x base output")
	check(int(after4.stock.get("Ash Ore",0))==int(before4.stock.get("Ash Ore",0))+1,"Tier 4 Ashen worker adds regional ore")
	check(s.map_summary(id4).yield.contains("2x"),"network summary exposes tier yield")

	s = funded(); s.activate_map(10,19)
	check(s.build(0,"home") and s.build(1,"garden") and s.recruit("Toren") and s.assign_job("Toren","foraging"),"Tier 10 independent village can be developed")
	var id10 := s.active_map_id(); var before10 := s.homestead_record(id10)
	s.tick_village(30.0); var after10 := s.homestead_record(id10)
	check(int(after10.stock.get("Mosswood Fibre",0))>=int(before10.stock.get("Mosswood Fibre",0))+12,"Tier 10 worker gets 4x base output")
	check(int(after10.stock.get("Ash Ore",0))>=int(before10.stock.get("Ash Ore",0))+2,"Tier 10 regional bonus scales")
	check(s.homestead_record(0).stock==HomesteadCatalog.STARTER_STOCK,"developing Tier 10 never spends Mosswatch starter stock")

	var data := envelope(s,10,19)
	check(FrontierHomesteadSave.valid(data),"multi-map M12 checkpoint validates")
	var bad := data.duplicate(true); bad.state.active_homestead=999
	check(not FrontierHomesteadSave.valid(bad),"save rejects invalid active homestead id")
	bad = data.duplicate(true); bad.state.homesteads["999"]={"buildings":[],"removed_plots":[],"villagers":{},"stock":{}}
	check(not FrontierHomesteadSave.valid(bad),"save rejects out-of-range homestead record")
	bad = data.duplicate(true); bad.state.homesteads[str(data.state.active_homestead)].stock={"Ghost Ore":1};bad.state.village_stock={"Ghost Ore":1}
	check(not FrontierHomesteadSave.valid(bad),"save rejects unknown local resource")
	bad = data.duplicate(true); bad.state.homesteads[str(data.state.active_homestead)].buildings[0].level=4;bad.state.buildings[0].level=4
	check(not FrontierHomesteadSave.valid(bad),"save rejects invalid remote building level")
	bad = data.duplicate(true); bad.state.village_stock={}
	check(not FrontierHomesteadSave.valid(bad),"save requires active settlement mirror to match network record")

	var legacy := SettlementState.new();legacy.coins=777;legacy.bank={"Mosswood":500,"Mosswood Fibre":500,"Flint":500};legacy.build(0,"home");legacy.build(1,"lumber");legacy.recruit("Rowan");legacy.assign_job("Rowan","logging");legacy.tick_village(7.5)
	legacy.visit_map(5,7)
	var legacy_data := {"version":11,"tier":5,"region":7,"dungeon":false,"health":88.0,"position":[0.0,0.2,0.0],"state":legacy.snapshot()}
	check(SettlementSave.valid(legacy_data),"M11 migration fixture validates")
	var migrated := FrontierHomesteadSave.migrate_m11(legacy_data)
	check(FrontierHomesteadSave.valid(migrated),"M11 migrates into M12 network")
	check(migrated.state.homesteads["0"].buildings.size()==2 and migrated.state.homesteads["0"].villagers.has("Rowan"),"old village is preserved at Mosswatch regardless of saved travel map")
	var current_id := ExpeditionCatalog.map_id(5,7)
	check(migrated.state.active_homestead==current_id and migrated.state.homesteads[str(current_id)].buildings.is_empty(),"saved remote map receives independent empty homestead")
	check(legacy_data.state.buildings.size()==2 and not legacy_data.state.has("homesteads"),"migration never mutates M11 source")

	clean(TEST_PATH)
	var store := FrontierHomesteadSave.new()
	check(store.write_save(data,TEST_PATH),"atomic M12 save writes")
	var loaded := store.load_save(TEST_PATH)
	check(loaded==data,"M12 JSON roundtrip preserves sparse homestead network exactly")
	check(store.write_save(data,TEST_PATH),"second M12 save preserves backup")
	var broken := FileAccess.open(TEST_PATH,FileAccess.WRITE);broken.store_string("{broken");broken.close()
	loaded=store.load_save(TEST_PATH)
	check(store.recovered_backup and loaded==data,"corrupt M12 primary recovers exact network backup")
	check(store.write_save(data,TEST_PATH),"M12 checkpoint restored for separate-process reload")

func wait_ready() -> void:
	for _i in range(600):
		await frames(1)
		if world.ready_for_play and not world.transitioning: return
	check(false,"M12 world became ready")

func runtime_tests() -> void:
	get_tree().root.size=Vector2i(1280,720)
	world=load("res://scenes/frontier_home.tscn").instantiate();add_child(world)
	await wait_ready()
	check(world.testing and world.fstate is FrontierHomesteadState,"M12 tests isolate personal progress")
	check(world.hud is FrontierHomesteadHUD,"M12 boots compact frontier homestead HUD")
	check(world.fstate.active_map_id()==0,"runtime starts bound to Mosswatch homestead")
	var board_count:=0
	for point in world.points:
		if point.kind=="village": board_count+=1
	check(board_count==1,"Mosswatch has one homestead board")
	var extra:=0
	for node in world.resources:
		if str(node.node_id).begins_with("homestead_"): extra+=1
	check(extra==FrontierHomesteadCatalog.extra_resource_count(1),"Tier 1 map receives frontier gathering nodes")

	var s:=world.fstate as FrontierHomesteadState
	s.bank={"Mosswood":1000,"Mosswood Fibre":500,"Flint":500}
	world.player.global_position=HomesteadCatalog.BOARD+Vector3(0,.1,-2);world.companion.global_position=world.player.global_position+Vector3(2,0,0);world.camera_controller.setup(world.player);await frames(5)
	check(world.village_near(),"local board interaction works on map zero")
	check(world.village_action("build","home",0),"runtime builds separate Mosswatch home")
	for _i in range(500):
		await frames(1)
		if not world.transitioning and not world.village_refresh_queued: break
	check(int(s.building_at(0).level)==1,"Mosswatch house survives geometry refresh")

	check(world.request_travel(2,3),"travel to independent Tier 2 map requested")
	await wait_ready();await frames(5)
	check(world.tier==2 and world.region==3 and s.active_map_id()==23,"travel activates map-local settlement record")
	board_count=0
	for point in world.points:
		if point.kind=="village": board_count+=1
	check(board_count==1,"Tier 2 map also has a homestead board")
	check(s.buildings.is_empty(),"Tier 2 map does not clone Mosswatch house")
	extra=0
	for node in world.resources:
		if str(node.node_id).begins_with("homestead_"): extra+=1
	check(extra==FrontierHomesteadCatalog.extra_resource_count(2),"Tier 2 map receives its own resource field")
	world.player.global_position=HomesteadCatalog.BOARD+Vector3(0,.1,-2);world.companion.global_position=world.player.global_position+Vector3(2,0,0);world.camera_controller.setup(world.player);await frames(5)
	check(world.village_action("build","home",0),"Tier 2 map builds separate house")
	for _i in range(500):
		await frames(1)
		if not world.transitioning and not world.village_refresh_queued: break
	check(s.homestead_record(0).buildings.size()==1 and s.homestead_record(23).buildings.size()==1,"both map houses persist independently")
	world.hud.village_page="network";world.hud.open_village();await frames(5)
	check(world.hud.modal.visible and world.hud.modal_content.find_children("*","Button",true,false).size()>=4,"homestead network is available in B menu")
	world.hud.modal.hide()

	check(world.request_travel(10,19),"travel to Tier 10 map requested")
	await wait_ready();await frames(5)
	check(s.active_map_id()==199 and world.village_near()==false,"Tier 10 map has independent active homestead before approaching board")
	board_count=0
	for point in world.points:
		if point.kind=="village": board_count+=1
	check(board_count==1,"Tier 10 map has its own homestead board")
	check(FrontierHomesteadCatalog.production_multiplier(s.active_map_id())==4,"Tier 10 local workforce advertises 4x output")
	check(s.homestead_record(0).buildings.size()==1 and s.homestead_record(23).buildings.size()==1,"far travel never loses earlier homesteads")

	var runtime_data: Dictionary=world.snapshot()
	check(FrontierHomesteadSave.valid(runtime_data),"runtime network snapshot passes strict validation")
	check(runtime_data.state.homesteads.has("0") and runtime_data.state.homesteads.has("23") and runtime_data.state.homesteads.has("199"),"snapshot records visited map homesteads separately")

func run() -> void:
	print("[Primalbound World] M12 frontier homestead network regression")
	unit_tests()
	await runtime_tests()
	print("[Primalbound World] FRONTIER HOME %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL",checks])
	get_tree().quit(0 if failures.is_empty() else 1)
