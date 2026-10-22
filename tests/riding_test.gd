extends Node
var checks:=0
var failures: Array[String]=[]
var world: Node
const TEST_PATH:="user://m9_roundtrip_test.json"
const OLD_PATH:="user://m9_import_source_test.json"
const IMPORT_PATH:="user://m9_import_destination_test.json"

func _ready() -> void:
	process_mode=Node.PROCESS_MODE_ALWAYS
	var timer:=Timer.new();timer.wait_time=45;timer.one_shot=true;timer.process_mode=Node.PROCESS_MODE_ALWAYS
	timer.timeout.connect(func(): push_error("FAIL: M9 watchdog expired");get_tree().quit(1))
	add_child(timer);timer.start();call_deferred("run")

func check(ok: bool,message: String) -> void:
	checks+=1
	if ok: print("  PASS: "+message)
	else: failures.append(message);push_error("FAIL: "+message)
func frames(n: int) -> void:
	for _i in range(n): await get_tree().physics_frame
func key(code: int) -> void:
	for pressed in [true,false]:
		var event:=InputEventKey.new();event.keycode=code;event.physical_keycode=code;event.pressed=pressed
		get_tree().root.push_input(event,true)
func click(button: Control) -> void:
	var point:=button.get_global_rect().get_center()
	click_at(point)
func click_at(point: Vector2) -> void:
	for pressed in [true,false]:
		var event:=InputEventMouseButton.new();event.button_index=MOUSE_BUTTON_LEFT;event.pressed=pressed;event.position=point;event.global_position=point
		event.button_mask=MOUSE_BUTTON_MASK_LEFT if pressed else 0
		get_tree().root.push_input(event,true)
func clean(path: String) -> void:
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
func envelope(s: SquadState,version: int=9) -> Dictionary:
	return {"version":version,"tier":1,"region":0,"dungeon":false,"health":100,"position":[-49,0.3,45],"state":s.snapshot()}

func unit_tests() -> void:
	var s:=RidingState.new()
	check(s.loose_saddles==1 and s.saddled_companions.is_empty(),"new expedition includes exactly one unattached starter saddle")
	var before:=s.snapshot()
	check(not s.saddle_action("attach","ghost") and s.snapshot()==before,"unknown companion attachment rejected atomically")
	check(not s.saddle_action("attach","cinder") and s.snapshot()==before,"locked companion cannot take a saddle")
	check(not s.saddle_action("detach","ember") and s.snapshot()==before,"absent saddle removal does not duplicate tack")
	check(s.saddle_action("attach","ember") and s.loose_saddles==0 and s.saddled_companions==["ember"],"attaching spends one spare saddle")
	before=s.snapshot()
	check(not s.saddle_action("attach","ember") and s.snapshot()==before,"duplicate attachment is rejected without mutation")
	check(s.saddle_action("detach","ember") and s.loose_saddles==1 and s.saddled_companions.is_empty(),"detaching returns the same saddle")
	before=s.snapshot()
	check(not s.saddle_action("destroy","ember") and s.snapshot()==before,"unknown tack operation cannot destroy a saddle")
	var coins:=s.coins
	check(s.buy_saddle() and s.coins==coins-60 and s.loose_saddles==2,"spare saddle purchase spends exactly 60 coins")
	before=s.snapshot()
	check(not s.buy_saddle() and s.snapshot()==before,"unaffordable saddle purchase leaves wallet and tack unchanged")
	s.coins=1000;s.buy_saddle();before=s.snapshot()
	check(not s.buy_saddle() and s.snapshot()==before,"three-saddle cap cannot be bypassed")
	s.frontier=11;s.claim_companion("cinder")
	check(s.saddle_action("attach","cinder"),"recruited Cinder supports a persistent saddle")
	s.landmarks.assign([0,1,2]);s.dungeon_claims.assign([0]);s.claim_companion("tide")
	check(s.saddle_action("attach","tide"),"recruited Tide supports a persistent saddle")
	s.saddle_action("attach","ember")
	check(s.loose_saddles==0 and s.saddled_companions.size()==3,"all three companions can be saddled independently")
	var copy:=RidingState.new();copy.restore(s.snapshot())
	check(copy.snapshot()==s.snapshot(),"tack state roundtrips with the existing expedition state")
	var old:=envelope(SquadState.new(),8)
	var original:=old.duplicate(true)
	var migrated:=RidingSave.migrate_m8(old)
	check(RidingSave.valid(migrated) and old==original,"M8 migration is valid and leaves original data untouched")
	for field in old.state: check(migrated.state[field]==old.state[field],"M8 import preserves "+str(field))
	check(migrated.state.loose_saddles==1 and migrated.state.saddled_companions==[],"import adds one starter saddle without automatically mounting")
	check(RidingSave.migrate_m8({}).is_empty(),"invalid older save cannot migrate")
	var data:=envelope(RidingState.new())
	check(RidingSave.valid(data),"fresh M9 state validates")
	for bad_kind in ["missing","negative","fraction","string","too_many","duplicate","locked","unknown","wrong_type","no_saddles","version"]:
		var bad:=data.duplicate(true)
		match bad_kind:
			"missing": bad.state.erase("loose_saddles")
			"negative": bad.state.loose_saddles=-1
			"fraction": bad.state.loose_saddles=0.5
			"string": bad.state.loose_saddles="1"
			"too_many": bad.state.loose_saddles=3;bad.state.saddled_companions=["ember"]
			"duplicate": bad.state.saddled_companions=["ember","ember"]
			"locked": bad.state.saddled_companions=["cinder"]
			"unknown": bad.state.saddled_companions=["ghost"]
			"wrong_type": bad.state.saddled_companions={"ember":true}
			"no_saddles": bad.state.loose_saddles=0
			"version": bad.version=8
		check(not RidingSave.valid(bad),"malformed tack checkpoint rejected: "+bad_kind)
	check(RidingSave.RIDING_PATH!=SquadSave.SQUAD_PATH,"M9 default checkpoint does not overwrite M8")

