extends Node
var checks := 0
var failures: Array[String] = []
var world: Node
const TEST_PATH := "user://m6_roundtrip_test.json"

func _ready() -> void: call_deferred("run")
func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)
	elif checks < 50 or checks % 25 == 0: print("  PASS: " + message)
func frames(n: int) -> void:
	for i in range(n): await get_tree().physics_frame
func ready_world() -> bool:
	for i in range(1200):
		await frames(1)
		if world.ready_for_play and not world.transitioning: return true
	check(false,"world transition finished within bounded wait")
	return false
func gap(a: Vector3, b: Vector3) -> float: return Vector2(a.x-b.x,a.z-b.z).length()
func point(kind: String) -> FrontierPoint:
	for p in world.points:
		if p.kind==kind: return p
	return null
func place(p: Vector3) -> void:
	world.player.cancel_action()
	world.player.global_position=WorldNavigation.nearest(world.player,p)+Vector3(0,0.1,0)
	world.player.velocity=Vector3.ZERO
	world.companion.global_position=WorldNavigation.nearest(world.player,p+Vector3(2,0,1))+Vector3(0,0.1,0)
	world.companion.velocity=Vector3.ZERO
	world.hud.modal.hide(); world.hud.atlas_panel.hide()
	world.camera_controller.setup(world.player)
	await frames(8)
func walk(p: Vector3) -> bool:
	world.player.set_destination(p)
	for i in range(2000):
		await frames(1)
		if not world.player.is_moving(): break
	return gap(world.player.global_position,p)<1.6

func envelope(s: ExpeditionState, tier: int=1, region: int=0) -> Dictionary:
	return {"version":6,"tier":tier,"region":region,"dungeon":false,"state":s.snapshot(),"position":[-49,0.3,45],"health":100}

func unit_tests() -> void:
	var valid_catalog := true
	var total_bosses := 0
	var old_reward := 0
	for stage in range(1,10001):
		var e:=ExpeditionCatalog.encounter(stage)
		if int(e.tier)!=(stage-1)/1000+1 or int(e.biome)!=((stage-1)%1000)/50 or int(e.level)!=(stage-1)%50+1 or int(e.group)!=((stage-1)%50)/10 or e.hp<=0 or e.damage<=0 or e.coins<=0: valid_catalog=false
		if bool(e.boss): total_bosses+=1
		if (stage-1)%1000==0:
			if int(e.coins)<=old_reward: valid_catalog=false
			old_reward=int(e.coins)
	check(valid_catalog and total_bosses==1000,"10,000 complete encounters; 1,000 guardians; rising tier rewards")
	check(ExpeditionCatalog.encounter(0).is_empty() and ExpeditionCatalog.encounter(10001).is_empty(),"stage bounds rejected")
	var ids: Array[int]=[]
	var layouts: Dictionary={}
	for t in range(1,11):
		for b in range(20):
			ids.append(ExpeditionCatalog.map_id(t,b))
			layouts[str(ExpeditionCatalog.camps(t,b))]=true
	check(ids.size()==200 and ids[0]==0 and ids[-1]==199,"all 200 stable tier/biome identifiers")
	check(layouts.size()>40,"tier routes have multiple deterministic layouts, not just renamed maps")
	check(not ExpeditionCatalog.valid_map(0,0) and not ExpeditionCatalog.valid_map(11,0) and not ExpeditionCatalog.valid_map(1,20),"invalid tier and biome bounds rejected")
	var state:=ExpeditionState.new()
	var initial:=state.snapshot()
	check(not state.complete_stage(1001) and state.snapshot()==initial,"later tier exploration cannot skip campaign stages")
	state.visit_map(10,19)
	var coins:=state.coins
	var xp_before:=state.companion_xp.duplicate(true)
	check(state.discover_map(10,19) and state.coins==coins and state.companion_xp==xp_before and state.earned_tier()==1,"survey records high-tier landmark without coins, XP or ascension")
	initial=state.snapshot()
	check(not state.clear_map_dungeon(10,19) and state.snapshot()==initial,"unearned-tier dungeon reward rejected")
	for stage in range(1,10001): state.complete_stage(stage)
	check(state.frontier==10001 and state.earned_tier()==10 and state.objective().contains("COMPLETE"),"sequential domain progression completes all ten tiers")
	check(state.power_scale()>6 and state.attack_damage()>75,"earned tier ascension scales explorer attack")
	check(state.active_profile().damage>CompanionCatalog.attack_damage("ember",state.companion_xp.ember),"earned tier ascension scales active companion attack")
	for t in range(1,11):
		coins=state.coins
		state.claim_tier(t)
		check(state.coins==coins+1000*t,"completion cache for tier "+str(t))
	initial=state.snapshot()
	for t in range(1,11): state.claim_tier(t)
	check(state.snapshot()==initial,"all completion caches reject duplicate rewards")
	state.visit_map(2,0);state.visit_map(3,0)
	state.discover_map(2,0);state.discover_map(3,0)
	check(state.map_landmarks.has(20) and state.map_landmarks.has(40),"same biome in different tiers has independent discovery records")
	state.clear_map_dungeon(2,0);state.clear_map_dungeon(3,0)
	check(state.map_dungeons.has(20) and state.map_dungeons.has(40),"same dungeon in different tiers has independent first-clear records")
	check(ExpeditionSave.valid(envelope(state)),"full tier progression passes strict save schema")
	var old:=SanctuaryState.new()
	old.complete_stage(1)
	var m5: Dictionary={"version":5,"region":0,"dungeon":false,"state":old.snapshot(),"position":[-49,0.3,45],"health":73}
	var before:=m5.duplicate(true)
	var migrated:=ExpeditionSave.migrate_m5(m5)
	check(ExpeditionSave.valid(migrated) and migrated.state.frontier==2 and migrated.health==73 and migrated.tier==1,"M5 import preserves progression, health, companions and inventory")
	check(m5==before,"migration never mutates M5 source snapshot")
	check(ExpeditionSave.valid(JSON.parse_string(JSON.stringify(migrated))),"JSON float identifiers validate without truncating or losing visits")
	var invalids: Array=[]
	for pair in [["tier",0],["tier",11],["tier",1.5],["region",20],["version",5]]:
		var bad:=migrated.duplicate(true);bad[pair[0]]=pair[1];invalids.append(bad)
	var bad:=migrated.duplicate(true);bad.state.map_visits=[0,0];invalids.append(bad)
	bad=migrated.duplicate(true);bad.state.map_visits=[0,200];invalids.append(bad)
	bad=migrated.duplicate(true);bad.state.map_landmarks=[19];invalids.append(bad)
	bad=migrated.duplicate(true);bad.state.tier_claims=[1];invalids.append(bad)
	bad=migrated.duplicate(true);bad.state.frontier=10002;invalids.append(bad)
	bad=migrated.duplicate(true);bad.state.map_dungeons=[199];invalids.append(bad)
	bad=migrated.duplicate(true);bad.state.visited=[0,1];invalids.append(bad)
	bad=migrated.duplicate(true);bad.health=NAN;invalids.append(bad)
	bad=migrated.duplicate(true);bad.state.bank={"Flint":2001};invalids.append(bad)
	var rejected:=true
	for candidate in invalids:
		if ExpeditionSave.valid(candidate): rejected=false
	check(rejected,"invalid tiers, regions, duplicates, future rewards, orphan discoveries and corrupt data rejected")
	check(ExpeditionSave.EXPEDITION_PATH!=SanctuarySave.SAVE_PATH and ExpeditionSave.EXPEDITION_PATH!=FrontierSave.PATH,"M6 saves isolated from M4/M5")

