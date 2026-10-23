extends Node
var checks:=0
var failures:Array[String]=[]
var world:Node
const TEST_PATH:="user://m14_roundtrip_test.json"
func _ready()->void:
	process_mode=Node.PROCESS_MODE_ALWAYS
	var watchdog:=Timer.new();watchdog.wait_time=180;watchdog.one_shot=true;watchdog.process_mode=Node.PROCESS_MODE_ALWAYS;watchdog.timeout.connect(func():push_error("FAIL: M14 watchdog expired");get_tree().quit(1));add_child(watchdog);watchdog.start();call_deferred("run")
func check(ok:bool,message:String)->void:
	checks+=1
	if ok:print("  PASS: "+message)
	else:failures.append(message);push_error("FAIL: "+message)
func frames(n:int)->void:
	for _i in range(n):await get_tree().physics_frame
func clean(path:String)->void:
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix):DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
func funded()->FrontierSiegeState:
	var s:=FrontierSiegeState.new();s.coins=100000;s.bank={"Mosswood":1000,"Mosswood Fibre":500,"Flint":300,"Ash Ore":100,"River Reed":100};s.frontier=200;return s
func establish(s:FrontierSiegeState,tier:int=1,region:int=0)->void:
	s.activate_map(tier,region);check(s.build(0,"home"),"build local home");check(s.build(1,"store"),"build local store")
func envelope(s:FrontierSiegeState,tier:int=1,region:int=0)->Dictionary:
	s.activate_map(tier,region);s.visit_map(tier,region);return {"version":14,"tier":tier,"region":region,"dungeon":false,"health":100.0,"position":[-48.0,0.2,63.0],"state":s.snapshot()}
func unit_tests()->void:
	check(FrontierSiegeCatalog.storage_price(1)==100 and FrontierSiegeCatalog.storage_price(5)==1500,"storage purchase prices")
	check(FrontierSiegeCatalog.raid_wave_size(0,0)>=3,"raid waves have attackers")
	var s:=funded();establish(s)
	check(s.stock_capacity()==1000,"level-one storehouse provides inherited capacity")
	var coins_before:=s.coins;check(s.buy_storage_upgrade(),"buy extra local stockpile capacity")
	check(s.stock_capacity()==1500 and s.storage_upgrade_level()==1,"purchased storage adds 500 without a plot")
	check(s.coins==coins_before-100,"storage purchase spends coins")
	for _i in range(4):check(s.buy_storage_upgrade(),"buy another storage expansion")
	check(s.stock_capacity()==3500 and s.storage_upgrade_level()==5,"five purchases add 2500 local capacity")
	check(not s.buy_storage_upgrade(),"storage purchase cap enforced")
	# Craft entirely from local stock, not the pack.
	s.inventory.clear();s.village_stock={"Mosswood Fibre":2,"Mosswood":1}
	var result:=s.craft("dressing")
	check(result.contains("Local stockpile"),"consumable crafting reports stockpile supply")
	check(s.count("Field Dressing")==1,"stockpile crafting creates carried dressing")
	check(int(s.village_stock.get("Mosswood Fibre",0))==0 and int(s.village_stock.get("Mosswood",0))==0,"stockpile ingredients consumed first")
	# Forge from stock + pack mix.
	var gear_before:=s.owned("bone_sword");s.village_stock={"Mosswood":5,"Flint":5,"Ash Ore":1};s.inventory["Mosswood Fibre"]=3;s.inventory["Ash Ore"]=2
	result=s.forge("bone_sword",false)
	check(result.contains("Local stockpile"),"equipment forge accepts stockpile plus pack")
	check(s.owned("bone_sword")==gear_before+1,"mixed-source forge creates equipment")
	check(int(s.village_stock.get("Mosswood",0))==0 and int(s.village_stock.get("Flint",0))==0,"forge draws local stock before pack")
	# Guards are local residents and incompatible with gather/specialist duty.
	s.village_stock={"Mosswood":100,"Mosswood Fibre":50,"Flint":50};check(s.build(2,"lumber"),"build guard reassignment workplace");check(s.recruit("Rowan"),"recruit guard candidate")
	check(s.assign_guard("Rowan",true),"assign settlement guard")
	check(s.guard_count()==1 and s.defense_score()>0,"guard increases defence score")
	check(s.assign_job("Rowan","logging"),"reassign guard to gathering")
	check(s.guard_count()==0,"gathering assignment removes guard duty")
	check(s.assign_guard("Rowan",true),"guard can be reassigned")
	check(s.assign_specialist("Rowan","carpenter"),"specialist assignment can replace guard duty")
	check(s.guard_count()==0,"specialist assignment removes guard duty")
	check(s.assign_guard("Rowan",true),"specialist can return to guard duty")
	check((s.meta().specialists as Dictionary).is_empty(),"guard duty removes specialist assignment")
	# Raid timer and outcomes are persistent domain state.
	var interval:=s.raid_interval();check(interval>=FrontierSiegeCatalog.RAID_MIN_SECONDS and interval<=FrontierSiegeCatalog.RAID_MAX_SECONDS,"raid interval is bounded")
	check(not s.advance_raid_clock(interval-1),"raid pressure not ready early")
	check(s.advance_raid_clock(1),"raid pressure becomes ready at threshold")
	var wins_before:=s.raid_wins();var rep_before:=s.reputation();s.record_raid_result(true,0)
	check(s.raid_wins()==wins_before+1 and s.raid_clock()==0,"raid victory recorded and timer reset")
	check(s.reputation()>rep_before,"raid victory grows local reputation")
	var stock_before:=s.stock_used();s.record_raid_result(false,4)
	check(s.raid_losses()==1,"raid loss recorded")
	check(s.stock_used()<=stock_before,"raid loss only steals local stock")
	# M13 migration adds supply/raid fields without changing old bytes.
	var old:=FrontierTradeState.new();old.coins=5000;old.bank={"Mosswood":1000,"Mosswood Fibre":500,"Flint":500};old.frontier=100;old.build(0,"home");old.build(1,"store");old.recruit("Rowan")
	var m13:={"version":13,"tier":1,"region":0,"dungeon":false,"health":90.0,"position":[0.0,0.2,0.0],"state":old.snapshot()}
	check(FrontierTradeSave.valid(m13),"M13 migration fixture validates")
	var migrated:=FrontierSiegeSave.migrate_m13(m13)
	check(FrontierSiegeSave.valid(migrated),"M13 migrates into M14")
	check(int(migrated.state.homesteads["0"].storage_bonus)==0,"M13 migration starts purchased storage at zero")
	check(migrated.state.siege_meta["0"].guards.is_empty(),"M13 migration invents no guards")
	check(not m13.state.homesteads["0"].has("storage_bonus"),"migration does not mutate M13 source")
	# Save validates high stock that genuinely fits purchased capacity.
	s.activate_map(1,0);s.village_stock.clear();s.village_stock["Mosswood"]=1200
	var data:=envelope(s)
	check(FrontierSiegeSave.valid(data),"M14 save accepts stock beyond old capacity when purchased expansion fits")
	clean(TEST_PATH);var store:=FrontierSiegeSave.new();check(store.write_save(data,TEST_PATH),"atomic M14 save writes");var loaded:=store.load_save(TEST_PATH);check(loaded==data,"M14 JSON roundtrip exact")
	check(store.write_save(data,TEST_PATH),"second M14 save creates backup");var broken:=FileAccess.open(TEST_PATH,FileAccess.WRITE);broken.store_string("{broken");broken.close();loaded=store.load_save(TEST_PATH);check(store.recovered_backup and loaded==data,"M14 corrupt primary recovers backup")
	check(store.write_save(data,TEST_PATH),"restore M14 checkpoint for reload test")
