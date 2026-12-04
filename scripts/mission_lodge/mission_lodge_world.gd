extends "res://scripts/world_resources/world_resources_world.gd"
var lodge_point:MissionLodgePoint
var lodge_art:MissionLodgeArt
var lodge_save_clock:=0
const LODGE_POSITION:=Vector3(-75,0,31)

func _build_zone()->void:
 lodge_point=null;lodge_art=null
 super._build_zone()
 if tier!=1 or region!=0 or in_dungeon:return
 lodge_point=MissionLodgePoint.new();lodge_point.kind="mission_lodge";lodge_point.display_name="Expedition Board / Dispatch & Collect";lodge_point.position=LODGE_POSITION;lodge_point.adventure=self
 zone_root.add_child(lodge_point);points.append(lodge_point)
 lodge_art=_make_lodge_art();lodge_art.position=LODGE_POSITION;zone_root.add_child(lodge_art)

func _make_lodge_art()->MissionLodgeArt:return MissionLodgeArt.new()

func lodge_available()->bool:
 return ready_for_play and not transitioning and not pending_spawn and not raid_active and not in_combat() and not get_tree().paused and tier==1 and region==0 and not in_dungeon and is_instance_valid(lodge_point) and player.global_position.distance_to(lodge_point.global_position)<=3.0 and not save_blocked

func lodge_action(action:String,id:String,members:Array,token:String)->Dictionary:
 if not lodge_available():return {"ok":false,"reason":"Approach the Mosswatch Expedition Board outside combat."}
 var s:=fstate as MissionLodgeState
 var before:=s.snapshot();var result:Dictionary
 match action:
  "dispatch":result=s.dispatch_mission(id,members,token)
  "recall":result=s.recall_mission(id,token)
  "collect":
   var job:=s.mission_job(id)
   if job.is_empty() or s.mission_job_token(job)!=token:return {"ok":false,"reason":"Mission review changed. Reopen the Board."}
   result=s.collect_mission(id)
  _:return {"ok":false,"reason":"Unknown Lodge action."}
 if result.ok:
  if not save_progress(false):
   s.restore(before)
   return {"ok":false,"reason":"Save failed; mission transaction was rolled back. "+frontier_store.last_error}
  if action=="dispatch" and is_instance_valid(lodge_art):lodge_art.depart(members)
  _lodge_tick()
 player.emit_status(result.reason)
 return result

func _lodge_tick()->void:
 if not ready_for_play:return
 var s:=fstate as MissionLodgeState
 s.effective_now()
 if is_instance_valid(lodge_art):lodge_art.refresh_staging(s)
 lodge_save_clock+=1
 if lodge_save_clock>=10 and not s.mission_lodge.jobs.is_empty():
  lodge_save_clock=0;save_progress(false)

func snapshot()->Dictionary:
 var data:=super.snapshot();data.version=MissionLodgeSave.LODGE_VERSION
 return data

func save_progress(_manual:bool=true)->bool:
 if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
 if testing:return true
 if save_blocked:return false
 (fstate as MissionLodgeState).effective_now()
 var ok:=frontier_store.write_save(snapshot(),MissionLodgeSave.LODGE_PATH)
 hud.save_status="M21 saved locally" if ok else "SAVE FAILED"
 return ok

func load_progress(_manual:bool=true)->bool:
 if raid_active or transitioning or pending_spawn or in_combat():return false
 var data:=frontier_store.load_save(MissionLodgeSave.LODGE_PATH)
 if frontier_store.migrated_legacy:
  if not frontier_store.write_save(data,MissionLodgeSave.LODGE_PATH):save_blocked=true;return false
 if data.is_empty():
  save_blocked=FileAccess.file_exists(MissionLodgeSave.LODGE_PATH) or FileAccess.file_exists(MissionLodgeSave.LODGE_PATH+".bak")
  if save_blocked:return false
  var old:=WorldResourcesSave.new().load_save(WorldResourcesSave.RESOURCES_PATH)
  if not old.is_empty():
   data=MissionLodgeSave.migrate_m20_2(old)
   if not frontier_store.write_save(data,MissionLodgeSave.LODGE_PATH):save_blocked=true;return false
  else:
   # Do not silently start over when a schema-202 file exists but is corrupt.
   save_blocked=FileAccess.file_exists(WorldResourcesSave.RESOURCES_PATH) or FileAccess.file_exists(WorldResourcesSave.RESOURCES_PATH+".bak")
   return false
 save_blocked=false
 return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
 if not MissionLodgeSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
 transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func import_m20_2()->bool:
 if testing or not can_change_gear():return false
 var data:=MissionLodgeSave.migrate_m20_2(WorldResourcesSave.new().load_save(WorldResourcesSave.RESOURCES_PATH))
 if data.is_empty():player.emit_status("No valid M20.2 / M20.3 save found.");return false
 if not frontier_store.write_save(data,MissionLodgeSave.LODGE_PATH):player.emit_status(frontier_store.last_error);return false
 save_blocked=false;return apply_snapshot(data)
