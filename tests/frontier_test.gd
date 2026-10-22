extends Node
var checks:=0
var failures: Array[String]=[]
var world: Node
var root: Window
const TEST_PATH:="user://m4_roundtrip_test.json"
func _ready() -> void:
	root=get_tree().root
	call_deferred("run")
func check(ok: bool, message: String) -> void:
	checks+=1
	if ok: print("  PASS: "+message)
	else:
		failures.append(message)
		push_error("FAIL: "+message)
func frames(n: int) -> void:
	for _i in range(n): await get_tree().physics_frame
func gap(a: Vector3,b: Vector3) -> float:
	return Vector2(a.x-b.x,a.z-b.z).length()
func place(p: Vector3) -> void:
	world.player.cancel_action()
	world.player.global_position=WorldNavigation.nearest(world.player,p)+Vector3(0,0.1,0)
	world.player.velocity=Vector3.ZERO
	world.companion.global_position=WorldNavigation.nearest(world.player,p+Vector3(2,0,1))+Vector3(0,0.1,0)
	world.companion.velocity=Vector3.ZERO
	world.camera_controller.setup(world.player)
	world.hud.modal.hide();world.hud.atlas_panel.hide()
	await frames(8)
func walk(p: Vector3,max_frames: int=1800) -> bool:
	world.player.set_destination(p)
	for _i in range(max_frames):
		await frames(1)
		if not world.player.is_moving(): break
	return gap(world.player.global_position,p)<1.6
func point(kind: String) -> FrontierPoint:
	for p in world.points:
		if p.kind==kind: return p
	return null
func click_at(p: Vector3) -> void:
	var screen: Vector2=world.camera_controller.get_camera().unproject_position(p)
	check(root.get_visible_rect().has_point(screen),"physical click target is visible")
	for pressed in [true,false]:
		var e:=InputEventMouseButton.new()
		e.button_index=MOUSE_BUTTON_LEFT;e.pressed=pressed;e.button_mask=MOUSE_BUTTON_MASK_LEFT if pressed else 0
		e.position=screen;e.global_position=screen
		root.push_input(e,true)
