extends "res://scripts/frontier_trade/frontier_trade_world.gd"
## M14: active settlement raids and supply improvements over the M13 trade network.

var raid_active:=false
var raid_map:=-1
var raid_integrity:=100
var raid_total:=0
var raid_defeated:=0
var raid_breaches:=0
var raid_defense_clock:=0.0
var raid_enemies:Array[FrontierRaidEnemy]=[]

func _ready()->void:
	process_mode=Node.PROCESS_MODE_PAUSABLE;name="PrimalboundFrontierSiege"
	fstate=FrontierSiegeState.new();frontier_store=FrontierSiegeSave.new();state=fstate
	var args:=OS.get_cmdline_user_args()
	testing=(
		args.has("--frontier-siege-test") or args.has("--frontier-siege-reload") or args.has("--frontier-siege-capture") or
		args.has("--frontier-trade-test") or args.has("--frontier-trade-reload") or args.has("--frontier-trade-capture") or
		args.has("--frontier-home-test") or args.has("--frontier-home-reload") or args.has("--frontier-home-capture") or
		args.has("--settlement-test") or args.has("--settlement-reload") or args.has("--settlement-capture") or
		args.has("--homestead-test") or args.has("--homestead-reload") or args.has("--homestead-capture") or
		args.has("--wasd-test") or args.has("--riding-test") or args.has("--riding-reload") or args.has("--riding-capture") or
		args.has("--squad-test") or args.has("--squad-reload") or args.has("--squad-capture") or args.has("--gear-test") or args.has("--gear-reload") or args.has("--gear-capture") or
		args.has("--expedition-test") or args.has("--expedition-reload") or args.has("--expedition-capture") or args.has("--expedition-travel-test") or args.has("--frontier-reload") or args.has("--frontier-capture") or args.has("--sanctuary-test") or args.has("--sanctuary-reload") or args.has("--sanctuary-capture")
	)
	_create_environment();_build_zone();_create_actors();_add_companion_pick_area()
	player.state=fstate;player.move_speed=8.0;player.acceleration=24.0;player.chase_distance=85;companion.teleport_distance=38
	apply_active_companion();_reset_actor_positions();_create_camera();camera_controller.max_zoom=38;camera_controller.min_zoom=7;camera_controller.set_zoom(26)
	hud=FrontierSiegeHUD.new();add_child(hud);hud.setup(self)
	audio=FeedbackAudio.new();audio.world=self;add_child(audio);feedback=InteractionFeedback.new();feedback.world=self;add_child(feedback)
	player.status_changed.connect(_on_status_audio);fstate.changed.connect(_on_progress_changed);(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
	get_tree().auto_accept_quit=false
	if not await _await_navigation():return
	ready_for_play=true
	if not testing:load_progress(false)

func can_change_gear()->bool:
	return not raid_active and super.can_change_gear()

func snapshot()->Dictionary:
	var p:=player.global_position
	return {"version":FrontierSiegeSave.FRONTIER_SIEGE_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual:bool=true)->bool:
	if raid_active:
		if manual:player.emit_status("Finish the active settlement raid before saving.")
		return false
	if transitioning or not ready_for_play or pending_spawn or in_combat():
		if manual:player.emit_status("Leave combat before saving. Your last checkpoint is safe.")
		return false
	if testing:return true
	if save_blocked:
		if manual:player.emit_status("Unreadable M14 save protected. New expedition requires confirmation.")
		return false
	var ok:=frontier_store.write_save(snapshot(),FrontierSiegeSave.FRONTIER_SIEGE_PATH)
	hud.save_status="M14 saved locally / "+Time.get_time_string_from_system() if ok else "SAVE FAILED / Previous save retained"
	if manual or not ok:player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual:bool=true)->bool:
	if raid_active or transitioning or pending_spawn or in_combat():return false
	var data:=frontier_store.load_save(FrontierSiegeSave.FRONTIER_SIEGE_PATH)
	if data.is_empty():
		save_blocked=FileAccess.file_exists(FrontierSiegeSave.FRONTIER_SIEGE_PATH) or FileAccess.file_exists(FrontierSiegeSave.FRONTIER_SIEGE_PATH+".bak")
		if manual or save_blocked:player.emit_status(frontier_store.last_error)
		return false
	save_blocked=false;return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
	if not FrontierSiegeSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
	transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func _restore_progress(data:Dictionary)->void:
	_end_ride(player.global_position);command_queued=false;(companion as SquadCompanion).cancel_skill(false);_clear_raid_runtime()
	fstate.restore(data.state);tier=int(data.tier);await _switch_zone(int(data.region),false,false)
	if transitioning:return
	if not data.dungeon:
		var p:=Vector3(float(data.position[0]),float(data.position[1]),float(data.position[2]));player.global_position=WorldNavigation.nearest(player,p)+Vector3(0,0.1,0);companion.global_position=WorldNavigation.nearest(player,player.global_position+Vector3(2,0,1))+Vector3(0,0.2,0)
	player.health=float(data.health);apply_active_companion();player.sync_equipment();camera_controller.setup(player)
	hud.save_status="M14 backup recovered" if frontier_store.recovered_backup else "M14 checkpoint loaded";player.emit_status(hud.save_status+" / raids, storage upgrades, supply crafting and M13 network restored.")

