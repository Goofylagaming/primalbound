extends Node

var checks:=0
var failures:Array[String]=[]
var world:Node
const TEST_PATH:="user://m19_separate_process.json"

func check(ok:bool,message:String)->void:
 checks+=1
 if ok:print("  PASS: "+message)
 else:failures.append(message);push_error("FAIL: "+message)

func frames(n:int)->void:
 for _i in range(n):await get_tree().physics_frame

func tap(code:int)->void:
 for pressed in [true,false]:
  var event:=InputEventKey.new();event.keycode=code;event.physical_keycode=code;event.pressed=pressed
  get_tree().root.push_input(event,true)

func envelope(s:FieldGuideState)->Dictionary:
 return {"version":19,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":s.snapshot()}

func clean(path:String)->void:
 for suffix in ["",".bak",".tmp"]:
  if FileAccess.file_exists(path+suffix):DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))

func codex_equal(a:Dictionary,b:Dictionary)->bool:
 for key in ["seen","tracks","nest","fought","defeated","recruited","hatched","mutant","owned","mastered"]:
  if bool(a.get(key,false))!=bool(b.get(key,false)):return false
 for key in ["best_level","best_growth","encounters"]:
  if int(a.get(key,0))!=int(b.get(key,0)):return false
 return true

func unit_tests()->void:
 check(FieldGuideCatalog.ORDER.size()==21,"Field Guide contains the 21 stable Web species IDs")
 var unique:Dictionary={}
 for id in FieldGuideCatalog.ORDER:
  check(FieldGuideCatalog.valid_id(id),"stable species ID resolves: "+id)
  unique[id]=true
  var profile:=FieldGuideCatalog.profile(id)
  check(not profile.is_empty() and profile.id==id and profile.abilities.size()>=2,"species reference includes role/diet/abilities: "+id)
  check(profile.hybrid is bool,"species explicitly distinguishes normal/hybrid: "+id)
 check(unique.size()==FieldGuideCatalog.ORDER.size(),"stable species IDs are unique")
 check(FieldGuideCatalog.valid_id("tyrannosaurus") and FieldGuideCatalog.valid_id("omniraptor") and FieldGuideCatalog.valid_id("triceratops"),"key shared Web IDs remain exact")
 check(FieldGuideCatalog.companion_species("cinder")=="tyrannosaurus","Cinder maps only to the exact shared Tyrannosaurus Web ID")
 check(FieldGuideCatalog.companion_species("ember").is_empty() and FieldGuideCatalog.companion_species("tide").is_empty(),"Velociraptor Ember and Austroraptor Tide remain honestly unmapped")

 var s:=FieldGuideState.new()
 var summary:=s.codex_summary()
 check(int(summary.total)==21 and int(summary.discovered)==0 and int(summary.owned)==0,"starter prototype companion does not invent shared Web ownership")
 var starter_unmapped:=s.unmapped_companions()
 check(starter_unmapped.size()==1 and starter_unmapped[0].id=="ember","starter Ember appears in World-only unmapped companion reference")
 check(FieldGuideCatalog.status_label(s.codex_entry("allosaurus"))=="MISSING","unresearched species begins missing")
 check(s.record_codex_event("allosaurus","tracks"),"tracks create fresh species research")
 check(FieldGuideCatalog.status_label(s.codex_entry("allosaurus"))=="STUDIED" and bool(s.codex_entry("allosaurus").seen),"tracks imply a studied/sighted entry")
 var before:=s.snapshot()
 check(not s.record_codex_event("allosaurus","tracks") and s.snapshot()==before,"duplicate clue research is atomic")
 for event in ["nest","fought","defeated","recruited","hatched","mutant"]:
  check(s.record_codex_event("allosaurus",event),"research event applies: "+event)
 check(bool(s.codex_entry("allosaurus").mastered) and FieldGuideCatalog.status_label(s.codex_entry("allosaurus"))=="MASTERED","complete research chain reaches mastered")
 check(not s.record_codex_event("not-a-species","seen"),"unknown species ID is rejected")
 check(not s.record_codex_event("tyrannosaurus","unknown"),"unknown research event is rejected")

 s.frontier=11
 check(s.claim_companion("cinder").contains("joined"),"Cinder recruitment succeeds in Field Guide state")
 var rex:=s.codex_entry("tyrannosaurus")
 check(bool(rex.recruited) and int(rex.best_level)>=1,"Cinder recruitment owns Tyrannosaurus entry")
 s.companion_xp["cinder"]=800
 s.sync_companion_codex(false)
 check(int(s.codex_entry("tyrannosaurus").best_level)>1 and int(s.codex_entry("tyrannosaurus").best_growth)>5,"best companion level/growth update from XP")
 for region in range(3):
  s.visit_map(1,region)
  check(s.discover_map(1,region),"Tier 1 landmark research recorded through real map API: "+str(region))
 check(s.clear_map_dungeon(1,0),"Tier 1 dungeon clear recorded through real map API")
 check(s.claim_companion("tide").contains("joined"),"Tide can still join the World roster")
 var unmapped:=s.unmapped_companions()
 var unmapped_ids:Array[String]=[]
 for companion in unmapped:unmapped_ids.append(str(companion.id))
 check(unmapped_ids==["ember","tide"],"unmapped World companions are listed separately from stable Web species")

 for map_id in [0,1,19,199]:
  var a:=FieldGuideCatalog.species_for_map(map_id,0);var b:=FieldGuideCatalog.species_for_map(map_id,1)
  check(FieldGuideCatalog.valid_id(a) and FieldGuideCatalog.valid_id(b) and a!=b,"map research clues resolve stable IDs: "+str(map_id))

 var old_state:=WorkshopState.new()
 var m18:Dictionary={"version":18,"tier":1,"region":0,"dungeon":false,"health":92.0,"position":[-49,0.2,45],"state":old_state.snapshot()}
 check(WorkshopSave.valid(m18),"M18 migration fixture validates")
 var original:=m18.duplicate(true);var migrated:=FieldGuideSave.migrate_m18(m18)
 check(m18==original,"M19 migration never mutates M18 source")
 check(FieldGuideSave.valid(migrated) and migrated.version==19 and migrated.state.codex.is_empty(),"M18 converts to valid empty M19 research layer")

 var data:=envelope(s)
 for id in data.state.codex:
  check(FieldGuideSave._entry_valid(data.state.codex[id]),"strict Codex entry validates: "+str(id))
 var inherited:Dictionary=data.duplicate(true);inherited.version=18;inherited.state.erase("codex")
 check(WorkshopSave.valid(inherited),"M19 retained M18 state still validates")
 check(FieldGuideSave.valid(data),"Field Guide snapshot passes strict validator")
 var bad:=data.duplicate(true);bad.state.codex["fake_species"]=s._fresh_codex_entry()
 check(not FieldGuideSave.valid(bad),"unknown Codex key is rejected")
 bad=data.duplicate(true);bad.state.codex["allosaurus"].best_growth=101
 check(not FieldGuideSave.valid(bad),"out-of-range best growth is rejected")

 clean(TEST_PATH)
 var store:=FieldGuideSave.new()
 check(store.write_save(data,TEST_PATH),"M19 atomic checkpoint writes")
 var loaded:=store.load_save(TEST_PATH)
 var roundtrip_ok:=FieldGuideSave.valid(loaded)
 if roundtrip_ok:
  var restored:=FieldGuideState.new();restored.restore(loaded.state)
  for id in data.state.codex:
   roundtrip_ok=roundtrip_ok and codex_equal(restored.codex_entry(str(id)),s.codex_entry(str(id)))
 check(roundtrip_ok,"JSON roundtrip preserves every Codex research field")
 check(store.write_save(data,TEST_PATH),"second M19 write preserves backup")
 var corrupt:=FileAccess.open(TEST_PATH,FileAccess.WRITE);corrupt.store_string("{broken");corrupt.close()
 loaded=store.load_save(TEST_PATH)
 check(store.recovered_backup and FieldGuideSave.valid(loaded),"corrupt M19 primary recovers known-good Codex backup")
 check(store.write_save(data,TEST_PATH),"M19 checkpoint retained for separate-process reload")

