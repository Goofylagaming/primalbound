extends "res://scripts/squad/squad_world.gd"
## M9 mounts are runtime travel state; saves always reload safely on foot.
var companion_menu_open := false
var menu_companion_id := ""
var mount_request: Dictionary = {}

func _ready() -> void:
	process_mode=Node.PROCESS_MODE_PAUSABLE
	name = "PrimalboundSaddledTrails"
	fstate = RidingState.new()
	frontier_store = RidingSave.new()
	state = fstate
	var args := OS.get_cmdline_user_args()
	testing = (
		args.has("--wasd-test") or args.has("--riding-test") or args.has("--riding-reload") or args.has("--riding-capture") or args.has("--squad-test") or args.has("--squad-reload") or args.has("--squad-capture") or args.has("--gear-test") or args.has("--gear-reload") or args.has("--gear-capture") or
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
	hud = RidingHUD.new()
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
	player=RidingPlayer.new()
	player.state=state;player.adventure=self;player.position=CampaignCatalog.TOWN_SPAWN
	add_child(player)
	companion=RidingCompanion.new()
	companion.position=CampaignCatalog.TOWN_SPAWN+Vector3(2,0.1,1)
	add_child(companion);companion.setup(player)

func snapshot() -> Dictionary:
	var p := player.global_position
	return {"version":RidingSave.RIDING_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual: bool = true) -> bool:
	if transitioning or not ready_for_play or pending_spawn or in_combat():
		if manual: player.emit_status("Leave combat before saving. Your last checkpoint is safe.")
		return false
	if testing: return true
	if save_blocked:
		if manual: player.emit_status("Unreadable M9 save protected. New expedition requires confirmation.")
		return false
	var ok := frontier_store.write_save(snapshot(),RidingSave.RIDING_PATH)
	hud.save_status = "M9 saved locally / " + Time.get_time_string_from_system() if ok else "SAVE FAILED / Previous save retained"
	if manual or not ok: player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual: bool = true) -> bool:
	if transitioning or pending_spawn or in_combat(): return false
	var data := frontier_store.load_save(RidingSave.RIDING_PATH)
	if data.is_empty():
		save_blocked = FileAccess.file_exists(RidingSave.RIDING_PATH) or FileAccess.file_exists(RidingSave.RIDING_PATH+".bak")
		if manual or save_blocked: player.emit_status(frontier_store.last_error)
		if save_blocked: hud.save_status = "Unreadable M9 save / autosave blocked"
		return false
	save_blocked = false
	return apply_snapshot(data)

func apply_snapshot(data: Dictionary) -> bool:
	if not RidingSave.valid(data) or transitioning or pending_spawn or in_combat(): return false
	transitioning = true
	call_deferred("_restore_progress",data.duplicate(true))
	return true

func _restore_progress(data: Dictionary) -> void:
	_end_ride(player.global_position)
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
	hud.save_status = "M9 backup recovered" if frontier_store.recovered_backup else "M9 checkpoint loaded"
	player.emit_status(hud.save_status+" / tier, biome, progress and companions restored.")


func import_m8() -> bool:
	if testing or not can_change_gear(): return false
	return _import_m8_checkpoint(SquadSave.SQUAD_PATH,RidingSave.RIDING_PATH)

func _import_m8_checkpoint(source_path: String, target_path: String) -> bool:
	if not can_change_gear() or source_path==target_path or target_path==SquadSave.SQUAD_PATH: return false
	var old:=SquadSave.new().load_save(source_path)
	var data:=RidingSave.migrate_m8(old)
	if data.is_empty():
		player.emit_status("No valid M8 checkpoint found. Nothing was changed.")
		return false
	if not frontier_store.write_save(data,target_path):
		player.emit_status(frontier_store.last_error)
		return false
	save_blocked=false
	return apply_snapshot(data)

func new_expedition() -> void:
	if not can_change_gear(): return
	save_blocked=false
	fstate.restore(RidingState.new().snapshot())
	tier=1
	hud.pause_panel.hide();hud.gear_panel.hide()
	player.health=100
	await _switch_zone(0,false)
	apply_active_companion();player.sync_equipment()
	save_progress(true)


func is_riding() -> bool:
	return is_instance_valid(player) and player is RidingPlayer and (player as RidingPlayer).mounted

func command_available() -> bool:
	return not is_riding() and super.command_available()

func can_change_gear() -> bool:
	return not is_riding() and super.can_change_gear()

func service_near(kind: String) -> bool:
	return not is_riding() and super.service_near(kind)

