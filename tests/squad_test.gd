extends Node
var checks := 0
var failures: Array[String] = []
var world: Node
const TEST_PATH := "user://m8_roundtrip_test.json"
const OLD_PATH := "user://m8_import_source_test.json"
const IMPORT_PATH := "user://m8_import_destination_test.json"

func _ready() -> void:
	process_mode=Node.PROCESS_MODE_ALWAYS
	var watchdog:=Timer.new();watchdog.one_shot=true;watchdog.wait_time=30
	watchdog.process_mode=Node.PROCESS_MODE_ALWAYS
	watchdog.timeout.connect(func(): push_error("FAIL: M8 watchdog expired");get_tree().quit(1))
	add_child(watchdog);watchdog.start()
	call_deferred("run")

func check(ok: bool,message: String) -> void:
	checks+=1
	if ok: print("  PASS: "+message)
	else: failures.append(message);push_error("FAIL: "+message)

func frames(n: int) -> void:
	for _i in range(n): await get_tree().physics_frame

func envelope(s: GearState,version: int=8) -> Dictionary:
	return {"version":version,"tier":1,"region":0,"dungeon":false,"health":100,"position":[-49,0.3,45],"state":s.snapshot()}

func key(code: int) -> void:
	for pressed in [true,false]:
		var e:=InputEventKey.new();e.pressed=pressed;e.keycode=code;e.physical_keycode=code
		get_tree().root.push_input(e,true)

func click(button: Control) -> void:
	var position:=button.get_global_rect().get_center()
	for pressed in [true,false]:
		var e:=InputEventMouseButton.new();e.button_index=MOUSE_BUTTON_LEFT;e.pressed=pressed
		e.button_mask=MOUSE_BUTTON_MASK_LEFT if pressed else 0;e.position=position;e.global_position=position
		get_tree().root.push_input(e,true)

func clean(path: String) -> void:
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))

