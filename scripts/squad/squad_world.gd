extends "res://scripts/equipment/gear_world.gd"
## M8 preserves every older scene and checkpoint; only the default scene changes.
var command_queued := false
var combat_events: Array[String] = []

func _ready() -> void:
	name = "PrimalboundBondedHunt"
	fstate = SquadState.new()
	frontier_store = SquadSave.new()
	state = fstate
	var args := OS.get_cmdline_user_args()
	testing = (
		args.has("--squad-test") or args.has("--squad-reload") or args.has("--squad-capture") or args.has("--gear-test") or args.has("--gear-reload") or args.has("--gear-capture") or
		args.has("--expedition-test") or args.has("--expedition-reload") or args.has("--expedition-capture") or args.has("--expedition-travel-test")
		or args.has("--frontier-reload")
		or args.has("--frontier-capture")
		or args.has("--sanctuary-test")
		or args.has("--sanctuary-reload")
		or args.has("--sanctuary-capture")
	)
	_create_environment()
	_build_zone()
	_create_actors()
	player.state = fstate
	player.move_speed = 8.0
	player.acceleration = 24.0
	player.chase_distance = 85
	companion.teleport_distance = 38
	apply_active_companion()
	_reset_actor_positions()
	_create_camera()
	camera_controller.max_zoom = 28
	camera_controller.min_zoom = 7
	camera_controller.set_zoom(19)
	hud = SquadHUD.new()
	add_child(hud)
	hud.setup(self)
	audio = FeedbackAudio.new()
	audio.world = self
	add_child(audio)
	feedback = InteractionFeedback.new()
	feedback.world = self
	add_child(feedback)
	player.status_changed.connect(_on_status_audio)
	fstate.changed.connect(_on_progress_changed)
	(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
	get_tree().auto_accept_quit = false
	if not await _await_navigation():
		return
	ready_for_play = true
	if not testing:
		load_progress(false)


func _create_actors() -> void:
	player=SquadPlayer.new()
	player.state=state;player.adventure=self;player.position=CampaignCatalog.TOWN_SPAWN
	add_child(player)
	companion=SquadCompanion.new()
	companion.position=CampaignCatalog.TOWN_SPAWN+Vector3(2,0.1,1)
	add_child(companion);companion.setup(player)

func snapshot() -> Dictionary:
	var p := player.global_position
	return {"version":SquadSave.SQUAD_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual: bool = true) -> bool:
	if transitioning or not ready_for_play or pending_spawn or in_combat():
		if manual: player.emit_status("Leave combat before saving. Your last checkpoint is safe.")
		return false
	if testing: return true
	if save_blocked:
		if manual: player.emit_status("Unreadable M8 save protected. New expedition requires confirmation.")
		return false
	var ok := frontier_store.write_save(snapshot(),SquadSave.SQUAD_PATH)
	hud.save_status = "M8 saved locally / " + Time.get_time_string_from_system() if ok else "SAVE FAILED / Previous save retained"
	if manual or not ok: player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual: bool = true) -> bool:
	if transitioning or pending_spawn or in_combat(): return false
	var data := frontier_store.load_save(SquadSave.SQUAD_PATH)
	if data.is_empty():
		save_blocked = FileAccess.file_exists(SquadSave.SQUAD_PATH) or FileAccess.file_exists(SquadSave.SQUAD_PATH+".bak")
		if manual or save_blocked: player.emit_status(frontier_store.last_error)
		if save_blocked: hud.save_status = "Unreadable M8 save / autosave blocked"
		return false
	save_blocked = false
	return apply_snapshot(data)

func apply_snapshot(data: Dictionary) -> bool:
	if not SquadSave.valid(data) or transitioning or pending_spawn or in_combat(): return false
	transitioning = true
	call_deferred("_restore_progress",data.duplicate(true))
	return true

