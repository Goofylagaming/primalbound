extends Node
var checks:=0
var failures:Array[String]=[]
var world:Node
func _ready()->void:call_deferred("run")
func check(ok:bool,message:String)->void:
 checks+=1
 if not ok:failures.append(message);push_error("FAIL: "+message)
func frames(n:int)->void:
 for i in range(n):await get_tree().physics_frame
func envelope(s:FrontierStrongholdState,version:int=16)->Dictionary:
 return {"version":version,"tier":1,"region":0,"dungeon":false,"health":100,"position":[-48,0.1,45],"state":s.snapshot()}
func unit_tests()->void:
 check(RangedCatalog.ids().size()==70,"seven families across ten tiers")
 var retained_arsenal:=GearCatalog.arsenal_ids()
 check(GearCatalog.all_ids().size()==174 and retained_arsenal.has("t10_greatsword") and retained_arsenal.has("r10_spine"),"all M15 equipment remains available after later class additions")
 for t in range(1,11):
  for id in RangedCatalog.ids(t):
   var d:=GearCatalog.item(id)
   check(d.tier==t and d.get("class")=="ranged" and d.damage>0 and d.reach>=8,"valid ranged definition "+id)
   check(int(d.required)==t*1000,"ranged tier requires its own campaign clear "+id)
   check(not RangedCatalog.ammo_data(d.ammo).is_empty(),"matching ammunition "+id)
   var s:=RangedState.new();s.coins=1000000;s.frontier=t*1000+1
   check(s.forge(id,true).begins_with("Bought"),"weapon purchase unlock "+id)
   s.equip(id);check(s.loadout.main==id,"equip "+id)
   if d.two_handed:check(s.loadout.off=="","two handed shield exclusion "+id)
   s.ammunition.clear();check(not s.consume_ammo(),"empty stack never fires "+id)
   check(s.supply_ammo(d.ammo,true).begins_with("Supplied") and s.ammo_count()==30,"matching stack purchase "+id)
   check(s.consume_ammo() and s.ammo_count()==29,"one released shot spends one charge "+id)
   if t>1:
    s.frontier=t*1000;var before:=s.snapshot()
    s.forge(id,true);s.supply_ammo(d.ammo,true);check(s.snapshot()==before,"locked tier transactions atomic "+id)
   check(RangedSave.valid(envelope(s)),"ranged loadout validates "+id)
 var locked_tier_one:=RangedState.new();locked_tier_one.frontier=1000;locked_tier_one.coins=100000
 var locked_snapshot:=locked_tier_one.snapshot()
 check(locked_tier_one.forge("r01_reed",true).begins_with("Clear campaign stage 1000") and locked_tier_one.snapshot()==locked_snapshot,"tier-one ranged gear stays locked until tier one is cleared")
 check(locked_tier_one.supply_ammo("01_arrow",true).begins_with("Clear campaign stage 1000") and locked_tier_one.snapshot()==locked_snapshot,"tier-one ammunition stays locked until tier one is cleared")
 var s:=RangedState.new();s.frontier=1001;s.equip("r01_reed");s.ammunition={"01_arrow":999};var before:=s.snapshot();s.supply_ammo("01_arrow",true);check(s.snapshot()==before,"stack cap never spends coins")
 s.ammunition.clear();s.inventory={};s.village_stock={"Mosswood":2,"Flint":2,"Mosswood Fibre":1};s.bank={"Mosswood":10};var bank:=s.bank.duplicate(true)
 check(s.supply_ammo("01_arrow",false).begins_with("Supplied") and s.village_stock.is_empty() and s.bank==bank,"ammo crafting spends stock before pack and never bank")
 var old:=FrontierStrongholdState.new();old.coins=100000;old.bank={"Mosswood":100,"Flint":100,"Mosswood Fibre":100,"Ash Ore":100};old.build(0,"home");old.build(1,"store");old.village_stock={"Mosswood":100,"Flint":100,"Mosswood Fibre":100,"Ash Ore":100};old.build_wall(0);old.build_wall(1);old.build_tower(0);old.recruit("Rowan");old.assign_repairer("Rowan",true)
 # Exercise every map's persistent records, not just the active settlement.
 for t in range(1,11):
  for r in range(20):old.activate_map(t,r);old.visit_map(t,r)
 old.activate_map(1,0)
 var legacy:=envelope(old,15);var original:=JSON.stringify(legacy);var migrated:=RangedSave.migrate_m15(legacy)
 check(not migrated.is_empty() and RangedSave.valid(migrated),"M15 import with all 200 visited maps validates")
 check(JSON.stringify(legacy)==original,"migration input bytes unchanged")
 for key in legacy.state:
  if key not in ["gear","gear_mail"]:check(migrated.state[key]==legacy.state[key],"M15 field preserved: "+key)
 check(migrated.state.loadout==legacy.state.loadout,"import never switches equipped melee")
 old.gear={"scout_sword":60};old.loadout={"main":"scout_sword","off":"","head":"","chest":"","hands":"","legs":"","boots":""};var full:=RangedSave.migrate_m15(envelope(old,15));check(not full.is_empty() and full.state.gear_mail.get("r01_reed",0)==1,"starter overflow uses reward mail")
 old.gear_mail={"scout_sword":10000};var packed:=RangedSave.migrate_m15(envelope(old,15))
 check(not packed.is_empty() and packed.state.gear==old.gear and packed.state.gear_mail==old.gear_mail,"completely full gear/mail still imports losslessly")
 for malformed in [null,[],{},"bad"]:
  var invalid:=legacy.duplicate(true);invalid.state.homesteads["0"]=malformed
  check(RangedSave.migrate_m15(invalid).is_empty(),"malformed legacy homestead rejected without throwing")
  invalid=migrated.duplicate(true);invalid.state.homesteads["0"]=malformed
  check(not RangedSave.valid(invalid),"malformed M16 homestead rejected without throwing")
 var legacy_path:="user://m16_import_fixture.json";var legacy_store:=FrontierStrongholdSave.new()
 check(legacy_store.write_save(legacy,legacy_path),"M15 import fixture writes")
 var legacy_bytes:=FileAccess.get_file_as_bytes(legacy_path)
 check(not RangedSave.migrate_m15(RangedSave.read_m15(legacy_path)).is_empty() and FileAccess.get_file_as_bytes(legacy_path)==legacy_bytes,"import reads legacy file without changing bytes")
 for value in [-1,0,1000,1.5,"9"]:
  var bad:=migrated.duplicate(true);bad.state.ammunition["01_arrow"]=value;check(not RangedSave.valid(bad),"invalid ammo count rejected")
 var bad:=migrated.duplicate(true);bad.state.ammunition["01_fake"]=1;check(not RangedSave.valid(bad),"unknown ammo rejected")
 bad=migrated.duplicate(true);bad.state.ranged_xp=-1;check(not RangedSave.valid(bad),"negative XP rejected")
 check(not RangedSave.valid({}) and RangedSave.migrate_m15({}).is_empty(),"malformed envelope rejected")
 var store:=RangedSave.new();var path:="user://m16_roundtrip_test.json"
 check(store.write_save(migrated,path),"write migrated checkpoint")
 migrated.state.ranged_xp=88;check(store.write_save(migrated,path),"write with verified backup")
 var broken:=FileAccess.open(path,FileAccess.WRITE);broken.store_string("{broken");broken.close()
 var recovered:=store.load_save(path);check(store.recovered_backup and recovered.state.ranged_xp==0,"corrupt primary recovers previous valid backup")
 check(not store.write_save(bad,path) and store.load_save(path)==recovered,"invalid write leaves backup intact")
 migrated.state.ranged_xp=88;check(store.write_save(migrated,"user://m16_separate_process.json"),"write fixture for separate process")
