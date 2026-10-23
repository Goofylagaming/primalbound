extends Node

var checks:=0
var failures:Array[String]=[]
var world:Node
const TEST_PATH:="user://m20_separate_process.json"

func check(ok:bool,message:String)->void:
 checks+=1
 if ok:print("  PASS: "+message)
 else:failures.append(message);push_error("FAIL: "+message)

func frames(n:int)->void:
 for _i in range(n):await get_tree().physics_frame

func clean(path:String)->void:
 for suffix in ["",".bak",".tmp"]:
  if FileAccess.file_exists(path+suffix):DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))

func envelope(s:LivingBestiaryState)->Dictionary:
 return {"version":20,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":s.snapshot()}

func unit_tests()->void:
 var old:=FieldGuideState.new()
 old.record_codex_event("allosaurus","tracks")
 var m19:Dictionary={"version":19,"tier":1,"region":0,"dungeon":false,"health":91.0,"position":[-49,0.2,45],"state":old.snapshot()}
 check(FieldGuideSave.valid(m19),"M19 migration fixture validates")
 var original:=m19.duplicate(true)
 var migrated:=LivingBestiarySave.migrate_m19(m19)
 check(m19==original,"M20 migration never mutates M19 source")
 check(LivingBestiarySave.valid(migrated) and migrated.version==20,"M19 converts to strict M20 checkpoint")
 var restored:=LivingBestiaryState.new();restored.restore(migrated.state)
 check(bool(restored.codex_entry("allosaurus").tracks),"M20 migration preserves Field Guide research")
 var data:=envelope(restored)
 check(LivingBestiarySave.valid(data),"fresh M20 state validates")
 var bad:=data.duplicate(true);bad.version=19
 check(not LivingBestiarySave.valid(bad),"M20 save rejects wrong milestone version")
 clean(TEST_PATH)
 var store:=LivingBestiarySave.new()
 check(store.write_save(data,TEST_PATH),"M20 atomic checkpoint writes")
 var loaded:=store.load_save(TEST_PATH)
 check(LivingBestiarySave.valid(loaded) and bool(loaded.state.codex.allosaurus.tracks),"M20 JSON roundtrip preserves M19 Codex data")

func run()->void:
 print("[Primalbound World] M20 Living Bestiary regression")
 unit_tests()
 get_tree().root.size=Vector2i(1280,720)
 world=load("res://scenes/living_bestiary.tscn").instantiate();add_child(world)
 for _i in range(900):
  await frames(1)
  if world.ready_for_play:break
 check(world.ready_for_play and world.testing,"M20 production scene boots with save isolation")
 if world.ready_for_play:
  check(world.fstate is LivingBestiaryState and world.hud is LivingBestiaryHUD,"M20 uses Living Bestiary state and Field Guide HUD")
  check(world.field_species.size()==2 and world.field_clues.size()==2,"outdoor map contains both roaming species and retained tracks/nests")
  var specimen:LivingSpecies=world.field_species[0]
  check(FieldGuideCatalog.valid_id(specimen.species_id) and not world.enemies.has(specimen),"roaming specimen uses stable Web ID and stays outside campaign enemy list")
  var frontier_before:int=world.fstate.frontier
  world.player.global_position=specimen.global_position+Vector3(0,0,10)
  await frames(5)
  check(bool((world.fstate as LivingBestiaryState).codex_entry(specimen.species_id).seen),"approaching roaming species automatically records Sighted")
  specimen.set_physics_process(false)
  specimen.take_damage(1.0,false)
  check(bool((world.fstate as LivingBestiaryState).codex_entry(specimen.species_id).fought) and world.in_combat(),"damaging roaming species records Fought and enters combat")
  specimen.take_damage(99999.0,false)
  await frames(2)
  var entry:Dictionary=(world.fstate as LivingBestiaryState).codex_entry(specimen.species_id)
  check(specimen.dead and bool(entry.defeated),"defeating roaming species records Defeated")
  check(world.fstate.frontier==frontier_before,"field specimen defeat never advances campaign stages")
  check(not world.in_combat(),"defeated field specimen cleanly ends its combat state")
  check(LivingBestiarySave.valid(world.snapshot()),"live M20 world snapshot validates")
  clean(TEST_PATH)
  var store:=LivingBestiarySave.new()
  check(store.write_save(world.snapshot(),TEST_PATH),"live M20 field research checkpoint retained for separate-process reload")
 world.free();await frames(3)
 print("[Primalbound World] LIVING BESTIARY %s: %d checks completed"%["PASS" if failures.is_empty() else "FAIL",checks])
 get_tree().quit(0 if failures.is_empty() else 1)

func _ready()->void:call_deferred("run")