func begin_stage(group: int) -> bool:
	if is_riding(): player.emit_status("Dismount with F before starting an encounter.");return false
	return super.begin_stage(group)

func import_m7() -> bool:
	return false

func recall_companion() -> bool:
	if not set_companion_stance("passive"): return false
	player.cancel_action()
	record_event("RECALL / companion follows. Click to retreat; V restores Assist.")
	return true

func request_mount_action(action: String) -> bool:
	if not ready_for_play or transitioning or pending_spawn or get_tree().paused or not mount_request.is_empty(): return false
	if action not in ["menu","attach","detach","ride","dismount","stance","buy"]: return false
	if hud.gear_panel.visible or hud.atlas_panel.visible or (hud.modal.visible and not companion_menu_open and action!="buy"): return false
	mount_request={"action":action,"id":fstate.active_companion,"serial":zone_serial}
	return true

func close_companion_menu() -> void:
	if companion_menu_open and is_instance_valid(hud): hud.modal.hide()
	companion_menu_open=false

func _near_companion() -> bool:
	return is_instance_valid(companion) and player.global_position.distance_to(companion.global_position)<=3.2

func _companion_visible() -> bool:
	# Called only during physics for mount actions, never from a GUI callback.
	var query:=PhysicsRayQueryParameters3D.create(player.global_position+Vector3(0,0.8,0),companion.global_position+Vector3(0,0.8,0),1)
	return get_world_3d().direct_space_state.intersect_ray(query).is_empty()

func _physics_process(delta: float) -> void:
	# Medieval fork compatibility: execute the retained SquadWorld command tick
	# directly instead of relying on the older riding super-call chain.
	if ready_for_play and not transitioning:
		(fstate as SquadState).tick_commands(delta)
		if command_queued:
			command_queued=false
			(companion as SquadCompanion).request_skill()
	if not ready_for_play or transitioning:
		return
	if companion_menu_open and (not hud.modal.visible or not _near_companion() or in_combat() or fstate.active_companion!=menu_companion_id):
		close_companion_menu()
	if mount_request.is_empty():
		return
	var request:=mount_request
	mount_request={}
	if int(request.serial)!=zone_serial or str(request.id)!=fstate.active_companion:
		return
	_execute_mount_action(str(request.action))

func _execute_mount_action(action: String) -> void:
	if get_tree().paused or transitioning or pending_spawn: return
	if action=="dismount":
		if not is_riding(): return
		var spot:=_dismount_spot()
		if not spot.is_finite():
			player.emit_status("No clear place to dismount. Ride to open ground and press %s again." % M31Controls.key_label("interact"))
			return
		_end_ride(spot)
		record_event("Dismounted safely. Your previous companion stance is restored.")
		save_progress(false)
		return
	if is_riding(): player.emit_status("Dismount with F first.");return
	if in_combat(): close_companion_menu();player.emit_status("Leave combat before fitting a saddle or mounting.");return
	if action=="buy":
		if not service_near("smith"): player.emit_status("Approach a town outfitter to buy a spare saddle.");return
		var bought: bool=(fstate as RidingState).buy_saddle()
		player.emit_status("Bought a Trail Saddle for 60 coins." if bought else "Need 60 coins and fewer than three total saddles.")
		save_progress(false)
		return
	if hud.gear_panel.visible or hud.atlas_panel.visible or (hud.modal.visible and not companion_menu_open): return
	if not _near_companion() or not _companion_visible():
		close_companion_menu();player.emit_status("Move within 3 metres of your companion with a clear path, then press %s." % M31Controls.key_label("interact"));return
	var s:=fstate as RidingState
	if action=="menu":
		player.cancel_action();companion.velocity=Vector3.ZERO
		service_point=null
		companion_menu_open=true;menu_companion_id=s.active_companion
		hud.open_companion_menu()
		return
	if not companion_menu_open or menu_companion_id!=s.active_companion: return
	match action:
		"attach","detach":
			if s.saddle_action(action,s.active_companion):
				apply_active_companion()
				record_event("Trail Saddle attached." if action=="attach" else "Saddle returned to your tack bag.")
				save_progress(false)
			else: player.emit_status("No saddle change. You may need a spare Trail Saddle from an outfitter.")
			hud.open_companion_menu()
		"ride":
			if in_dungeon: player.emit_status("Mounts are outdoor travel companions. Leave the dungeon before riding.");return
			if not s.saddled_companions.has(s.active_companion): player.emit_status("Attach a Trail Saddle first.");return
			if not _mount_clearance(): player.emit_status("Not enough room overhead to ride here. Move into open ground first.");return
			_start_ride()
		"stance":
			s.set_companion_mode("passive" if s.companion_mode=="assist" else "assist")
			command_queued=false;(companion as SquadCompanion).cancel_skill(false)
			hud.open_companion_menu()
			save_progress(false)

