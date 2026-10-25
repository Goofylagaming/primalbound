extends Node
var checks:=0
var failures:Array[String]=[]
var world:Node

func check(ok:bool,message:String)->void:
 checks+=1
 if ok:print("  PASS: "+message)
 else:failures.append(message);push_error("FAIL: "+message)

func frames(n:int)->void:
 for _i in range(n):await get_tree().physics_frame

func _ready()->void:call_deferred("run")

func run()->void:
 print("[Primalbound World] M17 Aetherbound regression")
 check(MagicCatalog.ids().size()==120,"120 original ten-tier magic equipment definitions")
 check(MagicCatalog.spell_ids().size()==50,"50 original spells across ten tiers")
 for id in MagicCatalog.ids():
  var d:Dictionary=MagicCatalog.item(id)
  check(not d.is_empty() and d.get("class","")=="magic","legal magic gear: "+id)
  check(int(d.required)==int(d.tier)*1000,"magic gear requires its own tier clear: "+id)
 for id in MagicCatalog.spell_ids():
  var d:Dictionary=MagicCatalog.spell(id)
  check(not d.is_empty() and MagicCatalog.SCHOOLS.has(str(d.school)),"legal original spell: "+id)
 var s:=MagicState.new()
 check(s.owned("m01_wand")==1 and s.owned("m01_grimoire")==1,"new M17 state owns starter caster kit")
 check(int(MagicCatalog.item("m02_wand").required)==2000,"Tier 2 magic gear requires clearing Tier 2")
 s.coins=100000
 s.frontier=2000
 check(s.forge("m02_wand",true).begins_with("Clear campaign stage 2000"),"magic gear stays locked until its tier is cleared")
 s.frontier=2001
 check(s.forge("m02_wand",true).begins_with("Bought"),"magic gear unlocks after clearing its tier")
 check(s.spell_slots.size()==4 and s.active_spell(0)=="s01_0","four-slot spellbook starts with Tier 1 spells")
 check(s.max_aether()>=100 and s.magic_level()==1,"Aether and Magic level initialise")
 s.loadout.main="m01_wand";s.loadout.off="m01_grimoire"
 var before:=s.aether
 check(s.spend_cast("s01_0") and s.aether<before and s.mastery_rank("s01_0")>=1,"casting spends Aether and advances mastery")
 s.tick_magic(1.0);check(s.aether>0,"Aether regenerates during active play")
 s.frontier=1001
 check(s.equip_spell(1,"s02_0"),"Tier 2 spell unlock follows campaign gate")
 var tier3:Dictionary=MagicCatalog.item("m03_wand")
 check((tier3.cost as Dictionary).has("Aetherglass"),"higher-tier Magic crafting requires local Arcanist components")
 s=(MagicState.new() as MagicState)
 s.meta().reputation=25
 s.villagers["Rowan"]={"job":"idle","progress":0.0}
 check(s.assign_arcanist("Rowan",true) and s.arcanists().has("Rowan"),"reputation unlocks a local Arcanist assignment")
 var recipe:Dictionary=MagicCatalog.arcanist_recipe(s.active_map_id())
 for item in recipe.inputs:s.village_stock[item]=int(recipe.inputs[item])
 check(s._tick_arcanists(60.0) and int(s.arcane_components().get(str(recipe.output),0))>=1,"Arcanist converts local stock into the map's arcane component")
 var base:Dictionary={"version":16,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[0,0,0],"state":RangedState.new().snapshot()}
 check(RangedSave.valid(base),"fixture M16 save validates")
 var migrated:Dictionary=MagicSave.migrate_m16(base)
 check(MagicSave.valid(migrated) and migrated.version==17,"M16 migrates safely to M17")
 get_tree().root.size=Vector2i(1280,720)
 world=load("res://scenes/magic.tscn").instantiate();add_child(world)
 for _i in range(600):
  await frames(1)
  if world.ready_for_play:break
 check(world.ready_for_play and world.testing,"M17 world boots in isolated test mode")
 if world.ready_for_play:
  var audio_events:Array[String]=[]
  world.audio.cue_played.connect(func(kind:String):audio_events.append(kind))
  var ms:=world.fstate as MagicState
  ms.loadout.main="m01_wand";ms.loadout.off="m01_grimoire";world.player.sync_equipment()
  check(world.player is MagicPlayer and world.hud is MagicHUD,"M17 uses Magic player and Spellbook HUD")
  check((world.player._visual_root as GearVisual).rendered_slots.has("main"),"magic weapon has visible attached model")
  var enemy:=FrontierEnemy.new();enemy.adventure=world;enemy.configured_hp=250;enemy.position=world.player.global_position+Vector3(0,0,-5)
  world.zone_root.add_child(enemy);enemy.set_physics_process(false);world.enemies.append(enemy)
  var hp:=enemy.health;var ability_before:=audio_events.count("magic_ability");var impact_before:=audio_events.count("magic_hit")
  check(world.cast_spell("s01_0",enemy),"direct spell casts at a target")
  check(audio_events.count("magic_ability")==ability_before+1,"casting a spell plays the magic ability cue")
  for _i in range(120):
   await frames(1)
   if enemy.health<hp:break
  check(enemy.health<hp,"magic projectile applies damage")
  check(audio_events.count("magic_hit")==impact_before+1,"confirmed spell impact plays the magic hit cue")
  world.player.health=50;check(world.cast_spell("s01_3",null) and world.player.health>50,"healing spell restores explorer health")
  check(world.cast_spell("s01_2",null) and ms.ward_points>0,"ward spell creates absorb shield")
  ms.magic_xp=maxi(ms.magic_xp,144);ms.spell_mastery["s01_0"]=maxi(64,int(ms.spell_mastery.get("s01_0",0)));ms.arcane_components()["Aetherglass"]=maxi(2,int(ms.arcane_components().get("Aetherglass",0)))
  var snapshot:Dictionary=world.snapshot()
  check(MagicSave.valid(snapshot),"live M17 world snapshot validates")
  var store:=MagicSave.new()
  check(store.write_save(snapshot,"user://m17_separate_process.json"),"M17 checkpoint retained for separate-process reload")
  var roundtrip:=store.load_save("user://m17_separate_process.json")
  check(MagicSave.valid(roundtrip) and int(roundtrip.state.magic_xp)>=144,"M17 JSON roundtrip preserves Magic progression")
  world.enemies.erase(enemy);enemy.free()
 print("[Primalbound World] MAGIC %s: %d checks completed"%["PASS" if failures.is_empty() else "FAIL",checks])
 get_tree().quit(0 if failures.is_empty() else 1)
