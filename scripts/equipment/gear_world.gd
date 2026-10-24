extends "res://scripts/expedition/expedition_world.gd"
## M7 deliberately leaves M6 scenes and saves available for regression/rollback.
func _ready() -> void:
	name = "PrimalboundEquipment"
	fstate = GearState.new()
	frontier_store = GearSave.new()
	state = fstate
	var args := OS.get_cmdline_user_args()
	testing = (
		args.has("--gear-test") or args.has("--gear-reload") or args.has("--gear-capture") or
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
	hud = GearHUD.new()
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
	player=GearPlayer.new()
	player.state=state;player.adventure=self;player.position=CampaignCatalog.TOWN_SPAWN
	add_child(player)
	companion=RosterCompanionController.new()
	companion.position=CampaignCatalog.TOWN_SPAWN+Vector3(2,0.1,1)
	add_child(companion);companion.setup(player)

func _on_equipment_changed() -> void:
	if is_instance_valid(player): player.call_deferred("sync_equipment")

func can_change_gear() -> bool:
	return ready_for_play and not transitioning and not pending_spawn and not in_combat() and not get_tree().paused

func gear_action(action: String, id: String="") -> String:
	if not can_change_gear(): return "Finish combat and close the pause menu before changing equipment."
	var result: String
	var s:=fstate as GearState
	match action:
		"equip": result=s.equip(id)
		"unequip": result=s.unequip(id)
		"craft", "buy":
			result=s.forge(id,action=="buy") if service_near("smith") else "Approach a town outfitter to craft or buy equipment."
		"sell": result=s.dispose(id,false) if service_near("merchant") else "Approach a town merchant to sell equipment."
		"salvage": result=s.dispose(id,true)
		"mail": result=s.claim_mail()
		_: result="Unknown equipment action."
	player.cancel_action();player.sync_equipment()
	player.emit_status(result)
	save_progress(false)
	return result

func encounter_defeated(enemy: FrontierEnemy) -> void:
	var reward: String=GearCatalog.reward(enemy.stage) if enemy.dungeon_room<0 and enemy.stage==fstate.frontier else ""
	super.encounter_defeated(enemy)
	if not reward.is_empty():
		player.emit_status("Guardian cleared! Gear reward: %s. Press %s; overflow rewards wait in your gear bag's reward storage." % [str(GearCatalog.item(reward).name),M31Controls.key_label("gear")])

func _unhandled_input(event: InputEvent) -> void:
	if is_instance_valid(hud) and hud.gear_panel.visible: return
	super._unhandled_input(event)

func _switch_zone(index: int, dungeon: bool, persist: bool=true) -> void:
	if is_instance_valid(hud): hud.gear_panel.hide()
	await super._switch_zone(index,dungeon,persist)
	if is_instance_valid(player): player.sync_equipment()

func snapshot() -> Dictionary:
	var p := player.global_position
	return {"version":GearSave.GEAR_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual: bool = true) -> bool:
	if transitioning or not ready_for_play or pending_spawn or in_combat():
		if manual: player.emit_status("Leave combat before saving. Your last checkpoint is safe.")
		return false
	if testing: return true
	if save_blocked:
		if manual: player.emit_status("Unreadable M7 save protected. New expedition requires confirmation.")
		return false
	var ok := frontier_store.write_save(snapshot(),GearSave.GEAR_PATH)
	hud.save_status = "M7 saved locally / " + Time.get_time_string_from_system() if ok else "SAVE FAILED / Previous save retained"
	if manual or not ok: player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual: bool = true) -> bool:
	if transitioning or pending_spawn or in_combat(): return false
	var data := frontier_store.load_save(GearSave.GEAR_PATH)
	if data.is_empty():
		save_blocked = FileAccess.file_exists(GearSave.GEAR_PATH) or FileAccess.file_exists(GearSave.GEAR_PATH+".bak")
		if manual or save_blocked: player.emit_status(frontier_store.last_error)
		if save_blocked: hud.save_status = "Unreadable M7 save / autosave blocked"
		return false
	save_blocked = false
	return apply_snapshot(data)

func apply_snapshot(data: Dictionary) -> bool:
	if not GearSave.valid(data) or transitioning or pending_spawn or in_combat(): return false
	transitioning = true
	call_deferred("_restore_progress",data.duplicate(true))
	return true

func _restore_progress(data: Dictionary) -> void:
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
	hud.save_status = "M7 backup recovered" if frontier_store.recovered_backup else "M7 checkpoint loaded"
	player.emit_status(hud.save_status+" / tier, biome, progress and companions restored.")


func import_m6() -> bool:
	if testing or not can_change_gear(): return false
	var old:=ExpeditionSave.new().load_save()
	var data:=GearSave.migrate_m6(old)
	if data.is_empty():
		player.emit_status("No valid M6 checkpoint found. Nothing was changed.")
		return false
	if not frontier_store.write_save(data,GearSave.GEAR_PATH):
		player.emit_status(frontier_store.last_error)
		return false
	save_blocked=false
	return apply_snapshot(data)

func new_expedition() -> void:
	if not can_change_gear(): return
	save_blocked=false
	fstate.restore(GearState.new().snapshot())
	tier=1
	hud.pause_panel.hide();hud.gear_panel.hide()
	player.health=100
	await _switch_zone(0,false)
	apply_active_companion();player.sync_equipment()
	save_progress(true)