func unit_tests() -> void:
	var s:=SquadState.new()
	check(s.companion_mode=="assist" and s.skill_ready("ember"),"new expedition starts in Assist with Ember skill ready")
	check(not s.skill_ready("cinder") and not s.start_skill("cinder"),"locked companion skill cannot activate")
	for id in SquadCatalog.ORDER:
		check(not SquadCatalog.skill(id).is_empty() and float(SquadCatalog.skill(id).cooldown)>0,"authored skill definition: "+id)
	check(SquadCatalog.skill("unknown").is_empty(),"unknown skills rejected")
	check(s.start_skill("ember"),"active companion skill starts once")
	var before:=s.snapshot()
	check(not s.start_skill("ember") and s.snapshot()==before,"duplicate skill activation is atomic")
	s.rally_remaining=6
	check(is_equal_approx(s.attack_damage(),11*1.35),"Pack Rally applies exactly one 35-percent player damage multiplier")
	s.frontier=1001
	check(is_equal_approx(s.attack_damage(),11*1.65*1.35),"rally and earned-tier power each apply once")
	s.tick_commands(1)
	check(is_equal_approx(s.skill_cooldowns.ember,17) and is_equal_approx(s.rally_remaining,5),"cooldown and rally tick using simulation time")
	before=s.snapshot();s.tick_commands(-1);s.tick_commands(NAN);s.tick_commands(INF)
	check(s.snapshot()==before,"invalid elapsed time cannot mutate command timers")
	s.tick_commands(100)
	check(s.skill_cooldowns.ember==0 and s.rally_remaining==0,"expired timers clamp to zero")
	s.set_companion_mode("passive")
	check(not s.start_skill("ember"),"Passive stance blocks skill starts")
	before=s.snapshot();s.set_companion_mode("unknown")
	check(s.snapshot()==before,"invalid stance rejected atomically")
	s=SquadState.new()
	for id in GearCatalog.ids(): s.obtain(id)
	var owned:=s.gear.duplicate(true);var wallet:=s.coins;var materials:=s.inventory.duplicate(true)
	s.best_loadout("spear")
	check(s.loadout.main=="iron_spear" and s.loadout.off=="","best spear setup respects two-handed restriction")
	check(s.gear==owned and s.coins==wallet and s.inventory==materials,"automatic setup never buys, consumes or loses items")
	s.best_loadout("sword")
	check(s.loadout.main=="iron_sword" and s.loadout.off=="iron_shield","best sword setup chooses best owned compatible pair")
	for slot in ["head","chest","hands","legs","boots"]:
		check(s.loadout[slot]=="iron_"+slot,"best setup selects best owned armour: "+slot)
	before=s.snapshot();s.best_loadout("bow")
	check(s.snapshot()==before,"unsupported setup changes nothing")
	s=SquadState.new();s.gear.erase("scout_spear");before=s.snapshot();s.best_loadout("spear")
	check(s.snapshot()==before,"missing requested weapon rejects entire setup")
	s.obtain("scout_sword");s.set_favourite("scout_sword");before=s.snapshot()
	s.dispose("scout_sword",true);s.dispose("scout_sword",false)
	check(s.snapshot()==before,"favourites protect spare copies from sale and salvage")
	s.set_favourite("scout_sword");s.dispose("scout_sword",true)
	check(s.owned("scout_sword")==1 and s.worn("scout_sword"),"unprotect restores spare disposal without deleting worn copy")
	before=s.snapshot();s.set_favourite("iron_sword")
	check(s.snapshot()==before,"unowned items cannot be favourited")
	var old:=envelope(GearState.new(),7)
	var old_copy:=old.duplicate(true)
	var migrated:=SquadSave.migrate_m7(old)
	check(SquadSave.valid(migrated) and old==old_copy,"M7 migration validates without changing source")
	for field in old.state:
		check(migrated.state[field]==old.state[field],"M7 import preserves field: "+str(field))
	check(migrated.state.companion_mode=="assist" and migrated.state.skill_cooldowns.ember==0,"M7 import adds safe command defaults")
	check(SquadSave.migrate_m7({}).is_empty(),"malformed migration rejected")
	s=SquadState.new();s.set_favourite("scout_spear");s.start_skill("ember");s.rally_remaining=5
	var data:=envelope(s)
	check(SquadSave.valid(data),"fresh M8 checkpoint with timers and favourites validates")
	for bad_kind in ["mode","missing","extra","negative","nan","infinite","too_long","string","locked","rally","duplicate","unknown","unowned","version"]:
		var bad:=data.duplicate(true)
		match bad_kind:
			"mode": bad.state.companion_mode="hunt_everything"
			"missing": bad.state.skill_cooldowns.erase("tide")
			"extra": bad.state.skill_cooldowns.ghost=0
			"negative": bad.state.skill_cooldowns.ember=-1
			"nan": bad.state.skill_cooldowns.ember=NAN
			"infinite": bad.state.skill_cooldowns.ember=INF
			"too_long": bad.state.skill_cooldowns.ember=19
			"string": bad.state.skill_cooldowns.ember="5"
			"locked": bad.state.skill_cooldowns.tide=1
			"rally": bad.state.rally_remaining=7
			"duplicate": bad.state.favourites=["scout_spear","scout_spear"]
			"unknown": bad.state.favourites=["ghost"]
			"unowned": bad.state.favourites=["iron_sword"]
			"version": bad.version=9
		check(not SquadSave.valid(bad),"invalid M8 save rejected: "+bad_kind)
	check(SquadSave.SQUAD_PATH!=GearSave.GEAR_PATH,"M8 checkpoint cannot overwrite M7 by default")

func place(position: Vector3) -> void:
	world.player.cancel_action()
	world.player.global_position=WorldNavigation.nearest(world.player,position)+Vector3(0,0.1,0)
	world.player.velocity=Vector3.ZERO
	world.companion.global_position=world.player.global_position+Vector3(1.5,0,1)
	world.companion.velocity=Vector3.ZERO
	world.hud.modal.hide();world.hud.atlas_panel.hide();world.hud.gear_panel.hide()
	world.camera_controller.setup(world.player)
	await frames(5)