func import_m20_1()->bool:return false

func _restore_progress(data:Dictionary)->void:
 await super._restore_progress(data)
 hud.save_status="M21 backup recovered" if frontier_store.recovered_backup else "M21 checkpoint loaded"
 player.emit_status(hud.save_status+" / Lodge missions and inherited progress restored.")
 var offline:Dictionary=(fstate as MissionLodgeState).apply_offline_homestead_production()
 if bool(offline.changed):
  if save_progress(false):
   if bool(offline.produced):player.emit_status("Homestead workers produced while you were away. Materials were added to the shared stockpile.")
  else:
   player.emit_status("Offline homestead work could not be saved. "+frontier_store.last_error)
 _lodge_tick();hud.refresh()

func new_expedition()->void:
 if not can_change_gear():return
 save_blocked=false;_clear_raid_runtime();fstate.restore(MissionLodgeState.new().snapshot());tier=1;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
 await _switch_zone(0,false);apply_active_companion();player.sync_equipment()
 if companion is WorldPolishCompanion:(companion as WorldPolishCompanion).set_summoned(false,false)
 (fstate as WorldPolishState).set_companion_summoned(false)
 hud.refresh();save_progress(true)

func _make_mission_state()->MissionLodgeState:return MissionLodgeState.new()
func _make_mission_save()->MissionLodgeSave:return MissionLodgeSave.new()
func _make_mission_hud()->MissionLodgeHUD:return MissionLodgeHUD.new()

func _ready()->void:
 process_mode=Node.PROCESS_MODE_PAUSABLE
 name="PrimalboundMissionLodge"
 fstate=_make_mission_state();frontier_store=_make_mission_save();state=fstate
 var args:=OS.get_cmdline_user_args()
 testing=args.has("--carnotaurus-meshy") or args.has("--mosswatch-density") or args.has("--ironhorn-optional") or args.has("--heightmap-region") or args.has("--m36-4-test") or args.has("--m36-4-prepare") or args.has("--m36-4-reload") or args.has("--m36-4-ui") or args.has("--m36-3-audio") or args.has("--m36-1-test") or args.has("--m36-1-ui") or args.has("--m36-test") or args.has("--m36-prepare") or args.has("--m36-reload") or args.has("--m36-ui") or args.has("--m33-test") or args.has("--m33-prepare") or args.has("--m33-reload") or args.has("--m33-clock") or args.has("--m33-ui") or args.has("--m32-test") or args.has("--m32-prepare") or args.has("--m32-reload") or args.has("--m32-clock") or args.has("--m32-ui") or args.has("--m31-test") or args.has("--m31-reload") or args.has("--m31-clock") or args.has("--m31-controls-prepare") or args.has("--m31-controls-reload") or args.has("--m31-ui") or args.has("--m30-test") or args.has("--m30-reload") or args.has("--m30-clock") or args.has("--m30-ui") or args.has("--m30-1-test") or args.has("--m30-1-reload") or args.has("--m30-1-clock") or args.has("--m30-1-ui") or args.has("--profession-test") or args.has("--profession-reload") or args.has("--profession-clock") or args.has("--profession-ui") or args.has("--training-test") or args.has("--training-reload") or args.has("--training-ui") or args.has("--growth-test") or args.has("--growth-reload") or args.has("--growth-ui") or args.has("--mission-lodge-ui") or args.has("--companion-party-ui") or args.has("--nursery-ui") or args.has("--genetics-ui") or args.has("--genetics-test") or args.has("--genetics-reload") or args.has("--genetics-clock") or args.has("--hybrid-abilities-test") or args.has("--mutants-test") or args.has("--mutants-reload") or args.has("--mutants-clock") or args.has("--mutants-ui") or args.has("--contracts-test") or args.has("--contracts-reload") or args.has("--contracts-clock") or args.has("--contracts-ui")
 _create_environment();_build_zone();_create_actors();_add_companion_pick_area()
 player.state=fstate;player.move_speed=8.0;player.acceleration=24.0;player.chase_distance=85;companion.teleport_distance=38
 apply_active_companion();_reset_actor_positions();_create_camera();camera_controller.max_zoom=38;camera_controller.min_zoom=7;camera_controller.set_zoom(26)
 hud=_make_mission_hud();add_child(hud);hud.setup(self)
 audio=FeedbackAudio.new();audio.world=self;add_child(audio)
 feedback=InteractionFeedback.new();feedback.world=self;add_child(feedback)
 player.status_changed.connect(_on_status_audio);fstate.changed.connect(_on_progress_changed);(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
 get_tree().auto_accept_quit=false
 if not await _await_navigation():return
 ready_for_play=true
 if not testing:load_progress(false)

 var clock:=Timer.new();clock.wait_time=1.0;clock.timeout.connect(_lodge_tick);add_child(clock);clock.start()