func unit_tests() -> void:
	var s:=FrontierState.new()
	check(s.capacity()==160 and s.spear,"160-unit pack and starter spear available")
	check(s.coins==80 and s.count("Field Dressing")==5,"starter supplies support exploration")
	for quantity in [-1,0,1.5,"5",2001]:
		var old:=s.snapshot()
		s.trade("Flint",quantity,true)
		check(s.snapshot()==old,"invalid merchant quantity rejected: "+str(quantity))
	var old:=s.snapshot();s.trade("bogus",1,true)
	check(s.snapshot()==old,"unknown goods rejected atomically")
	s.trade("Flint",5,true)
	check(s.coins==50 and s.count("Flint")==5,"buy spends coins and grants selected quantity")
	s.trade("Flint",5,false)
	check(s.coins==60 and s.count("Flint")==0,"sell removes goods and credits coins")
	old=s.snapshot();s.trade("Flint",1,false);s.trade("Field Dressing",10,true)
	check(s.snapshot()==old,"insufficient goods and funds do not mutate inventory")
	s.upgrade("pack")
	check(s.capacity()==320 and s.coins==0,"first pack upgrade charges 60 coins")
	s.coins=180;s.upgrade("pack")
	check(s.capacity()==640 and s.coins==0,"second pack upgrade charges 180 coins")
	old=s.snapshot();s.upgrade("pack")
	check(s.snapshot()==old,"maximum pack upgrade is idempotent")
	s.inventory={"Flint":640};s.coins=100
	old=s.snapshot();s.trade("Mosswood",1,true)
	check(s.snapshot()==old and not s.add("Flint",1),"full pack refuses purchase and gathering without coin loss")
	s.transfer("Flint",640,true)
	check(s.used()==0 and s.bank_used()==640,"deposit releases pack capacity")
	s.transfer("Flint",640,false)
	check(s.used()==640 and s.bank_used()==0,"withdraw returns exact items")
	s.bank={"Mosswood":2000}
	old=s.snapshot();s.transfer("Flint",1,true);s.transfer("Mosswood",1,false)
	check(s.snapshot()==old,"full bank and full pack transfers are atomic")
	s=FrontierState.new();s.coins=2000
	s.upgrade("weapon");s.upgrade("armour")
	check(s.weapon_level==1 and s.armour_level==1 and is_equal_approx(s.incoming_damage(20),17),"equipment rank one changes combat stats")
	old=s.snapshot();s.upgrade("weapon")
	check(s.snapshot()==old,"final equipment upgrade locked until stage ten cleared")
	check(not s.complete_stage(2) and s.frontier==1,"future campaign stage cannot be cleared early")
	var definitions_ok:=true
	for stage in range(1,151):
		var e:=CampaignCatalog.encounter(stage)
		if int(e.level)!=(stage-1)%50+1 or bool(e.boss)!=(stage%10==0) or e.hp<=0: definitions_ok=false
	check(definitions_ok,"all 150 encounter definitions preserve 50-stage biomes and tenth-stage guardians")
	check(CampaignCatalog.position(1001).tier==2 and CampaignCatalog.position(10000).tier==10,"web-style tier boundaries map correctly")
	check(CampaignCatalog.position(0).is_empty() and CampaignCatalog.encounter(151).is_empty(),"unbuilt encounters are not falsely playable")
	for _i in range(10): s.complete_stage(s.frontier)
	s.upgrade("weapon")
	check(s.frontier==11 and s.weapon_level==2,"stage ten clear unlocks final spear rank")
	var xp_before:=s.xp.duplicate(true);var bond_before:=s.bond_xp;var wallet:=s.coins
	s.complete_stage(10)
	check(s.frontier==11 and s.xp==xp_before and s.bond_xp==bond_before and s.coins>wallet,"replays grant reduced coins but no repeated first-clear XP")
	while s.frontier<=150: s.complete_stage(s.frontier)
	check(s.frontier==151 and s.objective().contains("COMPLETE"),"catalog progression ends honestly at current playable frontier")
	s=FrontierState.new();old=s.snapshot();s.claim_contract()
	check(s.snapshot()==old,"survey contract requires discoveries")
	for i in range(3):
		s.visit(i);s.discover(i);s.clear_dungeon(i)
	wallet=s.coins;s.claim_contract()
	check(s.contract_claimed and s.coins==wallet+180,"three-town survey grants single reward")
	old=s.snapshot();s.claim_contract();s.discover(0);s.visit(0)
	check(s.snapshot()==old,"contract and landmark rewards cannot duplicate")
