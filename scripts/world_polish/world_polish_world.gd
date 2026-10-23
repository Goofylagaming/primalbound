extends "res://scripts/living_bestiary/living_bestiary_world.gd"
## M20.1 Field Clarity: safe companion summoning and contextual combat HUD.

func _ready()->void:
	process_mode=Node.PROCESS_MODE_PAUSABLE
	name="PrimalboundWorldPolish"
	fstate=WorldPolishState.new();frontier_store=WorldPolishSave.new();state=fstate
	var args:=OS.get_cmdline_user_args()
	testing=args.has("--world-polish-test") or args.has("--world-polish-reload") or args.has("--world-polish-capture")
	_create_environment();_build_zone();_create_actors();_add_companion_pick_area()
	player.state=fstate;player.move_speed=8.0;player.acceleration=24.0;player.chase_distance=85;companion.teleport_distance=38
	apply_active_companion();_reset_actor_positions();_create_camera();camera_controller.max_zoom=38;camera_controller.min_zoom=7;camera_controller.set_zoom(26)
	hud=WorldPolishHUD.new();add_child(hud);hud.setup(self)
	audio=FeedbackAudio.new();audio.world=self;add_child(audio)
	feedback=InteractionFeedback.new();feedback.world=self;add_child(feedback)
	player.status_changed.connect(_on_status_audio);fstate.changed.connect(_on_progress_changed);(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
	get_tree().auto_accept_quit=false
	if not await _await_navigation():return
	ready_for_play=true
	if not testing:load_progress(false)

func _create_actors()->void:
	player=MagicPlayer.new();player.state=state;player.adventure=self;player.position=CampaignCatalog.TOWN_SPAWN;add_child(player)
	companion=WorldPolishCompanion.new();companion.position=CampaignCatalog.TOWN_SPAWN+Vector3(2,0.1,1);add_child(companion);companion.setup(player)

func toggle_companion_summon()->bool:
	if not ready_for_play or transitioning or pending_spawn or get_tree().paused:return false
	if is_riding():
		player.emit_status("Dismount before dismissing your companion.")
		return false
	var pet:=companion as WorldPolishCompanion
	if pet.summoned:
		if in_combat():
			player.emit_status("Finish combat before dismissing your companion.")
			return false
		close_companion_menu()
		if not pet.set_summoned(false):return false
		(fstate as WorldPolishState).set_companion_summoned(false)
		player.cancel_action()
		record_event("COMPANION DISMISSED / Press G whenever you want them back.")
	else:
		if not pet.set_summoned(true,true):return false
		(fstate as WorldPolishState).set_companion_summoned(true)
		record_event("COMPANION SUMMONED / safe trailing position selected. G dismisses.")
	hud.refresh()
	return true

func recall_companion()->bool:
	if not companion_is_summoned():
		var pet:=companion as WorldPolishCompanion
		if not pet.set_summoned(true,true):return false
		(fstate as WorldPolishState).set_companion_summoned(true)
		if fstate is SquadState:(fstate as SquadState).set_companion_mode("passive")
		player.cancel_action()
		record_event("RECALL / companion summoned safely in Passive mode.")
		hud.refresh()
		return true
	return super.recall_companion()

func snapshot()->Dictionary:
	var p:=player.global_position
	return {"version":WorldPolishSave.POLISH_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual:bool=true)->bool:
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
	if testing:return true
	if save_blocked:return false
	var ok:=frontier_store.write_save(snapshot(),WorldPolishSave.POLISH_PATH)
	hud.save_status="M20.1 saved locally" if ok else "SAVE FAILED"
	return ok

func load_progress(manual:bool=true)->bool:
	if raid_active or transitioning or pending_spawn or in_combat():return false
	var data:=frontier_store.load_save(WorldPolishSave.POLISH_PATH)
	if data.is_empty():
		save_blocked=FileAccess.file_exists(WorldPolishSave.POLISH_PATH) or FileAccess.file_exists(WorldPolishSave.POLISH_PATH+".bak")
		return false
	save_blocked=false
	return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
	if not WorldPolishSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
	transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func import_m20()->bool:
	if testing or not can_change_gear():return false
	var old:=WorldPolishSave.read_m20();var data:=WorldPolishSave.migrate_m20(old)
	if data.is_empty():player.emit_status("No valid M20 checkpoint found. Nothing changed.");return false
	if not frontier_store.write_save(data,WorldPolishSave.POLISH_PATH):player.emit_status(frontier_store.last_error);return false
	save_blocked=false;return apply_snapshot(data)

func import_m19()->bool:return false

func _restore_progress(data:Dictionary)->void:
	await super._restore_progress(data)
	var wanted:bool=(fstate as WorldPolishState).companion_summoned()
	if companion is WorldPolishCompanion:
		var applied:bool=(companion as WorldPolishCompanion).set_summoned(wanted,wanted)
		if wanted and not applied:(fstate as WorldPolishState).set_companion_summoned(false)
	hud.save_status="M20.1 backup recovered" if frontier_store.recovered_backup else "M20.1 checkpoint loaded"
	player.emit_status(hud.save_status+" / summon preference, Living Bestiary and combat HUD restored.")
	hud.refresh()

func new_expedition()->void:
	if not can_change_gear():return
	save_blocked=false;_clear_raid_runtime();fstate.restore(WorldPolishState.new().snapshot());tier=1;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
	await _switch_zone(0,false);apply_active_companion();player.sync_equipment()
	if companion is WorldPolishCompanion:(companion as WorldPolishCompanion).set_summoned(false,false)
	(fstate as WorldPolishState).set_companion_summoned(false)
	hud.refresh();save_progress(true)
