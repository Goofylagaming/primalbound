extends "res://scripts/workshop/workshop_world.gd"
## M19 Field Guide layer: physical research clues + shared species Codex.

var field_clues:Array[FieldGuideClue]=[]

func _ready()->void:
 process_mode=Node.PROCESS_MODE_PAUSABLE
 name="PrimalboundFieldGuide"
 fstate=FieldGuideState.new();frontier_store=FieldGuideSave.new();state=fstate
 var args:=OS.get_cmdline_user_args()
 testing=args.has("--field-guide-test") or args.has("--field-guide-reload") or args.has("--field-guide-capture") or args.has("--workshop-test") or args.has("--workshop-reload") or args.has("--workshop-capture") or args.has("--magic-test") or args.has("--magic-reload") or args.has("--magic-capture") or args.has("--ranged-test") or args.has("--ranged-reload") or args.has("--ranged-capture") or args.has("--frontier-stronghold-test") or args.has("--frontier-stronghold-reload") or args.has("--frontier-stronghold-capture") or args.has("--frontier-siege-test") or args.has("--frontier-siege-reload") or args.has("--frontier-trade-test") or args.has("--frontier-trade-reload") or args.has("--frontier-home-test") or args.has("--frontier-home-reload") or args.has("--settlement-test") or args.has("--settlement-reload") or args.has("--homestead-test") or args.has("--homestead-reload") or args.has("--wasd-test") or args.has("--riding-test") or args.has("--riding-reload") or args.has("--squad-test") or args.has("--squad-reload") or args.has("--gear-test") or args.has("--gear-reload") or args.has("--expedition-test") or args.has("--expedition-reload") or args.has("--expedition-travel-test") or args.has("--frontier-test") or args.has("--frontier-reload") or args.has("--sanctuary-test") or args.has("--sanctuary-reload") or args.has("--self-test") or args.has("--verify-persistence") or args.has("--presentation-test")
 _create_environment();_build_zone();_create_actors();_add_companion_pick_area()
 player.state=fstate;player.move_speed=8.0;player.acceleration=24.0;player.chase_distance=85;companion.teleport_distance=38
 apply_active_companion();_reset_actor_positions();_create_camera();camera_controller.max_zoom=38;camera_controller.min_zoom=7;camera_controller.set_zoom(26)
 hud=FieldGuideHUD.new();add_child(hud);hud.setup(self)
 audio=FeedbackAudio.new();audio.world=self;add_child(audio)
 feedback=InteractionFeedback.new();feedback.world=self;add_child(feedback)
 player.status_changed.connect(_on_status_audio);fstate.changed.connect(_on_progress_changed);(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
 get_tree().auto_accept_quit=false
 if not await _await_navigation():return
 ready_for_play=true
 if not testing:load_progress(false)

func _build_routes()->void:
 super._build_routes()
 field_clues.clear()
 if in_dungeon:return
 var locations:=camps()
 if locations.size()<4:return
 var map_id:=ExpeditionCatalog.map_id(tier,region)
 var positions:Array[Vector3]=[locations[1]+Vector3(3,0,4),locations[3]+Vector3(-3,0,4)]
 for i in range(2):
  var clue:=FieldGuideClue.new()
  clue.species_id=FieldGuideCatalog.species_for_map(map_id,i)
  clue.clue_kind=FieldGuideCatalog.clue_kind(i)
  clue.position=positions[i]
  clue.adventure=self
  zone_root.add_child(clue)
  field_clues.append(clue)

func study_field_clue(species_id:String,kind:String)->bool:
 if kind not in ["tracks","nest"] or not FieldGuideCatalog.valid_id(species_id):return false
 var fresh:bool=(fstate as FieldGuideState).record_codex_event(species_id,kind)
 var profile:=FieldGuideCatalog.profile(species_id)
 player.emit_status("%s %s %s."%["Documented" if fresh else "Already documented",profile.name,"tracks" if kind=="tracks" else "nest"])
 if fresh:save_progress(false)
 hud.refresh()
 return fresh

func record_species_event(species_id:String,event:String)->bool:
 var fresh:bool=(fstate as FieldGuideState).record_codex_event(species_id,event)
 if fresh and is_instance_valid(hud):hud.refresh()
 return fresh

func snapshot()->Dictionary:
 var p:=player.global_position
 return {"version":FieldGuideSave.GUIDE_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual:bool=true)->bool:
 if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
 if testing:return true
 if save_blocked:return false
 var ok:=frontier_store.write_save(snapshot(),FieldGuideSave.GUIDE_PATH)
 hud.save_status="M19 saved locally" if ok else "SAVE FAILED"
 return ok

func load_progress(manual:bool=true)->bool:
 if raid_active or transitioning or pending_spawn or in_combat():return false
 var data:=frontier_store.load_save(FieldGuideSave.GUIDE_PATH)
 if data.is_empty():
  save_blocked=FileAccess.file_exists(FieldGuideSave.GUIDE_PATH) or FileAccess.file_exists(FieldGuideSave.GUIDE_PATH+".bak")
  return false
 save_blocked=false
 return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
 if not FieldGuideSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
 transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func import_m18()->bool:
 if testing or not can_change_gear():return false
 var old:=FieldGuideSave.read_m18();var data:=FieldGuideSave.migrate_m18(old)
 if data.is_empty():player.emit_status("No valid M18 checkpoint found. Nothing changed.");return false
 if not frontier_store.write_save(data,FieldGuideSave.GUIDE_PATH):player.emit_status(frontier_store.last_error);return false
 save_blocked=false;return apply_snapshot(data)

func import_m17()->bool:return false

func _restore_progress(data:Dictionary)->void:
 await super._restore_progress(data)
 (fstate as FieldGuideState).sync_companion_codex(false)
 hud.save_status="M19 backup recovered" if frontier_store.recovered_backup else "M19 checkpoint loaded"
 player.emit_status(hud.save_status+" / Field Guide, Workshop and all earlier progression restored.")
 hud.refresh()

func new_expedition()->void:
 if not can_change_gear():return
 save_blocked=false;_clear_raid_runtime();fstate.restore(FieldGuideState.new().snapshot());tier=1;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
 await _switch_zone(0,false);apply_active_companion();player.sync_equipment()
 if companion is WorkshopCompanion:(companion as WorkshopCompanion).set_summoned(false,false)
 hud.refresh();save_progress(true)
