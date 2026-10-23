extends Node
var checks:=0
var failures:Array[String]=[]
var world:Node
const TEST_PATH:="user://m13_roundtrip_test.json"
func _ready()->void:
	process_mode=Node.PROCESS_MODE_ALWAYS
	var watchdog:=Timer.new();watchdog.wait_time=180;watchdog.one_shot=true;watchdog.process_mode=Node.PROCESS_MODE_ALWAYS;watchdog.timeout.connect(func():push_error("FAIL: M13 watchdog expired");get_tree().quit(1));add_child(watchdog);watchdog.start();call_deferred("run")
func check(ok:bool,message:String)->void:
	checks+=1
	if ok:print("  PASS: "+message)
	else:failures.append(message);push_error("FAIL: "+message)
func frames(n:int)->void:
	for _i in range(n):await get_tree().physics_frame
func clean(path:String)->void:
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix):DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
func funded()->FrontierTradeState:
	var s:=FrontierTradeState.new();s.coins=100000;s.bank={"Mosswood":1000,"Mosswood Fibre":500,"Flint":500};return s
func establish(s:FrontierTradeState,tier:int,region:int,resident:String="Rowan")->int:
	s.activate_map(tier,region);check(s.build(0,"home"),"build local home");check(s.build(1,"store"),"build local store");check(s.recruit(resident),"recruit local resident");return s.active_map_id()
func envelope(s:FrontierTradeState,tier:int=1,region:int=0)->Dictionary:
	s.activate_map(tier,region);s.visit_map(tier,region);return {"version":13,"tier":tier,"region":region,"dungeon":false,"health":100.0,"position":[-48.0,0.2,63.0],"state":s.snapshot()}
func unit_tests()->void:
	check(FrontierTradeCatalog.reputation_level(0)==1 and FrontierTradeCatalog.reputation_level(25)==2 and FrontierTradeCatalog.reputation_level(350)==5,"reputation thresholds")
	check(FrontierTradeCatalog.specialist_slots(25)==1 and FrontierTradeCatalog.route_limit(75)==2,"reputation unlocks specialists and routes")
	check(FrontierTradeCatalog.route_seconds(0,199)>FrontierTradeCatalog.route_seconds(0,1),"long-distance caravan takes longer")
	check(str(FrontierTradeCatalog.style_for_region(2).name)=="Reedwater","marsh/coast gets regional identity")
	check(str(FrontierTradeCatalog.style_for_region(1).name)=="Emberstone","stone/lava gets regional identity")
	var s:=funded();var source:=establish(s,1,0,"Rowan")
	check(s.reputation(source)>=25 and s.reputation_level(source)>=2,"building plus recruitment bootstraps trade reputation")
	check(s.specialist_slots(source)>=1,"source unlocked first specialist slot")
	s.village_stock["Mosswood"]=30;s.village_stock["Mosswood Fibre"]=20
	check(s.assign_specialist("Rowan","carpenter"),"assign carpenter specialist")
	s.tick_village(60.0)
	check(s.trade_crates(source)==1,"carpenter converts local wood/fibre into trade crate")
	check(int(s.village_stock.get("Mosswood",0))==27 and int(s.village_stock.get("Mosswood Fibre",0))==18,"specialist recipe consumes local inputs")
	var dest:=establish(s,2,2,"Mira")
	check(dest!=source and s.homestead_record(source).buildings.size()==2,"second settlement remains independent")
	s.activate_map(1,0);s.village_stock["Mosswood"]=40
	check(s.create_route(dest,"Mosswood",5),"create recurring raw-material route")
	s.tick_village(FrontierTradeCatalog.ROUTE_LOAD_SECONDS)
	check(str(s.trade_routes[0].phase)=="transit" and int(s.trade_routes[0].cargo)==5,"caravan physically takes cargo before travel")
	check(int(s.homestead_record(source).stock.get("Mosswood",0))==35,"source stock reduced at dispatch")
	var travel:=FrontierTradeCatalog.route_seconds(source,dest);s.tick_village(travel)
	check(str(s.trade_routes[0].phase)=="loading" and int(s.trade_routes[0].cargo)==0,"caravan arrives and returns to loading cycle")
	check(int(s.homestead_record(dest).stock.get("Mosswood",0))==5,"destination receives delivered material")
	check(s.reputation(source)>25 and s.reputation(dest)>20,"delivery grows settlement reputation")
	check(s.remove_route(0),"remove completed raw route before changing cargo type")
	check(s.create_route(dest,"Trade Crate",1),"create processed-goods route")
	var crates_at_dispatch:=s.trade_crates(source)
	s.tick_village(FrontierTradeCatalog.ROUTE_LOAD_SECONDS)
	check(int(s.trade_routes[0].cargo)==1 and s.trade_crates(source)==crates_at_dispatch-1,"trade crate leaves source on dispatch")
	var coins_before:=s.coins;s.tick_village(travel)
	check(s.coins==coins_before+5,"trade crate delivery awards expedition coins")
	check(s.reputation(dest)>=25,"trade crate delivery raises destination reputation")
	check(s.remove_route(0),"remove delivered trade-crate route before later production ticks")
	# River Reed is now a first-class local stock item and survives validation.
	s.activate_map(2,2);s.village_stock["River Reed"]=7
	var data:=envelope(s,2,2)
	check(FrontierTradeSave.valid(data),"M13 save accepts regional River Reed stock")
	# Herbalist chain after importing reeds.
	check(s.assign_specialist("Mira","herbalist"),"assign herbalist after destination reputation unlock")
	s.village_stock["Mosswood Fibre"]=10;s.tick_village(60.0)
	check(s.trade_crates(dest)>=1,"herbalist converts fibre/reed into trade crate")
	# Defence consumes only local stock plus crates.
	s.village_stock["Mosswood"]=100;s.village_stock["Flint"]=100
	var crates_before:=s.trade_crates(dest)
	check(s.upgrade_defense(),"upgrade local settlement defence")
	check(int(s.meta(dest).defense)==1 and s.defense_score(dest)>0,"defence level changes visible score")
	check(s.trade_crates(dest)==crates_before-1,"defence consumes local trade crate")
	check(s.threat_score(dest)>=0,"threat groundwork exposes nonnegative score")
	# Full destination keeps transit cargo instead of deleting it.
	s.activate_map(1,0);s.village_stock["Flint"]=20
	check(s.create_route(dest,"Flint",4),"create second raw route")
	var idx:=s.trade_routes.size()-1;s.tick_village(FrontierTradeCatalog.ROUTE_LOAD_SECONDS)
	s.activate_map(2,2);var cap:=s.stock_capacity();s.village_stock.clear();s.village_stock["Mosswood"]=cap;s.activate_map(1,0);s.tick_village(travel)
	check(str(s.trade_routes[idx].phase)=="transit" and int(s.trade_routes[idx].cargo)==4,"full destination holds caravan cargo safely")
	# Route cannot be deleted while cargo exists.
	check(not s.remove_route(idx),"in-transit route removal is rejected")
	# M12 migration keeps homesteads and creates metadata without mutating source.
	var old:=FrontierHomesteadState.new();old.coins=999;old.bank={"Mosswood":1000,"Mosswood Fibre":500,"Flint":500};old.build(0,"home");old.build(1,"store");old.recruit("Rowan")
	var m12:={"version":12,"tier":1,"region":0,"dungeon":false,"health":90.0,"position":[0.0,0.2,0.0],"state":old.snapshot()}
	check(FrontierHomesteadSave.valid(m12),"M12 migration fixture validates")
	var migrated:=FrontierTradeSave.migrate_m12(m12)
	check(FrontierTradeSave.valid(migrated),"M12 migrates into M13")
	check(migrated.state.homesteads==m12.state.homesteads and migrated.state.trade_routes.is_empty(),"migration preserves homestead network and starts with no routes")
	check(int(migrated.state.settlement_meta["0"].reputation)>0,"existing settlement investment becomes starting reputation")
	check(not m12.state.has("settlement_meta"),"migration does not mutate M12 source")
	clean(TEST_PATH);var store:=FrontierTradeSave.new();check(store.write_save(data,TEST_PATH),"atomic M13 save writes");var loaded:=store.load_save(TEST_PATH);check(loaded==data,"M13 JSON roundtrip exact")
	check(store.write_save(data,TEST_PATH),"second save creates backup");var broken:=FileAccess.open(TEST_PATH,FileAccess.WRITE);broken.store_string("{broken");broken.close();loaded=store.load_save(TEST_PATH);check(store.recovered_backup and loaded==data,"M13 corrupt primary recovers backup")
	check(store.write_save(data,TEST_PATH),"restore M13 checkpoint for reload test")