func run()->void:
 print("[Primalbound World] M19 Field Guide regression")
 unit_tests()
 get_tree().root.size=Vector2i(1280,720)
 world=load("res://scenes/field_guide.tscn").instantiate();add_child(world)
 for _i in range(900):
  await frames(1)
  if world.ready_for_play:break
 check(world.ready_for_play and world.testing,"M19 production scene boots with save isolation")
 if world.ready_for_play:
  check(world.fstate is FieldGuideState and world.hud is FieldGuideHUD,"M19 uses Field Guide state and Journal HUD")
  check(world.field_clues.size()==2,"outdoor map creates two physical research clues")
  var physical:=true
  for clue in world.field_clues:
   physical=physical and is_instance_valid(clue) and FieldGuideCatalog.valid_id(clue.species_id) and clue.is_in_group("interactable")
  check(physical,"research clues are physical interactable Web-ID species records")
  var clue:FieldGuideClue=world.field_clues[0]
  var entry_before:Dictionary=(world.fstate as FieldGuideState).codex_entry(clue.species_id)
  world.player.global_position=clue.global_position+Vector3(0,0.1,1.5);await frames(2)
  clue.interact(world.player);await frames(2)
  var entry_after:Dictionary=(world.fstate as FieldGuideState).codex_entry(clue.species_id)
  check(entry_after!=entry_before and bool(entry_after[clue.clue_kind]),"interacting with physical clue records matching research event")
  tap(KEY_J);await frames(2)
  check(world.hud.tabs.current_tab==world.hud.guide_tab_index,"physical J key opens the Field Guide journal tab")
  world.hud.open_field_guide();await frames(2)
  var guide_buttons:Array[Node]=world.hud.modal.find_children("*","Button",true,false)
  check(world.hud.modal.visible and guide_buttons.size()>=FieldGuideCatalog.ORDER.size(),"full species Codex opens from travel journal")
  world.hud.modal.hide()
  check(not world.companion_is_summoned(),"M19 inherits dismissed-by-default companion QoL")
  tap(KEY_G);await frames(2)
  check(world.companion_is_summoned() and world.player.global_position.distance_to(world.companion.global_position)>2.0,"M19 inherits G summon with off-player placement")
  check(FieldGuideSave.valid(world.snapshot()),"live M19 world snapshot validates")
 world.free();await frames(3)
 print("[Primalbound World] FIELD GUIDE %s: %d checks completed"%["PASS" if failures.is_empty() else "FAIL",checks])
 get_tree().quit(0 if failures.is_empty() else 1)

func _ready()->void:call_deferred("run")