func run()->void:
 unit_tests()
 world=load("res://scenes/ranged.tscn").instantiate();add_child(world)
 for i in range(900):
  await frames(1)
  if world.ready_for_play:break
 check(world.ready_for_play and world.fstate is RangedState and world.player is RangedPlayer,"M16 production scene boots")
 var s:=world.fstate as RangedState;var player:=world.player as RangedPlayer
 var audio_events:Array[String]=[]
 world.audio.cue_played.connect(func(kind:String):audio_events.append(kind))
 world.companion.set_physics_process(false)
 player.global_position=Vector3(-48,0.4,45);player.set_physics_process(false)
 var enemy:=FrontierEnemy.new();enemy.adventure=world;enemy.configured_hp=10000;enemy.display_name="Ranged test target";world.zone_root.add_child(enemy);enemy.global_position=player.global_position+Vector3(0,0,-8);enemy.home=enemy.global_position;enemy.set_physics_process(false)
 await frames(3)
 for family in RangedCatalog.FAMILIES:
  var id:="r01_"+str(family);s.obtain(id);s.equip(id);player.sync_equipment();s.ammunition[s.main_item().ammo]=30
  var visual:=player._visual_root as GearVisual
  check(visual.rendered_slots.has("main") and visual.rendered_slots.has("ammunition"),"weapon and quiver visible "+family)
  check(visual.weapon.name=="Ranged_"+family,"distinct family model "+family)
  var hp:=enemy.health;var ammo:=s.ammo_count();var xp:=s.ranged_xp
  var ability_cues_before:=audio_events.count("ranged_ability");var hit_cues_before:=audio_events.count("ranged_hit")
  player.resolve_combat_hit(enemy)
  check(enemy.health==hp and s.ammo_count()==ammo-1,"damage waits for flight "+family)
  check(audio_events.count("ranged_ability")==ability_cues_before+1,"released ranged shot plays its ability cue "+family)
  check(world.in_combat(),"projectile blocks saving/equipment changes")
  await frames(40)
  check(enemy.health<hp and s.ranged_xp==xp+8,"projectile impact awards ranged XP "+family)
  check(audio_events.count("ranged_hit")==hit_cues_before+1,"confirmed projectile impact plays the ranged hit cue "+family)
 s.equip("r01_reed");player.sync_equipment();s.ammunition["01_arrow"]=30
 var hp:=enemy.health;player.resolve_combat_hit(enemy);enemy.position.x+=4;await frames(50);check(enemy.health==hp,"moving target can evade fixed trajectory");enemy.position.x-=4
 var wall:=StaticBody3D.new();wall.collision_layer=1;var collision:=CollisionShape3D.new();var shape:=BoxShape3D.new();shape.size=Vector3(4,4,1);collision.shape=shape;wall.add_child(collision);world.zone_root.add_child(wall);wall.global_position=player.global_position+Vector3(0,1,-4);await frames(3)
 var ammo:=s.ammo_count();check(not player.can_start_attack(enemy),"cover blocks targeting");player.resolve_combat_hit(enemy);check(s.ammo_count()==ammo,"blocked release spends no ammunition")
 wall.queue_free();await frames(3)
 s.ammunition.clear();check(not player.can_start_attack(enemy),"empty ammunition cancels attack")
 s.ammunition["01_arrow"]=30;player.mounted=true;ammo=s.ammo_count();player.resolve_combat_hit(enemy);check(s.ammo_count()==ammo,"mounted combat prohibited");player.mounted=false
 s.equip("scout_sword");hp=enemy.health;player.resolve_combat_hit(enemy);check(enemy.health<hp,"melee damage hook unchanged")
 s.equip("r01_latch");s.equip("scout_shield");check(s.shield_block()>0,"one-handed crossbow retains shield")
 s.equip("r01_horizon");check(s.shield_block()==0,"longbow excludes shield")
 enemy.engaged=false;player.cancel_action();world.hud.toggle_gear();await frames(2);check("Ranged Lv." in world.hud.preview_stats.text,"class-ready equipment UI displays ranged skill");world.hud.gear_panel.hide()
 var raider:FrontierRaidEnemy=world._make_raid_enemy(0);check(raider is RangedRaider,"M16 raid includes ranged AI");raider.free()

 # Exercise the actual wind-up loop rather than only the release hook.
 world.hud.gear_panel.hide();s.equip("r01_reed");s.ammunition["01_arrow"]=30;player.sync_equipment();player.attack(enemy);player.attack_cooldown=0
 hp=enemy.health;ammo=s.ammo_count();player._physics_process(0.016)
 check(is_instance_valid(player.pending_hit) and s.ammo_count()==ammo and enemy.health==hp,"attack wind-up has no immediate cost or damage")
 player.cancel_action();player._physics_process(0.5);await frames(40);check(s.ammo_count()==ammo and enemy.health==hp,"cancelled wind-up spends nothing")
 player.attack(enemy);player.attack_cooldown=0;player._physics_process(0.016);player._physics_process(0.5)
 check(s.ammo_count()==ammo-1,"automatic attack loop releases exactly one charge")
 await frames(40);check(enemy.health<hp,"automatic attack loop delivers projectile damage");player.cancel_action()
 # A projectile must also respect cover introduced after release.
 hp=enemy.health;player.resolve_combat_hit(enemy)
 wall=StaticBody3D.new();wall.collision_layer=1;collision=CollisionShape3D.new();shape=BoxShape3D.new();shape.size=Vector3(4,4,1);collision.shape=shape;wall.add_child(collision);world.zone_root.add_child(wall);wall.global_position=player.global_position+Vector3(0,1,-4)
 await frames(45);check(enemy.health==hp,"swept projectile collides with new cover during flight");wall.queue_free();await frames(3)
 # Pausing freezes already released projectiles.
 player.resolve_combat_hit(enemy);var shots:=get_tree().get_nodes_in_group("ranged_projectiles");var shot:Node3D=shots[0];var shot_position:=shot.global_position
 get_tree().paused=true;await frames(12);check(shot.global_position==shot_position,"pause freezes projectile flight");get_tree().paused=false;await frames(40)
 player.cancel_action();enemy.engaged=false
 s.coins=100000;s.bank={"Mosswood":100,"Flint":100,"Mosswood Fibre":100,"Ash Ore":100};s.build(0,"home");s.build(1,"store");s.village_stock={"Mosswood":100,"Flint":100,"Mosswood Fibre":100,"Ash Ore":100};s.build_wall(0);s.build_wall(1);s.build_tower(0);s.recruit("Rowan");s.assign_repairer("Rowan",true)
 check(s.wall_count()==2 and s.tower_count()==1 and s.repair_amount()==2,"M16 retains construction and repair crews")
 # Save/import roundtrip through the production world's restore path.
 var snapshot:Dictionary=world.snapshot();check(world.apply_snapshot(snapshot),"M16 accepts its production save")
 for i in range(900):
  await frames(1)
  if not world.transitioning:break
 check(s.wall_count()==2 and s.tower_count()==1 and s.loadout.main=="r01_reed","world restore keeps stronghold and ranged loadout")
 player.global_position=HomesteadCatalog.BOARD+Vector3(0,0.3,-8);await frames(3)
 check(world.raid_start(true),"M16 stronghold raid starts")
 var ranged_enemy:RangedRaider=null
 for foe in world.raid_enemies:
  if foe is RangedRaider:ranged_enemy=foe;break
 check(is_instance_valid(ranged_enemy),"live raid spawns ranged raider")
 if is_instance_valid(ranged_enemy):
  for foe in world.raid_enemies:foe.set_physics_process(false)
  ranged_enemy.global_position=player.global_position+Vector3(0,0,-8);ranged_enemy.raid_target=player.global_position+Vector3(0,0,30);ranged_enemy.shot_clock=0;ranged_enemy._physics_process(0.016)
  check(ranged_enemy.aim_clock>0,"ranged AI telegraphs before firing")
  ranged_enemy._physics_process(0.9);check(not get_tree().get_nodes_in_group("ranged_projectiles").is_empty(),"ranged AI releases physical projectile")
  var health:=player.health;await frames(45);check(player.health<health,"hostile projectile uses player armour/damage rules")
 world._clear_raid_runtime();player.cancel_action()
 check(RangedSave.valid(world.snapshot()),"production world snapshot validates")
 world.free();await frames(2)
 print("[Primalbound World] RANGED %s: %d checks completed"%["PASS" if failures.is_empty() else "FAIL",checks]);get_tree().quit(0 if failures.is_empty() else 1)
