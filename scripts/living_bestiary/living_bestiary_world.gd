extends "res://scripts/field_guide/field_guide_world.gd"
## M20 Living Bestiary: roaming stable-ID species feed the existing M19 Codex.

var field_species:Array[LivingSpecies]=[]

func _ready()->void:
 process_mode=Node.PROCESS_MODE_PAUSABLE
 name="PrimalboundLivingBestiary"
 fstate=LivingBestiaryState.new();frontier_store=LivingBestiarySave.new();state=fstate
 var args:=OS.get_cmdline_user_args()
 testing=args.has("--living-bestiary-test") or args.has("--living-bestiary-reload") or args.has("--field-guide-test") or args.has("--field-guide-reload") or args.has("--field-guide-capture") or args.has("--workshop-test") or args.has("--workshop-reload") or args.has("--workshop-capture") or args.has("--magic-test") or args.has("--magic-reload") or args.has("--magic-capture") or args.has("--ranged-test") or args.has("--ranged-reload") or args.has("--ranged-capture") or args.has("--frontier-stronghold-test") or args.has("--frontier-stronghold-reload") or args.has("--frontier-stronghold-capture") or args.has("--frontier-siege-test") or args.has("--frontier-siege-reload") or args.has("--frontier-trade-test") or args.has("--frontier-trade-reload") or args.has("--frontier-home-test") or args.has("--frontier-home-reload") or args.has("--settlement-test") or args.has("--settlement-reload") or args.has("--homestead-test") or args.has("--homestead-reload") or args.has("--wasd-test") or args.has("--riding-test") or args.has("--riding-reload") or args.has("--squad-test") or args.has("--squad-reload") or args.has("--gear-test") or args.has("--gear-reload") or args.has("--expedition-test") or args.has("--expedition-reload") or args.has("--expedition-travel-test") or args.has("--frontier-test") or args.has("--frontier-reload") or args.has("--sanctuary-test") or args.has("--sanctuary-reload") or args.has("--self-test") or args.has("--verify-persistence") or args.has("--presentation-test")
 _create_environment();_build_zone();_create_actors();_add_companion_pick_area()
 player.state=fstate;player.move_speed=8.0;player.acceleration=24.0;player.chase_distance=85;companion.teleport_distance=38
 apply_active_companion();_reset_actor_positions();_create_camera();camera_controller.max_zoom=38;camera_controller.min_zoom=7;camera_controller.set_zoom(26)
 hud=LivingBestiaryHUD.new();add_child(hud);hud.setup(self)
 audio=FeedbackAudio.new();audio.world=self;add_child(audio)
 feedback=InteractionFeedback.new();feedback.world=self;add_child(feedback)
 player.status_changed.connect(_on_status_audio);fstate.changed.connect(_on_progress_changed);(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
 get_tree().auto_accept_quit=false
 if not await _await_navigation():return
 ready_for_play=true
 if not testing:load_progress(false)

func _build_zone()->void:
 field_species.clear()
 super._build_zone()
 if not in_dungeon:_spawn_field_species()

func _spawn_field_species()->void:
 var locations:=camps()
 if locations.size()<5:return
 var map_id:=ExpeditionCatalog.map_id(tier,region)
 var positions:Array[Vector3]=[locations[0]+Vector3(8,0,6),locations[4]+Vector3(-8,0,-6)]
 for i in range(2):
  var specimen:=LivingSpecies.new()
  specimen.species_id=FieldGuideCatalog.species_for_map(map_id,2+i)
  specimen.adventure=self
  specimen.position=positions[i]
  zone_root.add_child(specimen)
  field_species.append(specimen)

func in_combat()->bool:
 if super.in_combat():return true
 for specimen in field_species:
  if is_instance_valid(specimen) and not specimen.dead and specimen.engaged:return true
 return false

func field_species_defeated(specimen:LivingSpecies)->void:
 if not is_instance_valid(specimen):return
 record_species_event(specimen.species_id,"defeated")
 player.emit_status("FIELD GUIDE / Defeated %s. Campaign stage progress unchanged."%specimen.display_name)
 if is_instance_valid(audio):audio.play("victory")
 save_progress(false)

func snapshot()->Dictionary:
 var p:=player.global_position
 return {"version":LivingBestiarySave.LIVING_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual:bool=true)->bool:
 if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
 if testing:return true
 if save_blocked:return false
 var ok:=frontier_store.write_save(snapshot(),LivingBestiarySave.LIVING_PATH)
 hud.save_status="M20 saved locally" if ok else "SAVE FAILED"
 return ok

func load_progress(manual:bool=true)->bool:
 if raid_active or transitioning or pending_spawn or in_combat():return false
 var data:=frontier_store.load_save(LivingBestiarySave.LIVING_PATH)
 if data.is_empty():
  save_blocked=FileAccess.file_exists(LivingBestiarySave.LIVING_PATH) or FileAccess.file_exists(LivingBestiarySave.LIVING_PATH+".bak")
  return false
 save_blocked=false
 return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
 if not LivingBestiarySave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
 transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func import_m19()->bool:
 if testing or not can_change_gear():return false
 var old:=LivingBestiarySave.read_m19();var data:=LivingBestiarySave.migrate_m19(old)
 if data.is_empty():player.emit_status("No valid M19 checkpoint found. Nothing changed.");return false
 if not frontier_store.write_save(data,LivingBestiarySave.LIVING_PATH):player.emit_status(frontier_store.last_error);return false
 save_blocked=false;return apply_snapshot(data)

func import_m18()->bool:return false

func _restore_progress(data:Dictionary)->void:
 await super._restore_progress(data)
 hud.save_status="M20 backup recovered" if frontier_store.recovered_backup else "M20 checkpoint loaded"
 player.emit_status(hud.save_status+" / living sightings and complete Field Guide restored.")
 hud.refresh()

func new_expedition()->void:
 if not can_change_gear():return
 save_blocked=false;_clear_raid_runtime();fstate.restore(LivingBestiaryState.new().snapshot());tier=1;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
 await _switch_zone(0,false);apply_active_companion();player.sync_equipment()
 if companion is WorkshopCompanion:(companion as WorkshopCompanion).set_summoned(false,false)
 hud.refresh();save_progress(true)