func wait_ready()->void:
	for _i in range(700):await frames(1);if world.ready_for_play and not world.transitioning:return
	check(false,"M13 world ready")
func runtime_tests()->void:
	get_tree().root.size=Vector2i(1280,720);world=load("res://scenes/frontier_trade.tscn").instantiate();add_child(world);await wait_ready()
	check(world.testing and world.fstate is FrontierTradeState,"M13 runtime uses frontier trade state")
	check(world.hud is FrontierTradeHUD,"M13 runtime uses trade HUD")
	var s:=world.fstate as FrontierTradeState
	world.player.global_position=HomesteadCatalog.BOARD+Vector3(0,.1,-2);world.companion.global_position=world.player.global_position+Vector3(2,0,0);world.camera_controller.setup(world.player);await frames(5)
	s.bank={"Mosswood":1000,"Mosswood Fibre":500,"Flint":500};check(world.village_action("build","home",0),"runtime build home")
	for _i in range(500):await frames(1);if not world.transitioning and not world.village_refresh_queued:break
	world.player.global_position=HomesteadCatalog.BOARD+Vector3(0,.1,-2);await frames(3);check(world.village_action("build","store",1),"runtime build store")
	for _i in range(500):await frames(1);if not world.transitioning and not world.village_refresh_queued:break
	world.hud.village_page="industry";world.hud.open_village();await frames(3);check(world.hud.modal.visible,"specialist/defence page opens")
	var identity:=false
	for label in world.zone_root.find_children("*","Label3D",true,false):
		if str(label.text).contains("REP") and str(label.text).contains("DEF"):identity=true
	check(identity,"regional identity/defence sign is present in world")
	world.hud.modal.hide();check(world.request_travel(2,2),"runtime travel to second regional identity")
	await wait_ready();await frames(5);check(str(FrontierTradeCatalog.style_for_map(s.active_map_id()).name)=="Reedwater","Delta map switches regional settlement identity")
	check(FrontierTradeSave.valid(world.snapshot()),"runtime M13 snapshot validates")
func run()->void:
	print("[Primalbound World] M13 frontier exchange regression");unit_tests();await runtime_tests();print("[Primalbound World] FRONTIER TRADE %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL",checks]);get_tree().quit(0 if failures.is_empty() else 1)
