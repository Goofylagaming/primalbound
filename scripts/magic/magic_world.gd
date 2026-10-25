extends "res://scripts/ranged/ranged_world.gd"

func _ready()->void:
 process_mode=Node.PROCESS_MODE_PAUSABLE
 name="PrimalboundAetherbound"
 fstate=MagicState.new();frontier_store=MagicSave.new();state=fstate
 var args:=OS.get_cmdline_user_args()
 testing=args.has("--magic-test") or args.has("--magic-reload") or args.has("--magic-capture") or args.has("--ranged-test") or args.has("--ranged-reload") or args.has("--ranged-capture") or args.has("--frontier-stronghold-test") or args.has("--frontier-stronghold-reload") or args.has("--frontier-stronghold-capture") or args.has("--frontier-siege-test") or args.has("--frontier-siege-reload") or args.has("--frontier-trade-test") or args.has("--frontier-trade-reload") or args.has("--frontier-home-test") or args.has("--frontier-home-reload") or args.has("--settlement-test") or args.has("--settlement-reload") or args.has("--homestead-test") or args.has("--homestead-reload") or args.has("--wasd-test") or args.has("--riding-test") or args.has("--riding-reload") or args.has("--squad-test") or args.has("--squad-reload") or args.has("--gear-test") or args.has("--gear-reload") or args.has("--expedition-test") or args.has("--expedition-reload") or args.has("--expedition-travel-test") or args.has("--frontier-test") or args.has("--frontier-reload") or args.has("--sanctuary-test") or args.has("--sanctuary-reload") or args.has("--self-test") or args.has("--verify-persistence") or args.has("--presentation-test")
 _create_environment();_build_zone();_create_actors();_add_companion_pick_area()
 player.state=fstate;player.move_speed=8.0;player.acceleration=24.0;player.chase_distance=85;companion.teleport_distance=38
 apply_active_companion();_reset_actor_positions();_create_camera();camera_controller.max_zoom=38;camera_controller.min_zoom=7;camera_controller.set_zoom(26)
 hud=MagicHUD.new();add_child(hud);hud.setup(self)
 audio=FeedbackAudio.new();audio.world=self;add_child(audio)
 feedback=InteractionFeedback.new();feedback.world=self;add_child(feedback)
 player.status_changed.connect(_on_status_audio);fstate.changed.connect(_on_progress_changed);(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
 get_tree().auto_accept_quit=false
 if not await _await_navigation():return
 ready_for_play=true
 if not testing:load_progress(false)

func _create_actors()->void:
 player=MagicPlayer.new();player.state=state;player.adventure=self;player.position=CampaignCatalog.TOWN_SPAWN;add_child(player)
 companion=RidingCompanion.new();companion.position=CampaignCatalog.TOWN_SPAWN+Vector3(2,0.1,1);add_child(companion);companion.setup(player)

func snapshot()->Dictionary:
 var p:=player.global_position
 return {"version":MagicSave.MAGIC_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual:bool=true)->bool:
 if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
 if testing:return true
 if save_blocked:return false
 var ok:=frontier_store.write_save(snapshot(),MagicSave.MAGIC_PATH)
 hud.save_status="M17 saved locally" if ok else "SAVE FAILED"
 return ok

func load_progress(manual:bool=true)->bool:
 if raid_active or transitioning or pending_spawn or in_combat():return false
 var data:=frontier_store.load_save(MagicSave.MAGIC_PATH)
 if data.is_empty():
  save_blocked=FileAccess.file_exists(MagicSave.MAGIC_PATH) or FileAccess.file_exists(MagicSave.MAGIC_PATH+".bak")
  return false
 save_blocked=false
 return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
 if not MagicSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
 transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func import_m16()->bool:
 if testing or not can_change_gear():return false
 var old:=MagicSave.read_m16();var data:=MagicSave.migrate_m16(old)
 if data.is_empty():player.emit_status("No valid M16 checkpoint found. Nothing changed.");return false
 if not frontier_store.write_save(data,MagicSave.MAGIC_PATH):player.emit_status(frontier_store.last_error);return false
 save_blocked=false
 return apply_snapshot(data)

func import_m15()->bool:return false

func _restore_progress(data:Dictionary)->void:
 await super._restore_progress(data)
 hud.save_status="M17 backup recovered" if frontier_store.recovered_backup else "M17 checkpoint loaded"
 player.emit_status(hud.save_status+" / Aether, spellbook and mastery restored.")

func new_expedition()->void:
 if not can_change_gear():return
 save_blocked=false;_clear_raid_runtime();fstate.restore(MagicState.new().snapshot());tier=1;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
 await _switch_zone(0,false);apply_active_companion();player.sync_equipment();save_progress(true)

func in_combat()->bool:
 if get_tree()!=null:
  for shot in get_tree().get_nodes_in_group("magic_projectiles"):
   if shot.magic_world==self:return true
 return super.in_combat()

func _spell_multiplier(spell:Dictionary)->float:
 var kind:=str(ExpeditionCatalog.palette(region).kind)
 var school:=str(spell.school)
 if school=="Cinderweave" and kind in ["ice","crystal"]:return 1.25
 if school=="Glassfrost" and kind in ["ice","crystal"]:return 0.72
 if school=="Dawnward" and kind=="rift":return 1.25
 if school=="Riftshade" and kind=="rift":return 0.72
 if school=="Stormsong" and kind in ["coast","marsh"]:return 1.15
 if school=="Rootcraft" and kind=="lava":return 0.82
 return 1.0

func cast_hotkey(slot:int)->bool:
 if not fstate is MagicState or (fstate as MagicState).combat_class()!="magic":return false
 var target:Node3D=player.combat_target if is_instance_valid(player.combat_target) else null
 return cast_spell((fstate as MagicState).active_spell(slot),target)

func cast_spell(spell_id:String,target:Node3D=null)->bool:
 if not fstate is MagicState or (fstate as MagicState).combat_class()!="magic" or is_riding() or transitioning or get_tree().paused:return false
 var s:=fstate as MagicState;var d:=MagicCatalog.spell(spell_id)
 if d.is_empty() or not s.can_cast(spell_id):
  player.emit_status("Spell unavailable: check Aether, cooldown and campaign tier.");return false
 var type:=str(d.type)
 if type in ["projectile","aoe"] and not is_instance_valid(target):
  player.emit_status("Choose an enemy target first.");return false
 if type=="projectile" and not (player as MagicPlayer).clear_shot(target):
  player.emit_status("Spell path blocked by cover.");return false
 if not s.spend_cast(spell_id):return false
 if is_instance_valid(audio):audio.play("magic_ability")
 var multiplier:=_spell_multiplier(d)
 match type:
  "projectile":
   var shot:=MagicProjectile.new()
   if has_method("_acquire_magic_projectile"):shot=call("_acquire_magic_projectile") as MagicProjectile
   shot.target=target;shot.shooter=player;shot.magic_world=self;shot.source_state=s;shot.spell_id=spell_id
   shot.damage=s.spell_damage(spell_id)*multiplier;shot.speed=24.0+float(d.tier);shot.remaining=float(d.range)+1.0
   shot.refresh_appearance();shot.visible=true;shot.set_physics_process(true)
   zone_root.add_child(shot);shot.global_position=player.global_position+Vector3(0,1.0,0);shot.direction=(target.global_position+Vector3(0,1.0,0)-shot.global_position).normalized()
   target.engaged=true
  "aoe":
   var center:=target.global_position;var hits:=0
   for enemy in enemies.duplicate():
    if is_instance_valid(enemy) and not enemy.dead and enemy.global_position.distance_to(center)<=float(d.radius):
     enemy.take_damage(s.spell_damage(spell_id)*multiplier,false);hits+=1
   if hits>0 and is_instance_valid(audio):audio.play("magic_hit")
   player.emit_status("%s struck %d target%s."%[d.name,hits,"" if hits==1 else "s"])
  "ward":
   s.add_ward(18.0+float(d.tier)*7.0);player.emit_status("%s raised a %d-point ward."%[d.name,int(18+int(d.tier)*7)])
  "heal":
   var amount:=10.0+float(d.tier)*4.0;s.add_ward(float(d.tier));player.heal(amount);player.emit_status("%s restored %d health."%[d.name,int(amount)])
  "movement":
   var forward:Vector3=-player.global_transform.basis.z;var destination:=player.global_position+forward*float(d.range)
   player.global_position=WorldNavigation.nearest(player,destination)+Vector3(0,0.1,0);player.cancel_action();player.emit_status(d.name+" shifted your position.")
 record_event("MAGIC / %s / %s"%[d.name,d.school])
 return true

func magic_impact(spell_id:String,target:Node3D)->void:
 var d:=MagicCatalog.spell(spell_id)
 if d.is_empty() or not is_instance_valid(target):return
 if str(d.school)=="Glassfrost":target.velocity*=0.2
 if str(d.school)=="Stormsong":
  var best:Node3D=null;var distance:=INF
  for enemy in enemies:
   if is_instance_valid(enemy) and enemy!=target and not enemy.dead:
    var current:=enemy.global_position.distance_to(target.global_position)
    if current<5.0 and current<distance:distance=current;best=enemy
  if is_instance_valid(best):
   best.take_damage((fstate as MagicState).spell_damage(spell_id)*0.35,false)
   if is_instance_valid(audio):audio.play("magic_hit")

func _make_raid_enemy(index:int)->FrontierRaidEnemy:
 if index%5==0:return MagicRaider.new()
 return super._make_raid_enemy(index)

func _physics_process(delta:float)->void:
 super._physics_process(delta)
 if ready_for_play and not transitioning and not get_tree().paused and fstate is MagicState:(fstate as MagicState).tick_magic(delta)