func run() -> void:
	print("[Primalbound World] M6 all-tier map regression")
	unit_tests()
	get_tree().root.size=Vector2i(1280,720)
	world=load("res://scenes/expedition.tscn").instantiate();add_child(world)
	if not await ready_world(): get_tree().quit(1);return
	check(world.testing and world.fstate is ExpeditionState,"M6 boots without reading or writing personal saves")
	check(world.hud.atlas_tier.item_count==10 and world.hud.region_picker.item_count==20,"atlas provides all 10 tiers and all 20 biomes")
	check(world.hud.tabs.get_tab_count()==4 and world.companion.companion_id=="ember","Sanctuary roster and live companion retained")
	check(not world.request_travel(11,0) and not world.request_travel(1,20),"runtime invalid travel rejected")
	# Actually instantiate every map and query its actual baked navigation.
	for t in range(1,11):
		for b in range(20):
			world.tier=t
			await world._switch_zone(b,false,false)
			check(not world.transitioning and world.region==b and world.tier==t,"map instantiated T%d B%d" % [t,b])
			var nav_ok:=true
			var map: RID=world.get_world_3d().navigation_map
			for service in world.points:
				var path:=NavigationServer3D.map_get_path(map,world.player.global_position,WorldNavigation.nearest(world.player,service.global_position),true)
				if path.is_empty() or gap(path[-1],service.global_position)>2.6:
					print("UNREACHABLE ",t,"/",b," ",service.kind," ",service.global_position)
					nav_ok=false
			check(nav_ok,"all services, five routes, landmark and dungeon reachable T%d B%d" % [t,b])
			var spawn_ok:=true
			for camp in world.camps():
				if gap(WorldNavigation.nearest(world.player,camp+Vector3(6,0,-2)),camp+Vector3(6,0,-2))>1.2:spawn_ok=false
			check(spawn_ok,"enemy spawn sites walkable T%d B%d" % [t,b])
			world.hud.atlas_tier.select(t-1);world.hud._atlas_selection(b)
			check(not world.hud.atlas_travel.disabled and not world.hud.atlas_details.text.contains("NOT BUILT"),"atlas travel enabled T%d B%d" % [t,b])
	print("[Primalbound World] ALL 200 MAPS GENERATED AND NAVIGATION CHECKED")
	# Public atlas travel, genuine walking, companion follow and loading protection.
	check(world.request_travel(2,4),"atlas accepts later-tier survey travel")
	check(not world.request_travel(3,8),"second travel during transition rejected")
	if not await ready_world(): get_tree().quit(1);return
	check(world.tier==2 and world.region==4 and world.fstate.frontier==1,"survey travel changes tier/map without advancing campaign")
	check(await walk(world.camps()[0]),"player genuinely walks town-to-route on a Tier 2 map")
	await frames(70)
	check(gap(world.player.global_position,world.companion.global_position)<7,"companion follows on later-tier map")
	check(not world.begin_stage(0),"future campaign encounter remains locked during survey")
	await place(point("merchant").global_position+Vector3(0,0,1.7))
	point("merchant").interact(world.player)
	var coins: int=world.fstate.coins
	world.trade("Flint",1,true)
	check(world.fstate.coins==coins-6 and world.fstate.count("Flint")==1,"merchant transacts in non-original biome")
	await place(point("bank").global_position+Vector3(0,0,1.7));point("bank").interact(world.player)
	world.transfer("Flint",1,true)
	check(world.fstate.bank_used()==1,"shared bank deposits in Tier 2")
	# Walkable themed dungeons across all 20 biomes; locked-tier survey cannot loot.
	for b in range(20):
		world.tier=10
		await world._switch_zone(b,true,false)
		var nav_ok:=true
		for destination in [Vector3(-24,0,18),Vector3(24,0,-18),Vector3(0,0,-62)]:
			var path:=NavigationServer3D.map_get_path(world.get_world_3d().navigation_map,world.player.global_position,destination,true)
			if path.is_empty() or gap(path[-1],destination)>1.6:nav_ok=false
		check(nav_ok and world.enemies.is_empty(),"Tier 10 dungeon survey has reachable rooms B"+str(b))
		check(not world.claim_dungeon_cache(),"survey-only dungeon loot blocked B"+str(b))
	world.tier=1
	await world._switch_zone(0,false,false)
	await place(point("bank").global_position+Vector3(0,0,1.7));point("bank").interact(world.player)
	world.transfer("Flint",1,false)
	check(world.fstate.count("Flint")==1 and world.fstate.bank_used()==0,"cross-tier shared storage returns exact goods")
	await place(world.camps()[0])
	check(world.begin_stage(0),"physical route starts campaign stage one")
	check(not world.request_travel(10,19),"pending encounter blocks travel before enemy spawns")
	await frames(6)
	var enemy: FrontierEnemy=world.enemies[0]
	world.player.attack(enemy)
	check(not world.request_travel(10,19) and not world.apply_snapshot(world.snapshot()) and not world.save_progress(false),"active combat blocks travel and loading")
	for i in range(1500):
		await frames(1)
		if enemy.dead: break
	check(enemy.dead and world.fstate.frontier==2 and enemy.damage_from_companion>0,"live M6 combat and active companion clear stage one")
	await frames(8)
	# Check automatic runtime stat growth, not just saved numbers.
	world.fstate.award_active_companion_xp(80)
	await frames(2)
	check(is_equal_approx(world.companion.attack_power,world.fstate.active_profile().damage),"personal XP updates live companion attack immediately")
	world.player.cancel_action()
	# Save a late-tier exploration position while keeping earned campaign progress.
	check(world.request_travel(10,19),"travel to final tier and biome accepted after combat")
	if not await ready_world(): get_tree().quit(1);return
	var data: Dictionary=world.snapshot()
	check(ExpeditionSave.valid(data),"runtime Tier 10 checkpoint passes M6 validation")
	var store:=ExpeditionSave.new()
	for suffix in ["", ".bak", ".tmp"]:
		if FileAccess.file_exists(TEST_PATH+suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(TEST_PATH+suffix))
	check(store.write_save(data,TEST_PATH),"M6 checkpoint writes atomically")
	var loaded:=store.load_save(TEST_PATH)
	check(ExpeditionSave.valid(loaded) and loaded.tier==10 and loaded.region==19,"JSON roundtrip retains late-tier location")
	check(store.write_save(data,TEST_PATH),"M6 backup created")
	var corrupt:=FileAccess.open(TEST_PATH,FileAccess.WRITE);corrupt.store_string("{broken");corrupt.close()
	loaded=store.load_save(TEST_PATH)
	check(store.recovered_backup and ExpeditionSave.valid(loaded),"corrupt primary recovers the M6 backup")
	var bad:=data.duplicate(true);bad.tier=11
	check(not store.write_save(bad,TEST_PATH) and not store.load_save(TEST_PATH).is_empty(),"invalid write leaves recoverable checkpoint intact")
	check(store.write_save(data,TEST_PATH),"checkpoint restored for separate-process test")
	check(world.apply_snapshot(data),"M6 runtime accepts validated save")
	if not await ready_world(): get_tree().quit(1);return
	check(world.tier==10 and world.region==19 and world.fstate.frontier==2 and world.fstate.count("Flint")==1,"tier, map, campaign, items and companions restored together")
	world.audio.set_muted(true)
	OS.delay_msec(200)
	await get_tree().process_frame
	world.queue_free();await frames(5)
	print("[Primalbound World] EXPEDITION %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL",checks])
	get_tree().quit(0 if failures.is_empty() else 1)