func _start_ride() -> void:
	player.cancel_action();command_queued=false
	(companion as SquadCompanion).cancel_skill(false)
	close_companion_menu()
	var rider:=player as RidingPlayer
	var mount:=companion as RidingCompanion
	rider.mounted=true;mount.ridden=true;mount.stop_ride();mount.update_collision()
	rider.collision_layer=0;rider.collision_mask=0
	(rider._visual_root as RidingVisual).set_riding(true)
	mount.sync_rider()
	camera_controller.target=mount.camera_focus
	record_event("Riding %s! %s or click to move; %s dismounts. Combat, gathering and town services require dismounting." % [mount.display_name,M31Controls.movement_hint(),M31Controls.key_label("interact")])
	hud.refresh()

func _end_ride(spot: Vector3) -> void:
	if not is_riding(): return
	var rider:=player as RidingPlayer
	var mount:=companion as RidingCompanion
	mount.ridden=false;mount.stop_ride();mount.update_collision()
	rider.mounted=false
	rider.collision_layer=4;rider.collision_mask=1
	(rider._visual_root as RidingVisual).set_riding(false)
	rider.global_position=spot;rider.velocity=Vector3.ZERO
	rider.cancel_action();mount.pending_hit=null;mount._target_refresh=0;mount.following=false
	camera_controller.target=rider

func _dismount_spot() -> Vector3:
	# A local, reachable position only: never project across a wall or onto a roof.
	var origin: Vector3=companion.global_position
	var map:=get_world_3d().navigation_map
	var start:=WorldNavigation.nearest(companion,origin)
	var capsule:=CapsuleShape3D.new();capsule.radius=0.40;capsule.height=1.82
	for radius in [1.6,2.1,2.7]:
		for angle in [PI/2,-PI/2,PI,PI/4,-PI/4,3*PI/4,-3*PI/4,0.0]:
			var candidate:=origin+companion.global_basis*Vector3(sin(angle)*radius,0,cos(angle)*radius)
			var walkable:=WorldNavigation.nearest(companion,candidate)
			if Vector2(candidate.x-walkable.x,candidate.z-walkable.z).length()>0.45 or absf(walkable.y-start.y)>0.5: continue
			var route:=NavigationServer3D.map_get_path(map,start,walkable,true)
			if route.size()<2 or route[route.size()-1].distance_to(walkable)>0.2: continue
			var length:=0.0
			for i in range(1,route.size()): length+=route[i-1].distance_to(route[i])
			if length>radius+1.0: continue
			var ray:=PhysicsRayQueryParameters3D.create(origin+Vector3(0,0.7,0),walkable+Vector3(0,0.7,0),1)
			if not get_world_3d().direct_space_state.intersect_ray(ray).is_empty(): continue
			var foot:=walkable+Vector3(0,0.08,0)
			var query:=PhysicsShapeQueryParameters3D.new()
			query.shape=capsule;query.collision_mask=1;query.margin=0.01
			query.transform=Transform3D(Basis.IDENTITY,foot+Vector3(0,0.92,0))
			if get_world_3d().direct_space_state.intersect_shape(query,1).is_empty(): return foot
	return Vector3(INF,INF,INF)

func apply_active_companion() -> void:
	if is_riding() and companion.companion_id!=fstate.active_companion: _end_ride(player.global_position)
	super.apply_active_companion()

func _switch_zone(index: int, dungeon: bool, persist: bool=true) -> void:
	mount_request={};close_companion_menu()
	_end_ride(player.global_position)
	await super._switch_zone(index,dungeon,persist)
	apply_active_companion()

func respawn_player() -> void:
	mount_request={};close_companion_menu()
	_end_ride(player.global_position)
	super.respawn_player()

func _mount_clearance() -> bool:
	var shape: CapsuleShape3D=(companion as RidingCompanion).ride_shape()
	var query:=PhysicsShapeQueryParameters3D.new()
	query.shape=shape;query.collision_mask=1;query.margin=0.01
	query.transform=Transform3D(Basis.IDENTITY,companion.global_position+Vector3(0,shape.height/2+0.06,0))
	return get_world_3d().direct_space_state.intersect_shape(query,1).is_empty()
