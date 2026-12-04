extends Node
var checks:=0
var failures: Array[String]=[]
var world: Node
func _ready() -> void:call_deferred("run")
func check(ok: bool,message: String) -> void:
	checks+=1
	if ok:print("  PASS: "+message)
	else:failures.append(message);push_error("FAIL: "+message)
func frames(n: int) -> void:
	for i in range(n):await get_tree().physics_frame
func settle() -> bool:
	for i in range(1200):
		await frames(1)
		if world.ready_for_play and not world.transitioning:return true
	return false
func service(kind: String) -> FrontierPoint:
	for p in world.points:
		if p.kind==kind:return p
	return null
func fight() -> bool:
	world.hud.modal.hide();world.hud.atlas_panel.hide()
	var enemy: FrontierEnemy=world.enemies[0]
	world.player.attack(enemy)
	for i in range(1800):
		await frames(1)
		if world.transitioning:return false
		if enemy.dead:
			world.player.cancel_action()
			return true
		if world.player.health<65:world.use_dressing()
	return false
func run() -> void:
	print("[Primalbound World] M6 tier-boundary combat and input regression")
	get_tree().root.size=Vector2i(1280,720)
	world=load("res://scenes/expedition.tscn").instantiate();add_child(world)
	if not await settle():get_tree().quit(1);return
	# Actual click event verifies normal mouse picking, not just set_destination.
	var target:=Vector3(-46,0,46)
	var screen: Vector2=world.camera_controller.get_camera().unproject_position(target)
	for pressed in [true,false]:
		var event:=InputEventMouseButton.new()
		event.button_index=MOUSE_BUTTON_LEFT;event.pressed=pressed
		event.position=screen;event.global_position=screen
		get_tree().root.push_input(event,true)
	await frames(180)
	check(world.player.global_position.distance_to(target)<0.8,"single mouse press/release moves explorer in M6")
	world.hud.toggle_atlas()
	world.hud.atlas_tier.select(9);world.hud.atlas_tier.item_selected.emit(9)
	world.hud.region_picker.select(19);world.hud.region_picker.item_selected.emit(19)
	world.hud.atlas_travel.pressed.emit()
	check(await settle() and world.tier==10 and world.region==19,"atlas dropdowns and travel button load Tier 10 final map")
	world.hud.toggle_atlas(true)
	var route: FrontierPoint=service("route")
	var local_click:=InputEventMouseButton.new()
	local_click.button_index=MOUSE_BUTTON_LEFT;local_click.pressed=true
	local_click.position=world.hud.atlas.v(world.hud.atlas.local_point(route.position))
	world.hud.atlas._gui_input(local_click)
	for i in range(2200):
		await frames(1)
		if not world.player.is_moving():break
	check(world.player.global_position.distance_to(route.position)<2.0,"local atlas click walks to Tier 10 route marker")
	# Controlled progression fixtures avoid claiming an exhaustive human-style grind.
	# The last guardian in each tier is fought through the actual combat controllers.
	world.fstate.coins=100000
	world.fstate.inventory={"Field Dressing":100}
	for t in range(1,11):
		while world.fstate.frontier<t*1000:world.fstate.complete_stage(world.fstate.frontier)
		world.fstate.upgrade("weapon");world.fstate.upgrade("weapon")
		world.fstate.upgrade("armour");world.fstate.upgrade("armour")
		world.player.cancel_action();world.player.health=100
		check(world.request_travel(t,19),"travel to final guardian map Tier "+str(t))
		if not await settle():check(false,"transition timeout");break
		# Walk the entire town-to-final-route path; do not teleport the actor.
		world.player.set_destination(world.camps()[4])
		for i in range(2200):
			await frames(1)
			if not world.player.is_moving():break
		check(world.player.global_position.distance_to(world.camps()[4])<1.6,"walk to final guardian site Tier "+str(t))
		check(world.begin_stage(4),"spawn stage "+str(t*1000))
		await frames(6)
		check(await fight(),"live guardian combat clears stage "+str(t*1000))
		check(world.fstate.frontier==t*1000+1,"guardian advances correct tier boundary "+str(t))
		await frames(3)
		check(world.fstate.earned_tier()==mini(10,t+1) and is_equal_approx(world.companion.attack_power,world.fstate.active_profile().damage),"ascension and companion combat stats update Tier "+str(t))
	check(world.fstate.frontier==10001,"final guardian reaches 10,000-stage completion")
	# Enter a real late-tier dungeon via its physical entrance and fight all rooms.
	check(world.request_travel(10,19),"late-tier dungeon region travel")
	if not await settle():get_tree().quit(1);return
	var gate:=service("dungeon")
	world.player.set_destination(gate.get_interaction_position())
	for i in range(2200):
		await frames(1)
		if not world.player.is_moving():break
	gate.interact(world.player)
	check(world.request_zone(19,true),"physical Tier 10 dungeon entry")
	if not await settle():get_tree().quit(1);return
	check(world.enemies.size()==3,"earned Tier 10 dungeon has three live enemies")
	world.hud.modal.hide()
	# Corpse fade removes a defeated body from enemies after 2.6s. This loop
	# awaits between rooms, so it must walk a snapshot. Iterating the live
	# array skips the next sentry once the previous corpse is erased, and the
	# reliquary then sees fewer than three counted defeats.
	var bodies: Array = world.enemies.duplicate()
	var all_dead:=true
	for enemy in bodies:
		world.player.health=100
		world.player.set_destination(enemy.global_position+Vector3(0,0,3))
		for i in range(2200):
			await frames(1)
			if world.transitioning:break
			if world.player.health<65:world.use_dressing()
			if world.player.global_position.distance_to(enemy.global_position)<5:break
		world.player.attack(enemy)
		for i in range(2200):
			await frames(1)
			if world.transitioning:break
			if enemy.dead:break
			if world.player.health<65:world.use_dressing()
		all_dead=all_dead and enemy.dead
		world.player.cancel_action()
	check(all_dead and world.dungeon_wins.size()==3,"Tier 10 dungeon sentries and guardian defeated through live combat")
	var cache:=service("cache")
	world.player.request_interaction(cache)
	for i in range(2200):
		await frames(1)
		if world.cache_claimed:break
	check(world.cache_claimed and world.fstate.map_dungeons.has(199),"final-tier reliquary awards its own permanent seal")
	var before: Dictionary=world.fstate.snapshot()
	world.claim_dungeon_cache()
	check(world.fstate.snapshot()==before,"late-tier reliquary cannot be double claimed")
	world.audio.set_muted(true)
	OS.delay_msec(200)
	await get_tree().process_frame
	world.queue_free();await frames(8)
	print("[Primalbound World] EXPEDITION TRAVEL %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL",checks])
	get_tree().quit(0 if failures.is_empty() else 1)
