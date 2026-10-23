extends "res://scripts/frontier_siege/frontier_siege_world.gd"
var repair_clock:=0.0
func _ready()->void:
 process_mode=Node.PROCESS_MODE_PAUSABLE;name="PrimalboundFrontierStronghold";fstate=FrontierStrongholdState.new();frontier_store=FrontierStrongholdSave.new();state=fstate
 var args:=OS.get_cmdline_user_args();testing=args.has("--frontier-stronghold-test") or args.has("--frontier-stronghold-reload") or args.has("--frontier-stronghold-capture") or args.has("--frontier-siege-test") or args.has("--frontier-siege-reload") or args.has("--frontier-trade-test") or args.has("--frontier-trade-reload") or args.has("--frontier-home-test") or args.has("--frontier-home-reload") or args.has("--settlement-test") or args.has("--settlement-reload") or args.has("--homestead-test") or args.has("--homestead-reload") or args.has("--wasd-test") or args.has("--riding-test") or args.has("--riding-reload") or args.has("--squad-test") or args.has("--squad-reload") or args.has("--gear-test") or args.has("--gear-reload") or args.has("--expedition-test") or args.has("--expedition-reload") or args.has("--expedition-travel-test") or args.has("--frontier-test") or args.has("--frontier-reload") or args.has("--sanctuary-test") or args.has("--sanctuary-reload") or args.has("--self-test") or args.has("--verify-persistence") or args.has("--presentation-test")
 _create_environment();_build_zone();_create_actors();_add_companion_pick_area();player.state=fstate;player.move_speed=8.0;player.acceleration=24.0;player.chase_distance=85;companion.teleport_distance=38;apply_active_companion();_reset_actor_positions();_create_camera();camera_controller.max_zoom=38;camera_controller.min_zoom=7;camera_controller.set_zoom(26)
 hud=FrontierStrongholdHUD.new();add_child(hud);hud.setup(self);audio=FeedbackAudio.new();audio.world=self;add_child(audio);feedback=InteractionFeedback.new();feedback.world=self;add_child(feedback);player.status_changed.connect(_on_status_audio);fstate.changed.connect(_on_progress_changed);(fstate as GearState).equipment_changed.connect(_on_equipment_changed);get_tree().auto_accept_quit=false
 if not await _await_navigation():return
 ready_for_play=true;if not testing:load_progress(false)
func snapshot()->Dictionary:
 var p:=player.global_position;return {"version":FrontierStrongholdSave.STRONGHOLD_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}
func save_progress(manual:bool=true)->bool:
 if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
 if testing:return true
 var ok:=frontier_store.write_save(snapshot(),FrontierStrongholdSave.STRONGHOLD_PATH);hud.save_status="M15 saved locally" if ok else "SAVE FAILED";return ok
func load_progress(manual:bool=true)->bool:
 if raid_active or transitioning or pending_spawn or in_combat():return false
 var data:=frontier_store.load_save(FrontierStrongholdSave.STRONGHOLD_PATH);if data.is_empty():return false
 return apply_snapshot(data)
func apply_snapshot(data:Dictionary)->bool:
 if not FrontierStrongholdSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
 transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true
func import_m14()->bool:
 if testing or not can_change_gear():return false
 var old:=FrontierSiegeSave.new().load_save(FrontierSiegeSave.FRONTIER_SIEGE_PATH);var data:=FrontierStrongholdSave.migrate_m14(old)
 if data.is_empty():player.emit_status("No valid M14 checkpoint found.");return false
 if not frontier_store.write_save(data,FrontierStrongholdSave.STRONGHOLD_PATH):return false
 return apply_snapshot(data)
func _build_town()->void:
 super._build_town();if not in_dungeon:FrontierStrongholdArt.dress(self)
func stronghold_action(action:String,index:int)->bool:
 if not can_change_gear() or not village_near():return false
 var s:=fstate as FrontierStrongholdState;var ok:=s.build_wall(index) if action=="wall" else (s.build_tower(index) if action=="tower" else s.build_guard_post());player.emit_status(s.last_result)
 if ok:call_deferred("_refresh_stronghold")
 return ok
func repair_action(id:String,enabled:bool)->bool:
 if not can_change_gear() or not village_near():return false
 var ok:=(fstate as FrontierStrongholdState).assign_repairer(id,enabled)
 if ok:save_progress(false)
 return ok
func _refresh_stronghold()->void:
 var r:=region;await _switch_zone(r,false,false);player.global_position=WorldNavigation.nearest(player,HomesteadCatalog.BOARD+Vector3(0,0,-3))+Vector3(0,.1,0);save_progress(false)
func _physics_process(delta:float)->void:
 super._physics_process(delta)
 if not raid_active:return
 repair_clock-=delta
 if repair_clock<=0:
  repair_clock=FrontierStrongholdCatalog.REPAIR_SECONDS;var amount:=(fstate as FrontierStrongholdState).repair_amount(raid_map)
  if amount>0 and raid_integrity<100:raid_integrity=mini(100,raid_integrity+amount)

func new_expedition()->void:
 if not can_change_gear():return
 save_blocked=false;_clear_raid_runtime();fstate.restore(FrontierStrongholdState.new().snapshot());tier=1;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
 await _switch_zone(0,false);apply_active_companion();player.sync_equipment();save_progress(true)