func import_m13()->bool:
	if testing or not can_change_gear():return false
	var old:=FrontierTradeSave.new().load_save(FrontierTradeSave.FRONTIER_TRADE_PATH);var data:=FrontierSiegeSave.migrate_m13(old)
	if data.is_empty():player.emit_status("No valid M13 checkpoint found. Nothing was changed.");return false
	if not frontier_store.write_save(data,FrontierSiegeSave.FRONTIER_SIEGE_PATH):player.emit_status(frontier_store.last_error);return false
	save_blocked=false;return apply_snapshot(data)

func import_m12()->bool:return false

func new_expedition()->void:
	if not can_change_gear():return
	save_blocked=false;_clear_raid_runtime();fstate.restore(FrontierSiegeState.new().snapshot());tier=1;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
	await _switch_zone(0,false);apply_active_companion();player.sync_equipment();save_progress(true)

func _build_town()->void:
	super._build_town()
	if not in_dungeon:FrontierSiegeArt.dress(self)

func request_travel(target_tier:int,target_region:int)->bool:
	if raid_active:player.emit_status("Repel the settlement raid before travelling.");return false
	return super.request_travel(target_tier,target_region)

func request_zone(index:int,dungeon:bool)->bool:
	if raid_active:player.emit_status("Repel the settlement raid before changing zones.");return false
	return super.request_zone(index,dungeon)

func storage_expand()->bool:
	if not can_change_gear() or not village_near():player.emit_status("Approach this map's Homestead Board on foot.");return false
	var ok:=(fstate as FrontierSiegeState).buy_storage_upgrade();player.emit_status(fstate.last_result)
	if ok:save_progress(false)
	return ok

func guard_action(id:String,enabled:bool)->bool:
	if not can_change_gear() or not village_near():return false
	var ok:=(fstate as FrontierSiegeState).assign_guard(id,enabled);player.emit_status(fstate.last_result)
	if ok:save_progress(false)
	return ok

func raid_resolved()->int:return raid_defeated+raid_breaches

func raid_status()->String:
	if not raid_active:return "No active raid"
	return "Integrity %d / resolved %d of %d" % [raid_integrity,raid_resolved(),raid_total]