func wait_ready()->void:
	for _i in range(900):
		await frames(1)
		if world.ready_for_play and not world.transitioning:return
	check(false,"M14 world ready")
func runtime_tests()->void:
	get_tree().root.size=Vector2i(1280,720);world=load("res://scenes/frontier_siege.tscn").instantiate();add_child(world);await wait_ready()
	check(world.testing and world.fstate is FrontierSiegeState,"M14 runtime uses siege state")
	check(world.hud is FrontierSiegeHUD,"M14 runtime uses siege HUD")
	var s:=world.fstate as FrontierSiegeState;s.coins=100000;s.bank={"Mosswood":1000,"Mosswood Fibre":400,"Flint":400,"Ash Ore":100};s.frontier=200
	world.player.global_position=HomesteadCatalog.BOARD+Vector3(0,.1,-2);world.companion.global_position=world.player.global_position+Vector3(2,0,0);world.camera_controller.setup(world.player);await frames(4)
	check(world.village_action("build","home",0),"runtime build raid home")
	for _i in range(500):await frames(1);if not world.transitioning and not world.village_refresh_queued:break
	world.player.global_position=HomesteadCatalog.BOARD+Vector3(0,.1,-2);await frames(3);check(world.village_action("build","store",1),"runtime build raid store")
	for _i in range(500):await frames(1);if not world.transitioning and not world.village_refresh_queued:break
	world.player.global_position=HomesteadCatalog.BOARD+Vector3(0,.1,-2);await frames(3);check(world.storage_expand(),"runtime purchased storage button action")
	s.village_stock["Mosswood"]=100;s.village_stock["Mosswood Fibre"]=50;s.village_stock["Flint"]=50;check(world.village_action("recruit","Rowan"),"runtime recruit defender")
	for _i in range(500):await frames(1);if not world.transitioning and not world.village_refresh_queued:break
	world.player.global_position=HomesteadCatalog.BOARD+Vector3(0,.1,-2);await frames(3);check(world.guard_action("Rowan",true),"runtime assign guard")
	check(world.raid_start(true),"manual physical raid starts")
	check(world.raid_active and world.raid_enemies.size()==s.raid_wave_size(),"raid spawns physical attacker wave")
	var physical:=true
	for enemy in world.raid_enemies:physical=physical and is_instance_valid(enemy) and enemy is FrontierRaidEnemy and enemy.get_parent()==world.zone_root
	check(physical,"raid attackers exist in the world scene")
	for enemy in world.raid_enemies:
		if is_instance_valid(enemy) and not enemy.dead:enemy.take_damage(99999,false)
	await frames(5)
	check(not world.raid_active and s.raid_wins()>=1,"defeating physical wave completes raid victory")
	world.player.global_position=HomesteadCatalog.BOARD+Vector3(0,.1,-2);await frames(2);check(world.raid_start(true),"second raid can start after victory")
	for enemy in world.raid_enemies.duplicate():
		if world.raid_active and is_instance_valid(enemy) and not enemy.dead:world.raid_breach(enemy)
	await frames(3)
	check(not world.raid_active and s.raid_losses()>=1,"enough physical breaches cause raid loss")
	world.hud.village_page="defense";world.hud.open_village();await frames(2);check(world.hud.modal.visible,"defence management page opens")
	check(FrontierSiegeSave.valid(world.snapshot()),"runtime M14 snapshot validates")
func run()->void:
	print("[Primalbound World] M14 siege & supply regression");unit_tests();await runtime_tests();print("[Primalbound World] FRONTIER SIEGE %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL",checks]);get_tree().quit(0 if failures.is_empty() else 1)
