extends "res://scripts/world_polish/world_polish_world.gd"
## Only this milestone changes resource placement, ownership and persistence.
var water_anchors:Array[Vector3]=[]
var hotspot_nodes:Dictionary={}

func _ready()->void:
 process_mode=Node.PROCESS_MODE_PAUSABLE
 name="PrimalboundWorldResources"
 fstate=WorldResourcesState.new();frontier_store=WorldResourcesSave.new();state=fstate
 var args:=OS.get_cmdline_user_args()
 testing=args.has("--world-resources-maps") or args.has("--world-resources-test") or args.has("--world-resources-reload") or args.has("--world-resources-capture")
 _create_environment();_build_zone();_create_actors();_add_companion_pick_area()
 player.state=fstate;player.move_speed=8.0;player.acceleration=24.0;player.chase_distance=85;companion.teleport_distance=38
 apply_active_companion();_reset_actor_positions();_create_camera();camera_controller.max_zoom=38;camera_controller.min_zoom=7;camera_controller.set_zoom(26)
 hud=WorldResourcesHUD.new();add_child(hud);hud.setup(self)
 audio=FeedbackAudio.new();audio.world=self;add_child(audio)
 feedback=InteractionFeedback.new();feedback.world=self;add_child(feedback)
 player.status_changed.connect(_on_status_audio);fstate.changed.connect(_on_progress_changed);(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
 get_tree().auto_accept_quit=false
 if not await _await_navigation():return
 ready_for_play=true
 if not testing:load_progress(false)


func _resource(id:String,item:String,_skill:String,_title:String,pos:Vector3)->ResourceNode:
 if id in ["regional_ore","regional_reed"]:return null
 var resource_id:=WorldResourceCatalog.from_item(item)
 if resource_id.is_empty():return null
 var d:=WorldResourceCatalog.definition(resource_id)
 var node:=PersistentResourceNode.new()
 node.node_id=id;node.resource_id=resource_id;node.resource_name=d.inventory_item
 node.skill=d.skill;node.display_name=d.display_name;node.position=pos
 node.map_key=WorldResourceCatalog.key(tier,region);node.resource_state=fstate as WorldResourcesState;node.adventure=self
 zone_root.add_child(node);resources.append(node)
 return node

func _build_zone()->void:
 water_anchors.clear();hotspot_nodes.clear()
 super._build_zone()
 if in_dungeon:return
 # The inherited generator creates exactly these basin footprints unless a route
 # excludes them. Check the actual obstacle list, not an assumed wet biome alone.
 var kind:String=ExpeditionCatalog.palette(region).kind
 if kind in WorldResourceCatalog.WET:
  for i in range(4):
   var center:=Vector3(-65+i*42,0,-72)
   var footprint:=Rect2(center.x-4.5,center.z-3.5,9,7)
   if footprint in scenery.obstacles:water_anchors.append(center)
 # Homestead reeds keep their stable identities but move to actual water edges.
 for node in resources.duplicate():
  if node.resource_id=="river-reed":
   var target:=_wet_position(resources.size()+int(node.node_id.hash()%1000))
   if target==Vector3.INF:
    resources.erase(node);node.free()
   else:node.position=target
 _generate_resources()

func placement_clear(pos:Vector3,ignore:ResourceNode=null)->bool:
 if absf(pos.x)>84 or absf(pos.z)>84:return false
 if Rect2(-78,21,61,51).has_point(Vector2(pos.x,pos.z)):return false
 if Rect2(-84,62,84,28).has_point(Vector2(pos.x,pos.z)):return false
 for route in map_paths:
  for i in range(route.size()-1):
   if pos.distance_to(Geometry3D.get_closest_point_to_segment(pos,route[i],route[i+1]))<5:return false
 for point in points:
  if pos.distance_to(point.position)<8:return false
 for node in resources:
  if node!=ignore and pos.distance_to(node.position)<3:return false
 for rect in scenery.obstacles:
  if rect.grow(1.5).has_point(Vector2(pos.x,pos.z)):return false
 return true

func _wet_position(offset:int,anchor:int=-1)->Vector3:
 for j in range(water_anchors.size()):
  var center:Vector3=water_anchors[(j+absi(offset))%water_anchors.size()] if anchor<0 else water_anchors[anchor]
  for i in range(24):
   var angle:=float((i+absi(offset))%24)*TAU/24
   var pos:=center+Vector3(cos(angle)*7.5,0,sin(angle)*6.5)
   if placement_clear(pos):return pos
  if anchor>=0:break
 return Vector3.INF

func _spawn_generated(resource_id:String,pos:Vector3,index:int,hotspot_id:String="")->void:
 var node:=_resource("wr_e1_%s_%d"%[resource_id,index],WorldResourceCatalog.definition(resource_id).inventory_item,"","",pos) as PersistentResourceNode
 node.hotspot_id=hotspot_id
 if not hotspot_id.is_empty():
  if not hotspot_nodes.has(hotspot_id):hotspot_nodes[hotspot_id]=[]
  hotspot_nodes[hotspot_id].append(node)
  node.display_name=WorldResourceCatalog.definition(resource_id).display_name+" / "+hotspot_id.trim_suffix("-0").capitalize()
  if hotspot_id=="fossil-bed-0":
   node.fossil_visual=true
   for child in node.visual.get_children():child.free()
   node._create_resource_visual()

func _generate_resources()->void:
 var map_id:=ExpeditionCatalog.map_id(tier,region)
 var rng:=RandomNumberGenerator.new();rng.seed=202001+map_id*7919
 var kind:String=ExpeditionCatalog.palette(region).kind
 var hotspot_id:=WorldResourceCatalog.hotspot(kind,map_id)
 var candidates:Array[Vector3]=[]
 # Validate the entire cluster before accepting its anchor; a clear centre
 # alone does not guarantee that four surrounding harvest sites are clear.
 if hotspot_id=="reed-bed-0":
  for i in range(water_anchors.size()):
   candidates.clear()
   for j in range(12):
    var angle:=j*TAU/12;var pos:=water_anchors[i]+Vector3(cos(angle)*7.5,0,sin(angle)*6.5)
    if placement_clear(pos):candidates.append(pos)
   if candidates.size()>=4:break
 else:
  for attempt in range(500):
   candidates.clear()
   var anchor:=Vector3(rng.randf_range(-78,78),0,rng.randf_range(-78,78))
   if not placement_clear(anchor):continue
   for i in range(6):
    var angle:=i*TAU/6;var pos:=anchor+Vector3(cos(angle)*4.5,0,sin(angle)*4.5)
    if placement_clear(pos):candidates.append(pos)
   if candidates.size()>=4:break
 if candidates.size()>=4:
  for i in range(mini(6,candidates.size())):
   var resource_id:="ash-ore"
   match hotspot_id:
    "reed-bed-0":resource_id="river-reed"
    "old-growth-grove-0":resource_id="mosswood" if i%2==0 else "mosswood-fibre"
    "ancient-quarry-0":resource_id="ancient-fragment" if i==0 else ("flint" if i%2==0 else "ash-ore")
    "fossil-bed-0":resource_id="ancient-fragment" if i==0 else "flint"
   _spawn_generated(resource_id,candidates[i],i,hotspot_id)
 var pool:=WorldResourceCatalog.pool(kind)
 var count:=8+map_id%7
 for i in range(count):
  var resource_id:String=pool[(i+map_id)%pool.size()]
  if i==count-1 and map_id%5==0:resource_id="ancient-fragment"
  var pos:=Vector3.INF
  for attempt in range(300):
   pos=_wet_position(i) if resource_id=="river-reed" else Vector3(rng.randf_range(-82,82),0,rng.randf_range(-82,82))
   if pos!=Vector3.INF and placement_clear(pos):break
   pos=Vector3.INF
  if pos!=Vector3.INF:_spawn_generated(resource_id,pos,16+i)

func snapshot()->Dictionary:
 var p:=player.global_position
 return {"version":WorldResourcesSave.RESOURCES_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual:bool=true)->bool:
 if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
 if testing:return true
 if save_blocked:return false
 var ok:=frontier_store.write_save(snapshot(),WorldResourcesSave.RESOURCES_PATH)
 hud.save_status="M20.2 saved locally" if ok else "SAVE FAILED"
 return ok

func load_progress(manual:bool=true)->bool:
 if raid_active or transitioning or pending_spawn or in_combat():return false
 var data:=frontier_store.load_save(WorldResourcesSave.RESOURCES_PATH)
 if data.is_empty():
  save_blocked=FileAccess.file_exists(WorldResourcesSave.RESOURCES_PATH) or FileAccess.file_exists(WorldResourcesSave.RESOURCES_PATH+".bak")
  return false
 save_blocked=false
 return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
 if not WorldResourcesSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
 transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func import_m20_1()->bool:
 if testing or not can_change_gear():return false
 var old:=WorldPolishSave.new().load_save(WorldPolishSave.POLISH_PATH)
 var data:=WorldResourcesSave.migrate_m20_1(old)
 if data.is_empty():player.emit_status("No valid M20.1 checkpoint found. Nothing changed.");return false
 if not frontier_store.write_save(data,WorldResourcesSave.RESOURCES_PATH):player.emit_status(frontier_store.last_error);return false
 save_blocked=false;return apply_snapshot(data)

func import_m20()->bool:return false

func import_m19()->bool:return false

func _restore_progress(data:Dictionary)->void:
 await super._restore_progress(data)
 var wanted:bool=(fstate as WorldResourcesState).companion_summoned()
 if companion is WorldPolishCompanion:
  var applied:bool=(companion as WorldPolishCompanion).set_summoned(wanted,wanted)
  if wanted and not applied:(fstate as WorldResourcesState).set_companion_summoned(false)
 hud.save_status="M20.2 backup recovered" if frontier_store.recovered_backup else "M20.2 checkpoint loaded"
 player.emit_status(hud.save_status+" / resources, discoveries and inherited progression restored.")
 hud.refresh()

func new_expedition()->void:
 if not can_change_gear():return
 save_blocked=false;_clear_raid_runtime();fstate.restore(WorldResourcesState.new().snapshot());tier=1;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
 await _switch_zone(0,false);apply_active_companion();player.sync_equipment()
 if companion is WorldPolishCompanion:(companion as WorldPolishCompanion).set_summoned(false,false)
 (fstate as WorldResourcesState).set_companion_summoned(false)
 hud.refresh();save_progress(true)
