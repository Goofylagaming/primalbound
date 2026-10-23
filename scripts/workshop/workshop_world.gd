extends "res://scripts/magic/magic_world.gd"

var workshop_board:Label3D
var workshop_board_clock:=0.0

func _ready()->void:
 process_mode=Node.PROCESS_MODE_PAUSABLE
 name="PrimalboundWorkshop"
 fstate=WorkshopState.new();frontier_store=WorkshopSave.new();state=fstate
 var args:=OS.get_cmdline_user_args()
 testing=args.has("--workshop-test") or args.has("--workshop-reload") or args.has("--workshop-capture") or args.has("--magic-test") or args.has("--magic-reload") or args.has("--magic-capture") or args.has("--ranged-test") or args.has("--ranged-reload") or args.has("--ranged-capture") or args.has("--frontier-stronghold-test") or args.has("--frontier-stronghold-reload") or args.has("--frontier-stronghold-capture") or args.has("--frontier-siege-test") or args.has("--frontier-siege-reload") or args.has("--frontier-trade-test") or args.has("--frontier-trade-reload") or args.has("--frontier-home-test") or args.has("--frontier-home-reload") or args.has("--settlement-test") or args.has("--settlement-reload") or args.has("--homestead-test") or args.has("--homestead-reload") or args.has("--wasd-test") or args.has("--riding-test") or args.has("--riding-reload") or args.has("--squad-test") or args.has("--squad-reload") or args.has("--gear-test") or args.has("--gear-reload") or args.has("--expedition-test") or args.has("--expedition-reload") or args.has("--expedition-travel-test") or args.has("--frontier-test") or args.has("--frontier-reload") or args.has("--sanctuary-test") or args.has("--sanctuary-reload") or args.has("--self-test") or args.has("--verify-persistence") or args.has("--presentation-test")
 _create_environment();_build_zone();_create_actors();_add_companion_pick_area()
 player.state=fstate;player.move_speed=8.0;player.acceleration=24.0;player.chase_distance=85;companion.teleport_distance=38
 apply_active_companion();_reset_actor_positions();_create_camera();camera_controller.max_zoom=38;camera_controller.min_zoom=7;camera_controller.set_zoom(26)
 hud=WorkshopHUD.new();add_child(hud);hud.setup(self)
 audio=FeedbackAudio.new();audio.world=self;add_child(audio)
 feedback=InteractionFeedback.new();feedback.world=self;add_child(feedback)
 player.status_changed.connect(_on_status_audio);fstate.changed.connect(_on_progress_changed);(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
 get_tree().auto_accept_quit=false
 if not await _await_navigation():return
 ready_for_play=true
 if not testing:load_progress(false)

func snapshot()->Dictionary:
 var p:=player.global_position
 return {"version":WorkshopSave.WORKSHOP_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual:bool=true)->bool:
 if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
 if testing:return true
 if save_blocked:return false
 var ok:=frontier_store.write_save(snapshot(),WorkshopSave.WORKSHOP_PATH)
 hud.save_status="M18 saved locally" if ok else "SAVE FAILED"
 return ok

func load_progress(manual:bool=true)->bool:
 if raid_active or transitioning or pending_spawn or in_combat():return false
 var data:=frontier_store.load_save(WorkshopSave.WORKSHOP_PATH)
 if data.is_empty():
  save_blocked=FileAccess.file_exists(WorkshopSave.WORKSHOP_PATH) or FileAccess.file_exists(WorkshopSave.WORKSHOP_PATH+".bak")
  return false
 save_blocked=false
 return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
 if not WorkshopSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
 transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func import_m17()->bool:
 if testing or not can_change_gear():return false
 var old:=WorkshopSave.read_m17();var data:=WorkshopSave.migrate_m17(old)
 if data.is_empty():player.emit_status("No valid M17 checkpoint found. Nothing changed.");return false
 if not frontier_store.write_save(data,WorkshopSave.WORKSHOP_PATH):player.emit_status(frontier_store.last_error);return false
 save_blocked=false;return apply_snapshot(data)

func import_m16()->bool:return false

func _restore_progress(data:Dictionary)->void:
 await super._restore_progress(data)
 hud.save_status="M18 backup recovered" if frontier_store.recovered_backup else "M18 checkpoint loaded"
 player.emit_status(hud.save_status+" / Workshop queues and reserved materials restored.")
 _refresh_workshop_board()

func new_expedition()->void:
 if not can_change_gear():return
 save_blocked=false;_clear_raid_runtime();fstate.restore(WorkshopState.new().snapshot());tier=1;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
 await _switch_zone(0,false);apply_active_companion();player.sync_equipment();save_progress(true)

func _build_town()->void:
 super._build_town()
 if not in_dungeon:workshop_board=WorkshopArt.dress(self)

func _refresh_workshop_board()->void:
 if is_instance_valid(workshop_board):WorkshopArt.refresh(workshop_board,fstate as WorkshopState)

func workshop_queue(kind:String,item:String)->bool:
 if not can_change_gear() or not service_near("smith"):
  player.emit_status("Approach the physical Workbench outside combat.")
  return false
 var ok:=(fstate as WorkshopState).queue_workshop_job(kind,item)
 player.emit_status((fstate as WorkshopState).last_result)
 _refresh_workshop_board()
 if ok:save_progress(false)
 return ok

func workshop_collect(index:int)->bool:
 if not can_change_gear() or not service_near("smith"):
  player.emit_status("Approach the physical Workbench to collect completed work.")
  return false
 var ok:=(fstate as WorkshopState).collect_workshop(index)
 player.emit_status((fstate as WorkshopState).last_result)
 _refresh_workshop_board()
 if ok:save_progress(false)
 return ok

func workshop_upgrade()->bool:
 if not can_change_gear() or not service_near("smith"):
  player.emit_status("Approach the physical Workbench to upgrade it.")
  return false
 var ok:=(fstate as WorkshopState).upgrade_workbench()
 player.emit_status((fstate as WorkshopState).last_result)
 _refresh_workshop_board()
 if ok:save_progress(false)
 return ok

func gear_action(action:String,id:String="")->String:
 if action=="craft" and not testing:
  workshop_queue("gear",id)
  return (fstate as WorkshopState).last_result
 return super.gear_action(action,id)

func ammo_action(id:String,buy:bool)->String:
 if not buy and not testing:
  workshop_queue("ammo",id)
  return (fstate as WorkshopState).last_result
 return super.ammo_action(id,buy)

func craft_at_bench(recipe:String)->void:
 if recipe=="dressing" and not testing:
  workshop_queue("dressing","dressing")
  return
 super.craft_at_bench(recipe)

func _physics_process(delta:float)->void:
 super._physics_process(delta)
 if not ready_for_play or transitioning or get_tree().paused:return
 if not testing:(fstate as WorkshopState).tick_workshops(delta)
 workshop_board_clock-=delta
 if workshop_board_clock<=0:
  workshop_board_clock=0.25
  _refresh_workshop_board()