func raid_start(manual:bool=false)->bool:
	if raid_active or in_dungeon or transitioning or pending_spawn or is_riding() or in_combat():return false
	var s:=fstate as FrontierSiegeState
	if not s._has_home_and_store(s.active_map_id()):player.emit_status("Build a Hearth House and Storehouse before defending a settlement.");return false
	if player.global_position.distance_to(HomesteadCatalog.BOARD)>35:player.emit_status("Return near the Homestead Board before a raid can begin.");return false
	if not manual and s.raid_clock()<s.raid_interval():return false
	raid_active=true;raid_map=s.active_map_id();raid_integrity=100;raid_defeated=0;raid_breaches=0;raid_defense_clock=0.4;raid_total=s.raid_wave_size();raid_enemies.clear()
	player.cancel_action();command_queued=false;(companion as SquadCompanion).cancel_skill(false);hud.modal.hide()
	var center:=HomesteadCatalog.BOARD
	for i in range(raid_total):
		var angle:=TAU*float(i)/float(raid_total)+0.35;var spawn:=center+Vector3(cos(angle)*24,0,sin(angle)*24)
		var enemy:=_make_raid_enemy(i);enemy.adventure=self;enemy.raid_target=center;enemy.raid_index=i;enemy.enemy_id="raid_%d_%d"%[raid_map,i];enemy.boss=i==raid_total-1 and tier>=4
		enemy.display_name=FrontierSiegeCatalog.raid_enemy_name(region,enemy.boss);enemy.configured_hp=(42.0+tier*12.0)*(1.6 if enemy.boss else 1.0);enemy.hit_damage=4.0+tier*0.7;enemy.position=spawn
		enemy.set_meta("raid_enemy",true);zone_root.add_child(enemy);enemies.append(enemy);raid_enemies.append(enemy)
	player.emit_status("RAID! %d attackers are advancing on %s. Defend the Homestead Board." % [raid_total,ExpeditionCatalog.TOWNS[region]])
	record_event("RAID START / %s / %d attackers" % [ExpeditionCatalog.map_title(tier,region),raid_total]);return true

func raid_breach(enemy:FrontierRaidEnemy)->void:
	if not raid_active or not is_instance_valid(enemy) or enemy.dead:return
	enemy.dead=true;enemy.collision_layer=0;enemy.velocity=Vector3.ZERO;enemy.visual.set_dead(true);enemy.label.text=enemy.display_name+"\nBREACHED"
	raid_breaches+=1;raid_integrity=maxi(0,raid_integrity-(fstate as FrontierSiegeState).raid_breach_damage())
	player.emit_status("Settlement breach! Integrity %d/100." % raid_integrity);_raid_check_complete()

func encounter_defeated(enemy:FrontierEnemy)->void:
	if is_instance_valid(enemy) and enemy.has_meta("raid_enemy"):
		if enemy.has_meta("raid_counted"):return
		enemy.set_meta("raid_counted",true);raid_defeated+=1;record_event("RAID / %s defeated"%enemy.display_name);_raid_check_complete();return
	super.encounter_defeated(enemy)

func _raid_check_complete()->void:
	if not raid_active:return
	if raid_integrity<=0:_finish_raid(false)
	elif raid_resolved()>=raid_total:_finish_raid(true)

func _finish_raid(success:bool)->void:
	if not raid_active:return
	var s:=fstate as FrontierSiegeState;s.record_raid_result(success,raid_breaches,raid_map);var result:=s.last_result
	for enemy in raid_enemies:
		if is_instance_valid(enemy) and not enemy.dead:enemy.queue_free()
	raid_active=false;raid_enemies.clear();raid_total=0;raid_map=-1;player.cancel_action();player.emit_status(result);record_event(("RAID WON / " if success else "RAID LOST / ")+result);save_progress(false);hud.refresh()

func _clear_raid_runtime()->void:
	for enemy in raid_enemies:
		if is_instance_valid(enemy):enemy.queue_free()
	raid_active=false;raid_map=-1;raid_integrity=100;raid_total=0;raid_defeated=0;raid_breaches=0;raid_enemies.clear()

func _physics_process(delta:float)->void:
	super._physics_process(delta)
	if not ready_for_play or transitioning or get_tree().paused or in_dungeon:return
	var s:=fstate as FrontierSiegeState
	if raid_active:
		raid_defense_clock-=delta
		if raid_defense_clock<=0:
			raid_defense_clock=2.0;var damage:=s.defense_volley_damage(raid_map)
			if damage>0:
				var target:FrontierRaidEnemy=null;var best:=INF
				for enemy in raid_enemies:
					if is_instance_valid(enemy) and not enemy.dead:
						var d:=enemy.global_position.distance_to(HomesteadCatalog.BOARD)
						if d<best:best=d;target=enemy
				if is_instance_valid(target):target.take_damage(damage,false)
		return
	if testing or is_riding() or in_combat() or player.global_position.distance_to(HomesteadCatalog.BOARD)>35:return
	if not s._has_home_and_store(s.active_map_id()):return
	if s.advance_raid_clock(delta) and not raid_active:raid_start(false)

func _make_raid_enemy(_index:int)->FrontierRaidEnemy:return FrontierRaidEnemy.new()