func skill_fixture(id: String,boss: bool=false) -> SquadEnemy:
	world.player.cancel_action()
	world.player.set_physics_process(false)
	world.fstate.companion_mode="assist"
	world.fstate.skill_cooldowns[id]=0.0
	world.fstate.rally_remaining=0.0
	world.fstate.active_companion=id
	world.apply_active_companion()
	world._spawn_stage(10 if boss else 1,world.zone_serial)
	var target:=world.enemies[0] as SquadEnemy
	target.set_physics_process(false);target.health=500;target.max_health=500
	world.player.global_position=target.global_position+Vector3(0,0,4)
	world.companion.global_position=target.global_position+Vector3(0,0,2.2)
	world.companion.velocity=Vector3.ZERO;world.companion.attack_cooldown=999
	world.player.combat_target=target
	world.camera_controller.setup(world.player)
	return target

func wait_skill(limit: int=130) -> void:
	for _i in range(limit):
		await frames(1)
		if not world.command_queued and world.companion.skill_id.is_empty(): return

func run() -> void:
	print("[Primalbound World] M8 companion commands and equipment regression")
	get_tree().root.size=Vector2i(1280,720)
	unit_tests()
	world=load("res://scenes/squad.tscn").instantiate()
	world.process_mode=Node.PROCESS_MODE_PAUSABLE
	add_child(world)
	for _i in range(700):
		await frames(1)
		if world.ready_for_play: break
	check(world.ready_for_play and world.testing,"M8 boots in isolated test mode")
	if not world.ready_for_play: get_tree().quit(1);return
	check(world.fstate is SquadState and world.player is SquadPlayer and world.companion is SquadCompanion,"M8 actors and state are integrated")
	check(world.hud is SquadHUD and world.hud.skill_button!=null,"companion action bar exists")
	var before: Dictionary=world.fstate.snapshot()
	check(not world.queue_companion_skill() and world.fstate.snapshot()==before,"no-target skill consumes nothing")
	key(KEY_V)
	check(world.fstate.companion_mode=="passive","physical mapped stance input selects Passive")
	key(KEY_V)
	check(world.fstate.companion_mode=="assist","physical mapped stance input restores Assist")
	world.hud.toggle_gear();await frames(8)
	check(world.hud.gear_panel.visible,"equipment screen opens with new controls")
	world.fstate.obtain("iron_sword");world.fstate.obtain("bone_shield");world.hud._refresh_gear();await frames(3)
	click(world.hud.sword_setup);await frames(3)
	check(world.fstate.loadout.main=="iron_sword" and world.fstate.loadout.off=="bone_shield","physical best-setup button equips owned gear")
	world.hud.item_list.select(world.hud.displayed_ids.find("scout_spear"));world.hud._item_selected()
	click(world.hud.favourite_button);await frames(2)
	check(world.fstate.favourites.has("scout_spear") and world.hud.salvage_button.disabled,"physical favourite button protects selected gear in UI")
	before=world.fstate.snapshot();key(KEY_V);key(KEY_Q)
	check(world.fstate.snapshot()==before and not world.command_queued,"equipment overlay blocks combat hotkeys")
	world.hud.gear_panel.hide()
	# Explicit progression fixtures unlock each companion; this is not a human campaign playthrough.
	world.fstate.frontier=11;world.fstate.claim_companion("cinder")
	world.fstate.landmarks.assign([0,1,2]);world.fstate.dungeon_claims.assign([0])
	world.fstate.map_landmarks.assign([0,1,2]);world.fstate.map_dungeons.assign([0]);world.fstate.map_visits.assign([0,1,2])
	world.fstate.claim_companion("tide")
	var enemy:=skill_fixture("ember")
	await frames(2)
	var base_damage: float=world.fstate.attack_damage()
	var hits: int=world.companion.skill_hits
	key(KEY_Q)
	check(world.command_queued and not world.queue_companion_skill(),"physical Q queues one command and rejects repeated activation")
	await frames(5)
	check(world.fstate.rally_remaining==0,"Pack Rally has a real wind-up")
	await wait_skill()
	check(world.companion.skill_hits==hits+1 and world.fstate.rally_remaining>5,"Ember rally resolves once")
	check(is_equal_approx(world.fstate.attack_damage(),base_damage*1.35),"live explorer damage uses rally bonus")
	check(float(world.fstate.skill_cooldowns.ember)>16 and not world.queue_companion_skill(),"cooldown prevents immediate skill reuse")
	world.companion.attack_cooldown=0
	var hp: float=enemy.health
	await frames(24)
	check(is_equal_approx(hp-enemy.health,world.companion.attack_power*1.35),"ordinary companion strike receives rally once")
	world.companion.attack_cooldown=999;world.companion.pending_hit=null
	var cooldown: float=world.fstate.skill_cooldowns.ember
	get_tree().paused=true
	for _i in range(25): await get_tree().process_frame
	check(world.fstate.skill_cooldowns.ember==cooldown,"pause freezes skill cooldown")
	get_tree().paused=false
	# Breaker Bite must cancel both a pending direct attack and an area telegraph.
	enemy=skill_fixture("cinder",true);await frames(2)
	enemy.windup=1.7;enemy.melee_pending=true;enemy.warning_ring.show()
	hits=world.companion.skill_hits;hp=enemy.health
	check(world.queue_companion_skill(),"Cinder command accepted")
	await frames(6)
	check(enemy.health==hp,"Breaker Bite does not apply damage on keypress")
	await wait_skill()
	check(world.companion.skill_hits==hits+1 and is_equal_approx(hp-enemy.health,world.companion.attack_power*2),"Breaker Bite applies one double-strength companion hit")
	check(enemy.windup==0 and not enemy.melee_pending and not enemy.warning_ring.visible,"interrupt clears pending melee and stomp damage")
	check(enemy.stagger_remaining>0 and enemy.stagger_remaining<=0.65,"guardians receive a shorter stagger")
	enemy.set_physics_process(true);enemy.hit_damage=0
	await frames(100)
	check(enemy.stagger_remaining==0,"stagger expires in gameplay")
	# Hamstring status and expiry affect movement, not a global time scale.
	enemy=skill_fixture("tide");await frames(2)
	hp=enemy.health;check(world.queue_companion_skill(),"Tide command accepted")
	await wait_skill()
	check(is_equal_approx(hp-enemy.health,world.companion.attack_power*1.5),"Hamstring applies one 1.5x strike")
	check(enemy.slow_remaining==4 and is_equal_approx(enemy.movement_multiplier(),0.5),"Hamstring halves movement for four seconds")
	enemy.set_physics_process(true);enemy.hit_damage=0
	await frames(245)
	check(enemy.slow_remaining==0 and enemy.movement_multiplier()==1,"enemy movement recovers when slow expires")
	# A wall inserted during wind-up prevents the hit; there is no through-wall damage.
	enemy=skill_fixture("tide");await frames(2)
	world.queue_companion_skill();await frames(3)
	hp=enemy.health;hits=world.companion.skill_hits
	var wall:=VisualFactory.add_static_box(world,"SkillBlocker",Vector3(5,3,0.4),enemy.global_position+Vector3(0,1.5,1.1),Color.GRAY,1)
	await wait_skill()
	check(enemy.health==hp and world.companion.skill_hits==hits,"line-of-sight obstruction cancels impact damage")
	check(float(world.fstate.skill_cooldowns.tide)>0,"a missed committed cast retains its cooldown")
	wall.queue_free();await frames(3)
	# Navigation approach uses actual movement; the command is not a remote damage button.
	enemy=skill_fixture("cinder");world.companion.global_position=enemy.global_position+Vector3(-8,0,0)
	world.companion.velocity=Vector3.ZERO
	await frames(2)
	var starting_position: Vector3=world.companion.global_position
	hp=enemy.health;check(world.queue_companion_skill(),"skill can approach a nearby target")
	await wait_skill(290)
	check(enemy.health<hp and world.companion.global_position.distance_to(starting_position)>3,"companion navigates into melee range before skill impact")
	cooldown=world.fstate.skill_cooldowns.cinder;world.apply_active_companion()
	check(world.fstate.skill_cooldowns.cinder==cooldown,"reapplying companion profile does not reset its skill timer")
	enemy=skill_fixture("tide");await frames(2)
	world.queue_companion_skill();await frames(3);hp=enemy.health
	enemy.global_position+=Vector3(8,0,0)
	await wait_skill()
	check(enemy.health==hp and enemy.slow_remaining==0,"out-of-range impact misses without applying a status")
	enemy=skill_fixture("cinder");world.player.global_position=enemy.global_position+Vector3(0,0,30)
	await frames(2);world.queue_companion_skill();await frames(3)
	check(world.fstate.skill_cooldowns.cinder==0 and world.companion.skill_id.is_empty(),"out-of-range request is rejected before consuming cooldown")

	# New movement commands cancel the whole wind-up and cannot keep a delayed hit.
	enemy=skill_fixture("cinder");await frames(2)
	world.queue_companion_skill();await frames(3);hp=enemy.health
	world.player.set_destination(world.player.global_position+Vector3(3,0,0))
	await frames(45)
	check(enemy.health==hp and world.companion.skill_id.is_empty(),"click-to-move cancellation prevents delayed skill damage")
	check(float(world.fstate.skill_cooldowns.cinder)>0,"movement cancellation does not reset committed cooldown")
	enemy=skill_fixture("tide");await frames(2)
	world.set_companion_stance("passive");world.companion.attack_cooldown=0;hp=enemy.health
	await frames(100)
	check(enemy.health==hp and not world.queue_companion_skill(),"Passive stance prevents normal and special attacks")
	key(KEY_V);await frames(100)
	check(enemy.health<hp,"Assist resumes companion support")
	world.fstate.skill_cooldowns.tide=0;world.queue_companion_skill();await frames(2);key(KEY_X)
	check(world.fstate.companion_mode=="passive" and world.player.combat_target==null and world.companion.skill_id.is_empty(),"Recall cancels the fight and cast, then follows passively")
	# Gear changes remain unavailable during actual combat.
	world.fstate.companion_mode="assist";world.player.combat_target=enemy;enemy.engaged=true
	before=world.fstate.snapshot();world.gear_action("best","spear");world.gear_action("favourite","scout_sword")
	check(world.fstate.snapshot()==before,"new gear tools respect combat restrictions")
	world.hud.refresh()
	check(world.hud.target_panel.visible,"engaged target health panel is visible")
	enemy.windup=1.4;world.hud.refresh()
	check(world.hud.target_state.text.contains("STOMP IN") and world.hud.stomp_meter.visible,"target HUD exposes ground-attack countdown")
	# Full live encounter: normal player input and companion skill participate in victory.
	world.player.cancel_action();enemy.free();world.enemies.clear()
	world.fstate.restore(SquadState.new().snapshot());world.apply_active_companion();world.player.sync_equipment()
	world.player.set_physics_process(true);world.player.health=100
	await place(world.camps()[0])
	check(world.begin_stage(0),"live stage starts at physical marker")
	await frames(4);enemy=world.enemies[0]
	world.player.attack(enemy);world.queue_companion_skill()
	for _i in range(1000):
		await frames(1)
		if enemy.dead: break
	check(enemy.dead and world.fstate.frontier==2 and enemy.damage_from_companion>0,"live sword combat with companion skill clears stage once")
	var earned: Dictionary=world.fstate.snapshot();enemy.defeat()
	check(world.fstate.snapshot()==earned,"duplicate death callback cannot duplicate rewards")
	world.player.cancel_action();await frames(3)
	# Preserve command timers through travel rather than granting free cooldown resets.
	world.fstate.skill_cooldowns.ember=12;world.fstate.set_favourite("scout_spear")
	world.fstate.set_companion_mode("passive")
	check(world.request_travel(10,19),"Tier 10 exploration remains reachable")
	for _i in range(700):
		await frames(1)
		if not world.transitioning: break
	check(world.tier==10 and world.region==19 and float(world.fstate.skill_cooldowns.ember)>10,"travel retains cooldown instead of resetting it")
	check(world.fstate.favourites.has("scout_spear") and world.fstate.companion_mode=="passive","travel retains favourites and command mode")
	# New enemy subclass is used by earned-tier dungeons as well as outdoor fights.
	check(world.request_travel(1,0),"return from Tier 10 remains available")
	for _i in range(700):
		await frames(1)
		if not world.transitioning: break
	await world._switch_zone(0,true)
	check(world.enemies.size()==3,"earned-tier dungeon retains both sentries and guardian")
	var new_types:=true
	for sentry in world.enemies:
		new_types=new_types and sentry is SquadEnemy
		sentry.set_physics_process(false)
	check(new_types,"dungeon enemies support the new companion status effects")
	await world._switch_zone(0,false)
	world.fstate.skill_cooldowns.ember=12
	world.request_travel(10,19)
	for _i in range(700):
		await frames(1)
		if not world.transitioning: break
	var data: Dictionary=world.snapshot()
	check(SquadSave.valid(data),"live M8 snapshot validates after Tier 10 travel")
	clean(TEST_PATH)
	var store:=SquadSave.new()
	check(store.write_save(data,TEST_PATH),"M8 atomic checkpoint writes")
	var loaded:=store.load_save(TEST_PATH)
	check(SquadSave.valid(loaded) and loaded.state.loadout==data.state.loadout and loaded.state.skill_cooldowns==data.state.skill_cooldowns,"save roundtrip preserves equipment and exact cooldown values")
	check(store.write_save(data,TEST_PATH),"second write retains valid M8 backup")
	var backup_text:=FileAccess.get_file_as_string(TEST_PATH+".bak")
	var bad:=data.duplicate(true);bad.state.skill_cooldowns.ember=-1
	check(not store.write_save(bad,TEST_PATH) and FileAccess.get_file_as_string(TEST_PATH+".bak")==backup_text,"invalid save cannot replace known-good backup")
	var corrupt:=FileAccess.open(TEST_PATH,FileAccess.WRITE);corrupt.store_string("{broken");corrupt.close()
	loaded=store.load_save(TEST_PATH)
	check(store.recovered_backup and SquadSave.valid(loaded),"corrupt primary recovers known-good M8 backup")
	check(store.write_save(data,TEST_PATH),"restore checkpoint for separate-process test")
	world.fstate.companion_mode="assist";world.fstate.favourites.clear()
	check(world.apply_snapshot(data),"valid saved M8 state restores")
	for _i in range(700):
		await frames(1)
		if not world.transitioning: break
	check(world.fstate.companion_mode=="passive" and world.fstate.favourites==data.state.favourites and world.tier==10,"restore retains commands, favourite protection and map")
	# Runtime import transaction uses dedicated fixture paths, never personal saves.
	clean(OLD_PATH);clean(IMPORT_PATH)
	var old_data:=envelope(GearState.new(),7)
	old_data.state.gear["iron_sword"]=1;old_data.state.loadout.main="iron_sword"
	check(GearSave.new().write_save(old_data,OLD_PATH),"M7 fixture checkpoint writes")
	var old_bytes:=FileAccess.get_file_as_string(OLD_PATH)
	before=world.fstate.snapshot()
	check(not world._import_m7_checkpoint(OLD_PATH,"user://m8_missing_directory/target.json") and world.fstate.snapshot()==before,"failed import write leaves running state unchanged")
	check(world._import_m7_checkpoint(OLD_PATH,IMPORT_PATH),"runtime import durably writes migrated M7 before applying it")
	for _i in range(700):
		await frames(1)
		if not world.transitioning: break
	check(world.fstate.loadout.main=="iron_sword" and FileAccess.get_file_as_string(OLD_PATH)==old_bytes,"M7 import preserves equipped gear and original source bytes")
	check(not world._import_m7_checkpoint(OLD_PATH,OLD_PATH),"import cannot overwrite its own source")
	clean(OLD_PATH);clean(IMPORT_PATH)
	world.free()
	await frames(3)
	print("[Primalbound World] SQUAD %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL",checks])
	get_tree().quit(0 if failures.is_empty() else 1)
