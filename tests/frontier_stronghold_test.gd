extends Node
var checks:=0;var failures:Array[String]=[];var world:Node
func check(ok:bool,msg:String)->void:checks+=1;if not ok:failures.append(msg);push_error("FAIL: "+msg)
func frames(n:int)->void:
 for _i in range(n):await get_tree().physics_frame
func run()->void:
 print("[Primalbound World] M15 strongholds and arsenal regression")
 check(GearCatalog.ids().size()==24,"legacy 24 equipment definitions remain stable")
 check(GearCatalog.all_ids().size()==174,"M15 adds 150 tiered melee/armour definitions")
 for tier in range(1,11):
  var ids:=GearCatalog.tier_ids(tier);check(ids.size()==15,"tier %d has nine weapons, shield and five armour pieces"%tier)
  check(int(GearCatalog.item("t%02d_dagger"%tier).required)==tier*1000,"melee gear tier %d requires that tier's clear"%tier)
  for id in ids:
   var d:=GearCatalog.item(id);check(not d.is_empty() and int(d.tier)==tier,"legal tier item "+id)
 var dagger:=GearCatalog.item("t01_dagger");var hammer:=GearCatalog.item("t01_warhammer");var halberd:=GearCatalog.item("t01_halberd")
 check(float(dagger.interval)<float(hammer.interval) and float(dagger.damage)<float(hammer.damage),"dagger is faster/lighter than warhammer")
 check(float(halberd.reach)>3.5 and bool(halberd.two_handed) and str(halberd.damage_style)=="slash","halberd is long two-handed slash weapon")
 check(str(GearCatalog.item("t01_mace").damage_style)=="crush" and str(GearCatalog.item("t01_spear").damage_style)=="stab","melee damage styles preserved")
 check(int(GearCatalog.item("t10_greatsword").required)==10000,"tier 10 arsenal requires clearing tier ten")
 var state:=FrontierStrongholdState.new();state.coins=100000;state.frontier=1000;state.bank={"Mosswood":100,"Mosswood Fibre":100,"Flint":100,"Ash Ore":50}
 state.build(0,"home");state.build(1,"store");state.village_stock={"Mosswood":180,"Mosswood Fibre":100,"Flint":150,"Ash Ore":70,"Ancient Fragment":10}
 check(state.build_wall(0) and state.wall_count()==1,"wall section spends local supply and persists in stronghold state")
 check(state.build_wall(1) and state.build_tower(0),"two walls unlock a watchtower")
 check(state.build_guard_post() and state.guard_posts()==1,"guard post upgrade built")
 state.recruit("Rowan");state.recruit("Mira")
 check(state.assign_repairer("Rowan",true) and state.repairers().has("Rowan"),"resident can join repair crew")
 check(state.assign_guard("Rowan",true) and not state.repairers().has("Rowan"),"guard duty and repair duty are exclusive")
 check(state.assign_repairer("Mira",true) and state.repair_amount()==2,"repair crew contributes integrity recovery")
 check(state.defense_score()>FrontierSiegeState.new().defense_score(),"walls/towers/posts add real defence score")
 check(state.defense_volley_damage()>0,"watchtower adds automatic raid damage")
 var before:=state.gear_used();var result:=state.forge("t01_mace",false)
 check(result.begins_with("Clear campaign stage 1000") and state.gear_used()==before,"gear remains locked until its own tier is cleared")
 state.frontier=1001
 result=state.forge("t01_mace",false)
 check(result.begins_with("Crafted") and state.gear_used()==before+1,"tier-one melee weapon crafts after clearing tier one")
 check(state.forge("t02_mace",false).begins_with("Clear campaign stage 2000"),"tier-two weapon remains locked until tier two is cleared")
 var snap={"version":15,"tier":1,"region":0,"dungeon":false,"health":100,"position":[-48,0.1,45],"state":state.snapshot()}
 check(FrontierStrongholdSave.valid(snap),"M15 stronghold snapshot strictly validates")
 var legacy:=snap.duplicate(true);legacy.version=14;legacy.state.erase("stronghold_meta")
 check(FrontierSiegeSave.valid(legacy),"sanitized M14-compatible state remains valid")
 var migrated:=FrontierStrongholdSave.migrate_m14(legacy)
 check(FrontierStrongholdSave.valid(migrated) and migrated.state.stronghold_meta.size()==migrated.state.homesteads.size(),"M14 migration adds empty per-map strongholds")
 get_tree().root.size=Vector2i(1280,720);world=load("res://scenes/frontier_stronghold.tscn").instantiate();add_child(world)
 for _i in range(900):await frames(1);if world.ready_for_play:break
 check(world.ready_for_play and world.hud is FrontierStrongholdHUD,"M15 world boots with Stronghold HUD")
 var s:=world.fstate as FrontierStrongholdState;s.coins=100000;s.bank={"Mosswood":100,"Mosswood Fibre":100,"Flint":100,"Ash Ore":50};s.village_stock={};s.frontier=1001;s.build(0,"home");s.build(1,"store");s.village_stock={"Mosswood":180,"Mosswood Fibre":100,"Flint":150,"Ash Ore":70};s.build_wall(0);s.build_wall(1);s.build_tower(0);s.build_guard_post();s.recruit("Rowan");s.assign_repairer("Rowan",true)
 await world._switch_zone(0,false,false);await frames(10)
 check(world.zone_root.find_children("*","MeshInstance3D",true,false).size()>20,"stronghold art adds real wall/tower/building geometry")
 s.obtain("t02_halberd");s.equip("t02_halberd");world.player.sync_equipment();await frames(3)
 var vis:=world.player._visual_root as GearVisual
 check(vis.rendered_slots.has("main") and not vis.rendered_slots.has("off"),"tiered halberd renders and clears shield")
 check(world.player.combat_reach()>3.5 and world.player.combat_animation()=="spear","halberd uses long-reach polearm combat animation")
 s.obtain("t02_battleaxe");s.equip("t02_battleaxe");world.player.sync_equipment();await frames(3)
 check(world.player.combat_animation()=="sword" and vis.rendered_slots.has("main"),"battleaxe uses one-hand melee animation and visible model")
 world.free();await frames(2)
 print("[Primalbound World] FRONTIER STRONGHOLD %s: %d checks completed"%["PASS" if failures.is_empty() else "FAIL",checks]);get_tree().quit(0 if failures.is_empty() else 1)
func _ready()->void:call_deferred("run")