func place(position: Vector3) -> void:
	world._end_ride(world.player.global_position)
	world.close_companion_menu();world.hud.atlas_panel.hide();world.hud.gear_panel.hide()
	world.player.cancel_action()
	world.player.global_position=WorldNavigation.nearest(world.player,position)+Vector3(0,0.1,0)
	world.companion.global_position=WorldNavigation.nearest(world.player,position+Vector3(1.7,0,0))+Vector3(0,0.1,0)
	world.player.velocity=Vector3.ZERO;world.companion.velocity=Vector3.ZERO
	world.camera_controller.setup(world.player)
	await frames(8)

func menu() -> void:
	key(KEY_F);await frames(5)
func mount() -> void:
	await menu()
	if not world.fstate.saddled_companions.has(world.fstate.active_companion):
		world.request_mount_action("attach");await frames(4)
	world.request_mount_action("ride");await frames(5)

func run() -> void:
	print("[Primalbound World] M9 mount regression")
	unit_tests()
	world=load("res://scenes/riding.tscn").instantiate();add_child(world)
	for _i in range(700):
		await frames(1)
		if world.ready_for_play: break
	check(world.ready_for_play and world.testing,"M9 scene boots with test-save isolation")
	if not world.ready_for_play: get_tree().quit(1);return
	await place(Vector3(-49,0,45))
	check(world.player is RidingPlayer and world.companion is RidingCompanion,"rider and mount controllers are active")
	check(not world.is_riding() and not world.companion.saddle_root.visible,"new explorer starts on foot with no invisible pre-attached saddle")
	var mode: String=world.fstate.companion_mode
	await menu()
	check(world.companion_menu_open and world.hud.modal.visible,"physical F press opens the nearby companion menu")
	check(world.fstate.companion_mode==mode,"F no longer toggles companion combat stance")
	check(world.hud.ride_button.disabled and not world.hud.saddle_button.disabled,"Ride is disabled until a spare saddle is fitted")
	click(world.hud.saddle_button);await frames(6)
	check(world.fstate.loose_saddles==0 and world.fstate.saddled_companions==["ember"],"mouse Attach Saddle spends the starter saddle exactly once")
	check(world.companion.saddle_root.visible and not world.hud.ride_button.disabled,"attached saddle is visible and enables Ride")
	var loadout: Dictionary=world.fstate.loadout.duplicate(true)
	click(world.hud.ride_button);await frames(6)
	check(world.is_riding() and world.companion.ridden and not world.hud.modal.visible,"mouse Ride mounts the companion and closes the interaction menu")
	check((world.player._visual_root as RidingVisual).riding and world.player._visual_root.current_state=="riding","explorer uses a seated skeletal pose instead of running on the saddle")
	check(world.player.collision_layer==0 and world.camera_controller.target==world.companion.camera_focus,"rider collision is disabled and the camera follows the mount")
	check(not world.player._visual_root.rendered_slots.main[0].visible and world.fstate.loadout==loadout,"weapons are visually stowed without changing owned equipment")
	check(world.companion.ride_speed>world.player.move_speed,"mount travel is faster than walking")
	var input_start: Vector3=world.companion.global_position
	var click_target:=input_start+Vector3(0,0,-5)
	var screen: Vector2=world.camera_controller.get_camera().unproject_position(click_target)
	check(get_viewport().get_visible_rect().has_point(screen),"mounted world-click destination is inside the viewport")
	click_at(screen);await frames(25)
	check(world.companion.global_position.distance_to(input_start)>1.5,"actual mouse click starts mounted travel without holding a button")
	world.player.cancel_action();await frames(3)
	var start: Vector3=world.companion.global_position
	world.player.set_destination(start+Vector3(0,0,-10));await frames(35)
	check(world.companion.global_position.distance_to(start)>3.0,"one destination command actually moves the mounted companion")
	check(world.player.global_position.distance_to(world.companion.global_position)<0.02,"rider's gameplay position follows mount travel")
	var visual: RidingVisual=world.player._visual_root
	var expected: Vector3=world.companion.saddle_root.global_position+Vector3(0,0.12,0)
	var actual: Vector3=visual.global_position+visual.global_basis*visual.seat_hip_offset
	check(actual.distance_to(expected)<0.15,"seated rider stays attached to the moving saddle")
	var position: Vector3=world.companion.global_position
	get_tree().paused=true;await frames(8)
	check(world.companion.global_position.distance_to(position)<0.001,"pause freezes mount movement")
	key(KEY_F);await frames(2)
	check(world.is_riding(),"F cannot dismount or open a menu while paused")
	get_tree().paused=false
	check(not world.queue_companion_skill() and not world.player.set_guard(true),"mounted rider cannot cast a companion attack or shield guard")
	check(not world.can_change_gear() and not world.begin_stage(0),"equipment changes and encounter starts require dismounting")
	var health: float=world.player.health
	world.player.take_damage(10)
	check(world.player.health<health and world.is_riding(),"riding does not grant damage immunity")
	world.player.cancel_action();await frames(3)
	key(KEY_F);await frames(5)
	check(not world.is_riding() and world.player.collision_layer==4 and world.player.collision_mask==1,"physical F safely dismounts and restores collisions")
	check(world.fstate.companion_mode==mode and world.camera_controller.target==world.player,"dismount restores original stance and player camera target")
	check(world.player._visual_root.transform==Transform3D.IDENTITY and world.player._visual_root.rendered_slots.main[0].visible,"dismount restores on-foot model transform and visible equipment")
	key(KEY_V);await frames(2)
	check(world.fstate.companion_mode!=mode,"V is the new physical Assist/Passive shortcut")
	key(KEY_V);await frames(2)
	check(world.fstate.companion_mode==mode,"second V press restores original stance")
	await place(Vector3(-49,0,45))
	await menu();click(world.hud.detach_button);await frames(5)
	check(world.fstate.loose_saddles==1 and not world.companion.saddle_root.visible,"mouse Remove Saddle returns tack and removes the visible saddle")
	world.close_companion_menu()
	world.companion.global_position=world.player.global_position+Vector3(15,0,0)
	world.companion.set_physics_process(false)
	key(KEY_F);await frames(3)
	check(not world.companion_menu_open,"remote F interaction is rejected")
	world.companion.set_physics_process(true)
	await place(Vector3(-49,0,45))
	var blocker:=VisualFactory.add_static_box(world,"InteractionBlocker",Vector3(0.3,2,4),world.player.global_position+Vector3(0.85,1,0),Color.GRAY,1)
	await frames(3);key(KEY_F);await frames(3)
	check(not world.companion_menu_open,"F cannot interact through solid scenery")
	blocker.free();await frames(3)
	await menu();world.player.global_position+=Vector3(9,0,0);world.request_mount_action("attach");await frames(3)
	check(world.fstate.loose_saddles==1 and not world.companion_menu_open,"menu actions revalidate range and close a stale menu")
	await place(Vector3(-49,0,45));await menu()
	world.request_mount_action("attach");world.mount_request.serial=-1;await frames(3)
	check(world.fstate.loose_saddles==1,"stale zone serial cancels queued tack operations")
	world.request_mount_action("attach");await frames(3)
	var roof:=VisualFactory.add_static_box(world,"MountRoof",Vector3(3,0.3,3),world.companion.global_position+Vector3(0,2.2,0),Color.GRAY,1)
	await frames(3);world.request_mount_action("ride");await frames(3)
	check(not world.is_riding(),"overhead collision prevents mounting into solid geometry")
	roof.free();await frames(3)
	world.request_mount_action("ride");await frames(3)
	check(world.is_riding(),"mounting works once overhead space is clear")
	# Enclose all local dismount candidates in a temporary solid footprint.
	var cage:=VisualFactory.add_static_box(world,"DismountBlocker",Vector3(9,3,9),world.companion.global_position+Vector3(0,1.5,0),Color.GRAY,1)
	world.companion.set_physics_process(false);await frames(3)
	key(KEY_F);await frames(3)
	check(world.is_riding(),"blocked dismount leaves rider mounted instead of teleporting into a wall")
	cage.free();world.companion.set_physics_process(true);await frames(3)
	key(KEY_F);await frames(4)
	check(not world.is_riding(),"dismount succeeds once a clear walkable spot exists")
	# Real pathfinding detours around the town stores.
	await place(Vector3(-45,0,42));await mount()
	var destination:=WorldNavigation.nearest(world.player,Vector3(-35,0,36))
	world.player.set_destination(destination)
	var crossed:=false
	for _i in range(600):
		await frames(1)
		var at: Vector3=world.companion.global_position
		for rect in world.scenery.obstacles:
			if rect.grow(-0.05).has_point(Vector2(at.x,at.z)): crossed=true
		if not world.companion.ride_moving: break
	check(not crossed,"mounted path never crosses solid town-scenery footprints")
	check(world.companion.global_position.distance_to(destination)<1.0,"mounted navigation reaches a destination around town obstacles")
	# Travel intentionally dismounts but keeps tack, loadout, stance and cooldowns.
	world.fstate.skill_cooldowns.ember=12.0
	check(world.request_travel(10,19),"mounted atlas travel can begin outside combat")
	for _i in range(700):
		await frames(1)
		if not world.transitioning: break
	check(world.tier==10 and world.region==19 and not world.is_riding(),"Tier 10 travel arrives on foot safely")
	check(world.fstate.saddled_companions==["ember"] and world.companion.saddle_root.visible,"saddle attachment survives tier/biome travel")
	check(float(world.fstate.skill_cooldowns.ember)>10,"mounting and travel do not reset companion skill cooldowns")
	check(world.fstate.frontier==1 and world.fstate.loadout==loadout,"riding to Tier 10 neither skips progress nor changes equipment")
	await place(Vector3(-49,0,45));await mount()
	var data: Dictionary=world.snapshot()
	check(RidingSave.valid(data),"mounted expedition snapshot passes strict save validation")
	var store:=RidingSave.new();clean(TEST_PATH)
	check(store.write_save(data,TEST_PATH),"mounted checkpoint writes to isolated test file")
	check(store.write_save(data,TEST_PATH),"second checkpoint retains a known-good backup")
	var corrupt:=FileAccess.open(TEST_PATH,FileAccess.WRITE);corrupt.store_string("{broken");corrupt.close()
	var loaded:=store.load_save(TEST_PATH)
	check(store.recovered_backup and RidingSave.valid(loaded),"corrupt M9 primary recovers its previous valid backup")
	check(store.write_save(data,TEST_PATH),"valid M9 checkpoint prepared for separate-process reload")
	check(world.apply_snapshot(data),"mounted player can load a validated checkpoint outside combat")
	for _i in range(700):
		await frames(1)
		if not world.transitioning: break
	check(not world.is_riding() and world.companion.saddle_root.visible,"reload safely places explorer on foot while keeping the saddle attached")
	# Resume ordinary live combat after a mounted save was reloaded.
	world.request_travel(1,0)
	for _i in range(700):
		await frames(1)
		if not world.transitioning: break
	await place(world.camps()[0])
	check(world.begin_stage(0),"ordinary route combat starts after mounted checkpoint reload")
	await frames(4)
	var fight: SquadEnemy=world.enemies[0]
	world.player.attack(fight)
	for _i in range(1000):
		await frames(1)
		if fight.dead: break
	check(fight.dead and fight.damage_from_companion>0,"on-foot explorer and companion resume real combat after riding")
	world.player.cancel_action()
	# Every existing roster model supports saddle and rider with the same controls.
	await world._switch_zone(0,false,false);world.tier=1
	world.fstate.frontier=51;world.fstate.claim_companion("cinder")
	world.fstate.landmarks.assign([0,1,2]);world.fstate.dungeon_claims.assign([0]);world.fstate.claim_companion("tide")
	world.fstate.coins=1000;world.fstate.buy_saddle();world.fstate.buy_saddle()
	for id in ["cinder","tide"]:
		world.fstate.select_companion(id);world.apply_active_companion();await place(Vector3(-49,0,45));await mount()
		check(world.is_riding() and world.companion.companion_id==id,"saddle and Ride work with "+id)
		key(KEY_F);await frames(4)
		check(not world.is_riding(),"safe dismount works with "+id)
	# Combat gating and mounted death preserve ordinary safety rules.
	await place(world.camps()[0])
	world._spawn_stage(1,world.zone_serial);var enemy: SquadEnemy=world.enemies[0]
	enemy.set_physics_process(false);enemy.engaged=true
	key(KEY_F);await frames(3)
	check(not world.companion_menu_open,"engaged enemy prevents mounting even without a selected target")
	enemy.engaged=false;enemy.free();world.enemies.clear();await frames(3)
	await place(Vector3(-49,0,45));await mount();world.player.take_damage(9999)
	for _i in range(700):
		await frames(1)
		if not world.transitioning: break
	check(not world.is_riding() and world.player.health==100,"mounted death rescues the explorer on foot without dangling mount state")
	check(world.fstate.saddled_companions.size()==3,"rescue retains every attached saddle")
	await world._switch_zone(0,true,false);await frames(5)
	world.player.cancel_action()
	for e in world.enemies: e.free()
	world.enemies.clear();world.companion.global_position=world.player.global_position+Vector3(2,0,0)
	await menu();world.request_mount_action("ride");await frames(3)
	check(not world.is_riding() and world.hud.ride_button.disabled,"dungeon interiors explicitly disable riding")
	world.close_companion_menu();await world._switch_zone(0,false,false)
	# Real outfitter purchase and remote purchase rejection.
	var smith: FrontierPoint
	for point in world.points:
		if point.kind=="smith": smith=point
	await place(smith.global_position+Vector3(0,0,1.5));world.service_point=smith
	world.fstate.saddled_companions.assign(["ember"]);world.fstate.loose_saddles=0;world.fstate.coins=100
	world.hud.open_upgrades();await frames(3)
	var buy_button: Button
	for button in world.hud.modal_content.find_children("*","Button",true,false):
		if button.text.begins_with("Buy spare Trail Saddle"): buy_button=button
	check(is_instance_valid(buy_button),"town outfitter has a visible saddle purchase button")
	click(buy_button);await frames(4)
	check(world.fstate.loose_saddles==1 and world.fstate.coins==40,"outfitter saddle purchase routes through real button input")
	world.hud.modal.hide();await place(Vector3(-49,0,45));world.fstate.coins=100
	world.request_mount_action("buy");await frames(3)
	check(world.fstate.coins==100 and world.fstate.loose_saddles==1,"remote saddle purchases cannot bypass physical outfitter proximity")
	# Failed import never mutates active progress or source bytes.
	clean(OLD_PATH);clean(IMPORT_PATH)
	var old:=envelope(SquadState.new(),8);old.state.coins=357
	check(SquadSave.new().write_save(old,OLD_PATH),"valid M8 checkpoint fixture writes")
	var original:=FileAccess.get_file_as_bytes(OLD_PATH)
	var before: Dictionary=world.fstate.snapshot()
	check(not world._import_m8_checkpoint(OLD_PATH,"user://missing_m9_directory/save.json") and world.fstate.snapshot()==before,"failed M9 destination write leaves current expedition unchanged")
	check(world._import_m8_checkpoint(OLD_PATH,IMPORT_PATH),"explicit validated M8 import succeeds")
	for _i in range(700):
		await frames(1)
		if not world.transitioning: break
	check(world.fstate.coins==357 and world.fstate.loose_saddles==1 and world.fstate.saddled_companions.is_empty(),"successful M8 import preserves progress and adds one loose saddle")
	check(FileAccess.get_file_as_bytes(OLD_PATH)==original,"M8 source file bytes remain unchanged after import")
	clean(OLD_PATH);clean(IMPORT_PATH)
	world.free()
	print("[Primalbound World] RIDING %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL",checks])
	get_tree().quit(0 if failures.is_empty() else 1)
