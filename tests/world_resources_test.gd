extends Node
var failures:Array[String]=[]
var checks:=0
var world:Node
const PATH:="user://m20_2_separate_process.json"
func check(ok:bool,message:String)->void:
 checks+=1
 if not ok:failures.append(message);push_error("FAIL: "+message)
func frames(n:int)->void:
 for i in range(n):await get_tree().physics_frame
func envelope(s:WorldPolishState,version:int)->Dictionary:
 return {"version":version,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":s.snapshot()}
func _ready()->void:
 call_deferred("run")
func run()->void:
 var old:=WorldPolishState.new();old.set_companion_summoned(true);old.record_codex_event("allosaurus","tracks")
 var data:=envelope(old,201);var original:=data.duplicate(true)
 var legacy:=WorldPolishSave.new()
 check(legacy.write_save(data,"user://m20_2_import_fixture.json"),"legacy fixture writes")
 var source_bytes:=FileAccess.get_file_as_bytes("user://m20_2_import_fixture.json")
 var migrated:=WorldResourcesSave.migrate_m20_1(legacy.load_save("user://m20_2_import_fixture.json"))
 check(WorldResourcesSave.valid(migrated) and migrated.version==202,"strict schema 202 migration")
 check(original==data and source_bytes==FileAccess.get_file_as_bytes("user://m20_2_import_fixture.json"),"source M20.1 bytes untouched")
 var state:=WorldResourcesState.new();state.restore(migrated.state)
 check(state.companion_summoned() and state.codex_entry("allosaurus").tracks,"companion and guide preserved")
 var before:Dictionary=WorldResourcesSave.migrate_m20_1(data).state.duplicate(true);before.erase("world_resources")
 check(before==old.snapshot(),"all inherited economy and progress preserved exactly")
 for id in WorldResourceCatalog.IDS:
  check(WorldResourceCatalog.definition(id).inventory_item in FrontierState.GOODS,"canonical inventory sink: "+id)
 check(WorldResourceCatalog.respawn("flint")==30 and WorldResourceCatalog.respawn("ash-ore")==60 and WorldResourceCatalog.respawn("ancient-fragment")==180,"requested tuning")
 check(WorldResourceCatalog.key(1,0)=="1" and WorldResourceCatalog.key(10,19)=="200","explicit map key boundary conversion")
 var raw:=WorldResourcesState.empty_resources();var now:=WorldResourcesState.now_ms()
 raw.depleted={"1":{"town_flint":now+30000,"regional_ore":now+1000,"relic_a":now-1,"r0_0":INF},"201":{"town_flint":now+1000}}
 raw.discovered_resources={"1":["ash-ore","ash-ore","unknown"]}
 raw.discovered_hotspots={"1":["unknown","ash-vein-0"]}
 var clean:=WorldResourcesState.normalize(raw,now)
 check(clean.depleted=={"1":{"town_flint":now+30000}},"prune expired, invalid nodes/maps and nonfinite timers")
 check(clean.discovered_resources=={"1":["ash-ore"]},"discovery deduplicated and unknown IDs removed")
 check(clean.discovered_hotspots=={"1":["ash-vein-0"]},"hotspots validated")
 var backwards:=WorldResourcesState.normalize(raw,now-3600000)
 check(backwards.depleted.get("1",{}).get("town_flint",0)>now-3600000,"backwards clock keeps depletion instead of refreshing loot")
 var bounded:=WorldResourcesState.empty_resources()
 bounded.depleted["200"]={}
 for i in range(64):
  for resource in WorldResourceCatalog.IDS:bounded.depleted["200"]["wr_e1_%s_%d"%[resource,i]]=now+10000
 check(WorldResourcesState.normalize(bounded,now).depleted["200"].size()==128,"sparse node count capped")
 check(not WorldResourceCatalog.valid_node("homestead_1_0_0","200"),"cross-map homestead identities rejected")
 check(not WorldResourceCatalog.valid_map_key("01") and not WorldResourceCatalog.valid_map_key("0"),"map IDs canonical and bounded")
 check(MagicCatalog.arcanist_recipe(0).inputs.has(WorldResourceCatalog.definition("river-reed").inventory_item),"River Reed feeds existing Aetherglass recipe")
 check(MagicCatalog.arcanist_recipe(1).inputs.has(WorldResourceCatalog.definition("ash-ore").inventory_item),"Ash Ore feeds existing Arcanist recipe")
 var store:=WorldResourcesSave.new()
 check(store.write_save(migrated,"user://m20_2_backup_fixture.json") and store.write_save(migrated,"user://m20_2_backup_fixture.json"),"atomic save maintains backup")
 var broken:=FileAccess.open("user://m20_2_backup_fixture.json",FileAccess.WRITE);broken.store_string("broken");broken.close()
 check(not store.load_save("user://m20_2_backup_fixture.json").is_empty() and store.recovered_backup,"corrupt primary recovers validated backup")
 var bad:=migrated.duplicate(true);bad.state.world_resources.edition=2
 check(not WorldResourcesSave.valid(bad),"unknown generation edition fails closed")
 world=load("res://scenes/world_resources.tscn").instantiate();add_child(world)
 for i in range(600):
  if world.ready_for_play:break
  await frames(1)
 check(world.ready_for_play,"world navigation ready")
 check(world.fstate.world_resources.discovered_resources.is_empty(),"offscreen generation awards no discovery")
 world.hud.open_field_guide()
 var found_summary:=false
 for label in world.hud.modal_content.find_children("*","Label",true,false):
  if label.text.contains("CURRENT MAP / GATHERING"):found_summary=true
 check(found_summary,"full Field Guide contains current-map resource section")
 world.hud.modal.hide()
 var node:PersistentResourceNode=world.resources[0]
 world.player.state.inventory.clear()
 world.player.global_position=node.global_position+Vector3(0,0,1.4)
 world.player.cancel_action();await frames(3)
 check(node.label.visible,"resource label appears only when explorer is nearby")
 world.player.global_position=node.global_position+Vector3(15,0,0);await frames(3)
 check(not node.label.visible,"distant billboard label stays hidden instead of jumping around the screen")
 world.player.global_position=node.global_position+Vector3(0,0,1.4);await frames(3)
 check(node.label.visible and node.visual.scale==Vector3.ONE,"nearby available node is full size with stable label")
 var stock:Dictionary=world.fstate.homesteads.duplicate(true)
 node.interact(world.player)
 await frames(100)
 check(world.fstate.count(node.resource_name)==node.gather_yield(),"actual gathering credits canonical item once")
 var hit:=node.hit_shape
 check(node.depleted and node.cooldown>0 and node.collision_layer==0 and not node.visual.visible and not node.label.visible,"depleted node and label fully hidden")
 await frames(2)
 check(is_instance_valid(hit) and hit.disabled and node.visual.scale==Vector3.ONE,"depleted node collision disabled with no legacy 40% scale flicker")
 var amount:int=world.fstate.count(node.resource_name);node.interact(world.player);await frames(5)
 check(world.fstate.count(node.resource_name)==amount,"repeat interaction cannot double harvest")
 check(world.fstate.homesteads==stock,"gathering does not teleport local settlement stocks")
 check(world.hud.resource_summary().contains(node.resource_name),"current-map discovery in existing guide")
 var key:String=node.map_key;var id:String=node.node_id;var item:String=node.resource_id
 var checkpoint:Dictionary=world.snapshot()
 check(WorldResourcesSave.new().write_save(checkpoint,"user://m20_2_gather.json"),"harvest checkpoint writes")
 world.fstate.restore(WorldResourcesSave.new().load_save("user://m20_2_gather.json").state)
 var old_node:WeakRef=weakref(node)
 await world._switch_zone(1,false,false)
 check(old_node.get_ref()==null,"old resources freed during transition")
 await world._switch_zone(0,false,false)
 var restored:PersistentResourceNode
 for candidate in world.resources:
  if candidate.node_id==id:restored=candidate
 check(restored!=null and restored.cooldown>0 and restored.collision_layer==0,"return trip/reload cannot refresh harvest")
 restored.ready_timestamp=WorldResourcesState.now_ms()-1;restored._sync_availability()
 await frames(2)
 check(not restored.depleted and restored.collision_layer==2 and restored.visual.visible and restored.visual.scale==Vector3.ONE and not restored.hit_shape.disabled and world.fstate.ready_at(key,id)==0,"expiry restores exactly one full-size interactive node and prunes record")
 # Hotspot yields remain atomic when only one inventory slot is free.
 var hot:PersistentResourceNode=world.hotspot_nodes.values()[0][0]
 world.player.global_position=hot.global_position+Vector3(0,0,1.4);world.player.cancel_action();await frames(3)
 world.fstate.inventory.clear();world.fstate.inventory["Flint"]=world.fstate.capacity()-1
 var full_before:Dictionary=world.fstate.inventory.duplicate(true)
 hot.interact(world.player);await frames(100)
 check(world.fstate.inventory==full_before and hot.cooldown==0,"hotspot insufficient capacity gives no partial loot or depletion")
 world.fstate.inventory.clear();hot.interact(world.player);await frames(100)
 check(world.fstate.count(hot.resource_name)==2 and hot.cooldown>0,"physical hotspot yields two canonical materials")
 check(hot.hotspot_id in world.fstate.world_resources.discovered_hotspots.get(hot.map_key,[]),"successful hotspot gathering records discovery")
 # Separate process exercises persisted future depletion without depending on elapsed suite runtime.
 state.deplete("1","relic_a","ancient-fragment","fossil-bed-0")
 check(WorldResourcesSave.new().write_save(envelope(state,202),PATH),"separate-process checkpoint")
 check(source_bytes==FileAccess.get_file_as_bytes("user://m20_2_import_fixture.json"),"M20.1 source stays untouched after new save")
 world.queue_free();await frames(3)
 print("[Primalbound World] M20.2 PASS: %d checks"%checks if failures.is_empty() else "FAIL: M20.2 %s"%str(failures))
 get_tree().quit(0 if failures.is_empty() else 1)