func _restore_progress(data: Dictionary) -> void:
	command_queued=false
	(companion as SquadCompanion).cancel_skill(false)
	fstate.restore(data.state)
	tier = int(data.tier)
	await _switch_zone(int(data.region),false,false)
	if transitioning: return
	if not data.dungeon:
		var p := Vector3(float(data.position[0]),float(data.position[1]),float(data.position[2]))
		player.global_position = WorldNavigation.nearest(player,p)+Vector3(0,0.1,0)
		companion.global_position = WorldNavigation.nearest(player,player.global_position+Vector3(2,0,1))+Vector3(0,0.2,0)
	player.health = float(data.health)
	apply_active_companion()
	player.sync_equipment()
	camera_controller.setup(player)
	hud.save_status = "M8 backup recovered" if frontier_store.recovered_backup else "M8 checkpoint loaded"
	player.emit_status(hud.save_status+" / tier, biome, progress and companions restored.")


func import_m7() -> bool:
	if testing or not can_change_gear(): return false
	return _import_m7_checkpoint(GearSave.GEAR_PATH,SquadSave.SQUAD_PATH)

func _import_m7_checkpoint(source_path: String, target_path: String) -> bool:
	if not can_change_gear() or source_path==target_path or target_path==GearSave.GEAR_PATH: return false
	var old:=GearSave.new().load_save(source_path)
	var data:=SquadSave.migrate_m7(old)
	if data.is_empty():
		player.emit_status("No valid M7 checkpoint found. Nothing was changed.")
		return false
	if not frontier_store.write_save(data,target_path):
		player.emit_status(frontier_store.last_error)
		return false
	save_blocked=false
	return apply_snapshot(data)

func new_expedition() -> void:
	if not can_change_gear(): return
	save_blocked=false
	fstate.restore(SquadState.new().snapshot())
	tier=1
	hud.pause_panel.hide();hud.gear_panel.hide()
	player.health=100
	await _switch_zone(0,false)
	apply_active_companion();player.sync_equipment()
	save_progress(true)


func _make_enemy() -> FrontierEnemy:
	return SquadEnemy.new()

func command_available() -> bool:
	return ready_for_play and not transitioning and not pending_spawn and not get_tree().paused and not hud.modal.visible and not hud.atlas_panel.visible and not hud.gear_panel.visible

func queue_companion_skill() -> bool:
	var s:=fstate as SquadState
	if not command_available() or command_queued or s.companion_mode!="assist" or not s.skill_ready(s.active_companion): return false
	var target:=player.combat_target as SquadEnemy
	if not is_instance_valid(target) or target.dead: record_event("Select a living enemy before using the companion skill.");return false
	if not (companion as SquadCompanion).skill_id.is_empty(): return false
	command_queued=true
	return true

func set_companion_stance(mode: String) -> bool:
	if not command_available() or not (fstate as SquadState).set_companion_mode(mode): return false
	command_queued=false
	(companion as SquadCompanion).cancel_skill(false)
	companion.pending_hit=null
	record_event("Companion: %s." % ("ASSIST / attacks your target" if mode=="assist" else "PASSIVE / follows without attacking"))
	return true

func recall_companion() -> bool:
	if not set_companion_stance("passive"): return false
	player.cancel_action()
	record_event("RECALL / companion follows. Click to retreat; F restores Assist.")
	return true

func _physics_process(delta: float) -> void:
	if not ready_for_play or transitioning: return
	(fstate as SquadState).tick_commands(delta)
	if command_queued:
		command_queued=false
		(companion as SquadCompanion).request_skill()

func record_event(message: String) -> void:
	combat_events.append(message)
	while combat_events.size()>6: combat_events.pop_front()
	if is_instance_valid(player): player.emit_status(message)

func gear_action(action: String, id: String="") -> String:
	if action not in ["best","favourite"]: return super.gear_action(action,id)
	if not can_change_gear(): return "Finish combat and close the pause menu before changing equipment."
	var s:=fstate as SquadState
	var result:=s.best_loadout(id) if action=="best" else s.set_favourite(id)
	player.cancel_action();player.sync_equipment()
	record_event(result);save_progress(false)
	return result

func _switch_zone(index: int, dungeon: bool, persist: bool=true) -> void:
	command_queued=false
	if is_instance_valid(companion): (companion as SquadCompanion).cancel_skill(false)
	await super._switch_zone(index,dungeon,persist)

func respawn_player() -> void:
	command_queued=false
	(companion as SquadCompanion).cancel_skill(false)
	(fstate as SquadState).rally_remaining=0
	super.respawn_player()

func import_m6() -> bool:
	# Older UI callback cannot accidentally bypass the explicit M7 import path.
	return false
