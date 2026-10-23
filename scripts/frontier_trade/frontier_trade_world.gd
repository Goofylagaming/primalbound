extends "res://scripts/frontier_home/frontier_home_world.gd"
## M13: caravans, specialists, reputation, regional identity and defence groundwork.

func _ready() -> void:
	process_mode=Node.PROCESS_MODE_PAUSABLE
	name="PrimalboundFrontierTrade"
	fstate=FrontierTradeState.new();frontier_store=FrontierTradeSave.new();state=fstate
	var args:=OS.get_cmdline_user_args()
	testing=(
		args.has("--frontier-trade-test") or args.has("--frontier-trade-reload") or args.has("--frontier-trade-capture") or
		args.has("--frontier-home-test") or args.has("--frontier-home-reload") or args.has("--frontier-home-capture") or
		args.has("--settlement-test") or args.has("--settlement-reload") or args.has("--settlement-capture") or
		args.has("--homestead-test") or args.has("--homestead-reload") or args.has("--homestead-capture") or
		args.has("--wasd-test") or args.has("--riding-test") or args.has("--riding-reload") or args.has("--riding-capture") or
		args.has("--squad-test") or args.has("--squad-reload") or args.has("--squad-capture") or
		args.has("--gear-test") or args.has("--gear-reload") or args.has("--gear-capture") or
		args.has("--expedition-test") or args.has("--expedition-reload") or args.has("--expedition-capture") or args.has("--expedition-travel-test") or
		args.has("--frontier-reload") or args.has("--frontier-capture") or args.has("--sanctuary-test") or args.has("--sanctuary-reload") or args.has("--sanctuary-capture")
	)
	_create_environment();_build_zone();_create_actors();_add_companion_pick_area()
	player.state=fstate;player.move_speed=8.0;player.acceleration=24.0;player.chase_distance=85;companion.teleport_distance=38
	apply_active_companion();_reset_actor_positions();_create_camera();camera_controller.max_zoom=38;camera_controller.min_zoom=7;camera_controller.set_zoom(26)
	hud=FrontierTradeHUD.new();add_child(hud);hud.setup(self)
	audio=FeedbackAudio.new();audio.world=self;add_child(audio)
	feedback=InteractionFeedback.new();feedback.world=self;add_child(feedback)
	player.status_changed.connect(_on_status_audio);fstate.changed.connect(_on_progress_changed);(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
	get_tree().auto_accept_quit=false
	if not await _await_navigation():return
	ready_for_play=true
	if not testing:load_progress(false)

func snapshot() -> Dictionary:
	var p:=player.global_position
	return {"version":FrontierTradeSave.FRONTIER_TRADE_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual: bool=true) -> bool:
	if transitioning or not ready_for_play or pending_spawn or in_combat():
		if manual:player.emit_status("Leave combat before saving. Your last checkpoint is safe.")
		return false
	if testing:return true
	if save_blocked:
		if manual:player.emit_status("Unreadable M13 save protected. New expedition requires confirmation.")
		return false
	var ok:=frontier_store.write_save(snapshot(),FrontierTradeSave.FRONTIER_TRADE_PATH)
	hud.save_status="M13 saved locally / "+Time.get_time_string_from_system() if ok else "SAVE FAILED / Previous save retained"
	if manual or not ok:player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual: bool=true) -> bool:
	if transitioning or pending_spawn or in_combat():return false
	var data:=frontier_store.load_save(FrontierTradeSave.FRONTIER_TRADE_PATH)
	if data.is_empty():
		save_blocked=FileAccess.file_exists(FrontierTradeSave.FRONTIER_TRADE_PATH) or FileAccess.file_exists(FrontierTradeSave.FRONTIER_TRADE_PATH+".bak")
		if manual or save_blocked:player.emit_status(frontier_store.last_error)
		return false
	save_blocked=false;return apply_snapshot(data)

func apply_snapshot(data: Dictionary) -> bool:
	if not FrontierTradeSave.valid(data) or transitioning or pending_spawn or in_combat():return false
	transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func _restore_progress(data: Dictionary) -> void:
	_end_ride(player.global_position);command_queued=false;(companion as SquadCompanion).cancel_skill(false)
	fstate.restore(data.state);tier=int(data.tier);await _switch_zone(int(data.region),false,false)
	if transitioning:return
	if not data.dungeon:
		var p:=Vector3(float(data.position[0]),float(data.position[1]),float(data.position[2]))
		player.global_position=WorldNavigation.nearest(player,p)+Vector3(0,0.1,0);companion.global_position=WorldNavigation.nearest(player,player.global_position+Vector3(2,0,1))+Vector3(0,0.2,0)
	player.health=float(data.health);apply_active_companion();player.sync_equipment();camera_controller.setup(player)
	hud.save_status="M13 backup recovered" if frontier_store.recovered_backup else "M13 checkpoint loaded"
	player.emit_status(hud.save_status+" / caravans, specialists, reputation and homesteads restored.")

func import_m12() -> bool:
	if testing or not can_change_gear():return false
	var old:=FrontierHomesteadSave.new().load_save(FrontierHomesteadSave.FRONTIER_HOME_PATH)
	var data:=FrontierTradeSave.migrate_m12(old)
	if data.is_empty():player.emit_status("No valid M12 checkpoint found. Nothing was changed.");return false
	if not frontier_store.write_save(data,FrontierTradeSave.FRONTIER_TRADE_PATH):player.emit_status(frontier_store.last_error);return false
	save_blocked=false;return apply_snapshot(data)

func import_m11() -> bool:return false

func new_expedition() -> void:
	if not can_change_gear():return
	save_blocked=false;fstate.restore(FrontierTradeState.new().snapshot());tier=1;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
	await _switch_zone(0,false);apply_active_companion();player.sync_equipment();save_progress(true)

func _build_town() -> void:
	super._build_town()
	if not in_dungeon:FrontierTradeArt.dress(self)

func specialist_action(id: String,role: String) -> bool:
	if not can_change_gear() or not village_near():player.emit_status("Approach this map's Homestead Board on foot.");return false
	var ok:=(fstate as FrontierTradeState).assign_specialist(id,role);player.emit_status(fstate.last_result)
	if ok:save_progress(false)
	return ok

func trade_create(destination: int,item: String,amount: int) -> bool:
	if not can_change_gear() or not village_near():player.emit_status("Approach this map's Homestead Board on foot.");return false
	var ok:=(fstate as FrontierTradeState).create_route(destination,item,amount);player.emit_status(fstate.last_result)
	if ok:save_progress(false)
	return ok

func trade_toggle(index: int) -> bool:
	if not can_change_gear() or not village_near():return false
	var ok:=(fstate as FrontierTradeState).toggle_route(index)
	player.emit_status(fstate.last_result)
	if ok: save_progress(false)
	return ok

func trade_remove(index: int) -> bool:
	if not can_change_gear() or not village_near():return false
	var ok:=(fstate as FrontierTradeState).remove_route(index)
	player.emit_status(fstate.last_result)
	if ok: save_progress(false)
	return ok

func defense_upgrade() -> bool:
	if not can_change_gear() or not village_near():return false
	var ok:=(fstate as FrontierTradeState).upgrade_defense();player.emit_status(fstate.last_result)
	if ok:village_refresh_queued=true;player.cancel_action();hud.modal.hide();transitioning=true;call_deferred("_refresh_village")
	return ok