func run() -> void:
	print("[Primalbound World] M4 frontier regression")
	root.size=Vector2i(1280,720)
	unit_tests()
	world=load("res://scenes/frontier_m4.tscn").instantiate();add_child(world)
	while not world.ready_for_play: await frames(1)
	check(world.ready_for_play and world.fstate is FrontierState,"M4 scene boots independently")
	for id in FreeProps.FILES:
		var prop:=FreeProps.add(world,id,Vector3(0,-100,0),1.0)
		check(prop!=null and FreeProps.mesh_bounds(id).size.length_squared()>0,"licensed prop has usable mesh bounds: "+id)
		prop.queue_free()
	check(point("bank").get_node_or_null("KayKit_chest")!=null,"shared storage uses imported chest model")
	check(world.player._visual_root.skeleton!=null if 'skeleton' in world.player._visual_root else world.player._visual_root.get_child_count()>0,"animated explorer retained")
	var click_target:=Vector3(-46,0,46)
	click_at(click_target);await frames(150)
	check(gap(world.player.global_position,click_target)<0.6,"single press and release reaches town destination")
	var before: Dictionary=world.fstate.snapshot();world.trade("Flint",1,true)
	check(world.fstate.snapshot()==before,"remote merchant request rejected")
	for kind in ["merchant","bank","smith","keeper","camp","atlas","gate","special","dungeon"]:
		var p:=point(kind)
		check(p!=null,"physical service exists: "+kind)
		var path:=NavigationServer3D.map_get_path(world.get_world_3d().navigation_map,world.player.global_position,WorldNavigation.nearest(world.player,p.global_position),true)
		check(not path.is_empty() and gap(path[-1],p.global_position)<2.6,"navigation connects to service: "+kind)
	await place(point("merchant").global_position+Vector3(0,0,1.7))
	world.player.request_interaction(point("merchant"));await frames(20)
	check(world.hud.modal.visible and world.service_point==point("merchant"),"approach opens merchant UI")
	var coins:int=world.fstate.coins
	world.trade("Flint",1,true)
	check(world.fstate.coins==coins-6 and world.fstate.count("Flint")==1,"physical merchant purchase works")
	await place(point("bank").global_position+Vector3(0,0,1.7))
	point("bank").interact(world.player);world.transfer("Flint",1,true)
	check(int(world.fstate.bank.get("Flint",0))==1,"physical storage deposit works")
	await place(point("smith").global_position+Vector3(0,0,1.7))
	point("smith").interact(world.player);world.upgrade("pack")
	check(world.fstate.capacity()==320,"physical outfitter pack upgrade works")
	world.hud.modal.hide();world.hud.toggle_atlas()
	check(world.hud.atlas_panel.visible,"world atlas opens")
	world.hud._atlas_selection(4)
	check(world.hud.atlas_travel.disabled and world.hud.atlas_details.text.contains("NOT BUILT"),"charted-only region clearly marked and travel disabled")
	world.hud._atlas_selection(0);world.hud.atlas_tier.select(1);world.hud._atlas_selection(0)
	check(world.hud.atlas_travel.disabled,"future expedition tier cannot travel")
	world.hud.atlas_panel.hide()
	check(not world.request_zone(15,false),"direct travel to unbuilt region rejected")
	check(not world.request_zone(0,true),"remote dungeon entry rejected")
	# Actual long click-to-move route from town into wilderness, no teleport.
	await place(CampaignCatalog.TOWN_SPAWN)
	check(await walk(CampaignCatalog.CAMP_POINTS[0]),"explorer walks from town to first campaign route")
	await frames(45)
	check(gap(world.companion.global_position,world.player.global_position)<6,"Ember follows into expanded wilderness")
	check(not world.begin_stage(1),"locked route cannot spawn a later stage")
	check(world.begin_stage(0),"first camp starts stage one")
	check(not world.begin_stage(0),"double-click cannot spawn duplicate encounters")
	await frames(5)
	var enemy: FrontierEnemy=world.enemies[0]
	world.player.attack(enemy)
	check(not world.request_zone(1,false),"combat prevents town teleport")
	for _i in range(900):
		await frames(1)
		if enemy.dead: break
	check(enemy.dead and world.fstate.frontier==2,"animated player combat clears live stage one")
	check(enemy.damage_from_companion>0,"Ember assists campaign combat")
	before=world.fstate.snapshot();enemy.defeat()
	check(world.fstate.snapshot()==before,"duplicate death callback does not reward twice")
	# Each regional town, bridge network and dungeon must be traversable.
	for index in range(3):
		await world._switch_zone(index,false)
		await frames(8)
		check(world.region==index and world.fstate.visited.has(index),"town travel records visit: "+CampaignCatalog.TOWNS[index])
		check(world.resources.size()>=13 and world.points.size()>=14,"town and region contain services, routes and gathering")
		var nav_ok:=true
		for camp in CampaignCatalog.CAMP_POINTS:
			var path:=NavigationServer3D.map_get_path(world.get_world_3d().navigation_map,world.player.global_position,WorldNavigation.nearest(world.player,camp),true)
			if path.is_empty() or gap(path[-1],camp)>1: nav_ok=false
		check(nav_ok,"all five regional routes connected: "+str(index))
		if index>0:
			await place(Vector3(-12,0,0))
			check(await walk(Vector3(17,0,0)),"path routes across bridge rather than through river/lava: "+str(index))
		await place(CampaignCatalog.SPECIAL_POINT+Vector3(0,0,1.7))
		point("special").interact(world.player)
		check(world.fstate.landmarks.has(index),"special landmark discovery: "+str(index))
		world.hud.modal.hide()
		await place(CampaignCatalog.DUNGEON_POINT+Vector3(0,0,1.7))
		point("dungeon").interact(world.player)
		check(world.request_zone(index,true),"physical dungeon entry accepted: "+str(index))
		while world.transitioning: await frames(1)
		check(world.in_dungeon and world.enemies.size()==3,"separate dungeon has two sentries and guardian")
		check(not world.claim_dungeon_cache(),"dungeon loot cannot be claimed before sentries defeated")
		for e in world.enemies: e.set_physics_process(false)
		for target in [Vector3(-24,0,18),Vector3(24,0,-18),Vector3(0,0,-62)]:
			check(await walk(target,1500),"walkable dungeon branch "+str(target)+" region "+str(index))
		for e in world.enemies:
			e.take_damage(e.max_health+1,false)
		world.player.cancel_action()
		await place(point("cache").global_position+Vector3(0,0,1.7))
		point("cache").interact(world.player)
		check(world.fstate.dungeon_claims.has(index),"three sentries unlock permanent dungeon seal")
		before=world.fstate.snapshot();world.claim_dungeon_cache()
		check(world.fstate.snapshot()==before,"dungeon cache cannot be double claimed")
		world.hud.modal.hide()
	# Cross-town storage, survey completion and save normalization.
	await world._switch_zone(2,false)
	await place(point("bank").global_position+Vector3(0,0,1.7))
	point("bank").interact(world.player)
	print("INFO bank distance ",world.player.global_position.distance_to(point("bank").global_position)," active ",world.service_point," combat ",world.in_combat()," transitioning ",world.transitioning)
	print("INFO withdrawal ",world.transfer("Flint",1,false))
	check(world.fstate.count("Flint")==1 and world.fstate.bank_used()==0,"shared storage withdraws earlier town deposit")
	await place(point("keeper").global_position+Vector3(0,0,1.7))
	point("keeper").interact(world.player);world.claim_contract()
	check(world.fstate.contract_claimed,"physical town keeper completes cartographer contract")
	world.hud.modal.hide()
	var data: Dictionary=world.snapshot()
	check(FrontierSave.valid(data),"live M4 state passes save validation")
	var bad:=data.duplicate(true);bad.state.coins=-1
	check(not FrontierSave.valid(bad),"negative wallet save rejected")
	bad=data.duplicate(true);bad.state.bank={"Flint":2001}
	check(not FrontierSave.valid(bad),"over-capacity bank save rejected")
	bad=data.duplicate(true);bad.state.inventory={"Flint":1000}
	check(not FrontierSave.valid(bad),"over-capacity pack save rejected")
	bad=data.duplicate(true);bad.state.frontier=152
	check(not FrontierSave.valid(bad),"unbuilt campaign progress rejected")
	bad=data.duplicate(true);bad.position=[NAN,0,0]
	check(not FrontierSave.valid(bad),"nonfinite position rejected")
	bad=data.duplicate(true);bad.state.visited=[0,0]
	check(not FrontierSave.valid(bad),"duplicate visits rejected")
	var store:=FrontierSave.new()
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(TEST_PATH+suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(TEST_PATH+suffix))
	check(store.write_save(data,TEST_PATH),"atomic M4 checkpoint writes")
	var loaded:=store.load_save(TEST_PATH)
	check(FrontierSave.valid(loaded) and loaded.state.pack_level==1,"JSON roundtrip normalizes inventory and upgrades")
	check(store.write_save(data,TEST_PATH),"second save preserves previous valid backup")
	var corrupt:=FileAccess.open(TEST_PATH,FileAccess.WRITE);corrupt.store_string("{broken");corrupt.close()
	loaded=store.load_save(TEST_PATH)
	check(store.recovered_backup and FrontierSave.valid(loaded),"corrupt primary recovers valid backup")
	check(store.write_save(data,TEST_PATH),"valid checkpoint restored for second-process test")
	world.player.health=30
	check(world.apply_snapshot(data),"saved frontier state accepted for load")
	await frames(18)
	check(world.region==2 and world.player.health==float(data.health) and world.fstate.contract_claimed,"region, health and survey restore after scene transition")
	print("[Primalbound World] FRONTIER %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL",checks])
	get_tree().quit(0 if failures.is_empty() else 1)
