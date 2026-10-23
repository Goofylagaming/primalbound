extends "res://scripts/frontier_stronghold/frontier_stronghold_world.gd"
func _ready()->void:
 process_mode=Node.PROCESS_MODE_PAUSABLE;name="PrimalboundFrontierStronghold";fstate=RangedState.new();frontier_store=RangedSave.new();state=fstate
 var args:=OS.get_cmdline_user_args();testing=args.has("--ranged-test") or args.has("--ranged-reload") or args.has("--ranged-capture") or args.has("--frontier-stronghold-test") or args.has("--frontier-stronghold-reload") or args.has("--frontier-stronghold-capture") or args.has("--frontier-siege-test") or args.has("--frontier-siege-reload") or args.has("--frontier-trade-test") or args.has("--frontier-trade-reload") or args.has("--frontier-home-test") or args.has("--frontier-home-reload") or args.has("--settlement-test") or args.has("--settlement-reload") or args.has("--homestead-test") or args.has("--homestead-reload") or args.has("--wasd-test") or args.has("--riding-test") or args.has("--riding-reload") or args.has("--squad-test") or args.has("--squad-reload") or args.has("--gear-test") or args.has("--gear-reload") or args.has("--expedition-test") or args.has("--expedition-reload") or args.has("--expedition-travel-test") or args.has("--frontier-test") or args.has("--frontier-reload") or args.has("--sanctuary-test") or args.has("--sanctuary-reload") or args.has("--self-test") or args.has("--verify-persistence") or args.has("--presentation-test")
 _create_environment();_build_zone();_create_actors();_add_companion_pick_area();player.state=fstate;player.move_speed=8.0;player.acceleration=24.0;player.chase_distance=85;companion.teleport_distance=38;apply_active_companion();_reset_actor_positions();_create_camera();camera_controller.max_zoom=38;camera_controller.min_zoom=7;camera_controller.set_zoom(26)
 hud=RangedHUD.new();add_child(hud);hud.setup(self);audio=FeedbackAudio.new();audio.world=self;add_child(audio);feedback=InteractionFeedback.new();feedback.world=self;add_child(feedback);player.status_changed.connect(_on_status_audio);fstate.changed.connect(_on_progress_changed);(fstate as GearState).equipment_changed.connect(_on_equipment_changed);get_tree().auto_accept_quit=false
 if not await _await_navigation():return
 ready_for_play=true;if not testing:load_progress(false)
func snapshot()->Dictionary:
 var p:=player.global_position;return {"version":RangedSave.RANGED_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}
func save_progress(manual:bool=true)->bool:
 if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
 if testing:return true
 if save_blocked:return false
 var ok:=frontier_store.write_save(snapshot(),RangedSave.RANGED_PATH);hud.save_status="M16 saved locally" if ok else "SAVE FAILED";return ok
func load_progress(manual:bool=true)->bool:
 if raid_active or transitioning or pending_spawn or in_combat():return false
 var data:=frontier_store.load_save(RangedSave.RANGED_PATH);if data.is_empty():
  save_blocked=FileAccess.file_exists(RangedSave.RANGED_PATH) or FileAccess.file_exists(RangedSave.RANGED_PATH+".bak")
  return false
 save_blocked=false
 return apply_snapshot(data)
func apply_snapshot(data:Dictionary)->bool:
 if not RangedSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
 transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true
func import_m15()->bool:
 if testing or not can_change_gear():return false
 var old:=FrontierStrongholdSave.new().load_save();var data:=RangedSave.migrate_m15(old)
 if data.is_empty():player.emit_status("No valid M15 checkpoint found. Nothing changed.");return false
 if not frontier_store.write_save(data,RangedSave.RANGED_PATH):player.emit_status(frontier_store.last_error);return false
 save_blocked=false;return apply_snapshot(data)
func _create_actors()->void:
 player=RangedPlayer.new();player.state=state;player.adventure=self;player.position=CampaignCatalog.TOWN_SPAWN;add_child(player)
 companion=RidingCompanion.new();companion.position=CampaignCatalog.TOWN_SPAWN+Vector3(2,0.1,1);add_child(companion);companion.setup(player)
func in_combat()->bool:
 if get_tree()!=null:
  for shot in get_tree().get_nodes_in_group("ranged_projectiles"):
   if shot.flight_world==self:return true
 return super.in_combat()
func ammo_action(id:String,buy:bool)->String:
 if not can_change_gear() or not service_near("smith"):return "Approach the Outfitter outside combat to resupply."
 var result:=(fstate as RangedState).supply_ammo(id,buy);player.emit_status(result);save_progress(false);return result
func _restore_progress(data:Dictionary)->void:
 await super._restore_progress(data)
 hud.save_status="M16 backup recovered" if frontier_store.recovered_backup else "M16 checkpoint loaded"
 player.emit_status(hud.save_status)
func new_expedition()->void:
 if not can_change_gear():return
 save_blocked=false;_clear_raid_runtime();fstate.restore(RangedState.new().snapshot());tier=1;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
 await _switch_zone(0,false);apply_active_companion();player.sync_equipment();save_progress(true)

func _make_raid_enemy(index:int)->FrontierRaidEnemy:
 return RangedRaider.new() if index%3==0 else FrontierRaidEnemy.new()
