extends Node
var failures:Array[String]=[]
var checks:=0
func check(ok:bool,message:String)->void:
 checks+=1
 if not ok:failures.append(message);push_error("FAIL: "+message)
func frames(n:int)->void:
 for i in range(n):await get_tree().physics_frame
func signature(world:Node)->Array:
 var out:Array=[]
 for node in world.resources:out.append([node.node_id,node.resource_id,node.position,node.hotspot_id])
 return out
func _ready()->void:call_deferred("run")
func run()->void:
 var world:Node=load("res://scenes/world_resources.tscn").instantiate();add_child(world)
 for i in range(600):
  if world.ready_for_play:break
  await frames(1)
 var root_count:int=world.get_child_count()
 var families:Dictionary={}
 for map_id in range(200):
  var previous:Array=[]
  for node in world.resources:previous.append(weakref(node))
  world.tier=1+int(map_id/20)
  await world._switch_zone(map_id%20,false,false)
  for ref in previous:check(ref.get_ref()==null,"map %d releases prior node"%map_id)
  var kind:String=ExpeditionCatalog.palette(world.region).kind
  var ids:Array=[];var generated:=0
  for node in world.resources:
   check(node.get_parent()==world.zone_root and not node.node_id in ids,"map %d unique zone-owned node"%map_id)
   ids.append(node.node_id)
   check(WorldResourceCatalog.valid_node(node.node_id,node.map_key),"valid deterministic node ID")
   if node.node_id.begins_with("wr_e1_"):
    generated+=1
    check(world.placement_clear(node.position,node),"map %d exclusions %s"%[map_id,node.node_id])
   if node.resource_id=="river-reed":
    var wet:=false
    for anchor in world.water_anchors:
     if node.position.distance_to(anchor)<=8.5:wet=true
    check(kind in WorldResourceCatalog.WET and wet,"map %d reeds on real water edges"%map_id)
   if node.resource_id=="ash-ore":check(kind in WorldResourceCatalog.MINERAL,"map %d ore mineral biome"%map_id)
  check(generated>=8,"map %d environmental density"%map_id)
  check(world.hotspot_nodes.size()==1,"map %d has one major hotspot"%map_id)
  for id in world.hotspot_nodes:
   families[id]=true
   check(world.hotspot_nodes[id].size()>=4,"physical multi-node hotspot")
  check(world.get_tree().get_nodes_in_group("resource_node").size()==world.resources.size(),"no stale resource groups")
  check(world.get_child_count()==root_count,"bounded world children")
  var first:=signature(world)
  await world._switch_zone(map_id%20,false,false)
  check(first==signature(world),"map %d deterministic regeneration"%map_id)
  if map_id%20==0:print("[Primalbound World] M20.2 map smoke %d/200"%map_id)
 check(families.size()==5,"all five hotspot families represented")
 await world._switch_zone(0,true,false)
 check(world.resources.size()==2,"dungeon relics retained")
 for node in world.resources:check(node.get_parent()==world.zone_root and node is PersistentResourceNode,"dungeon resource ownership/persistence")
 world.queue_free();await frames(3)
 print("[Primalbound World] M20.2 MAPS PASS: 200 maps repeated + dungeon / %d checks"%checks if failures.is_empty() else "FAIL: M20.2 maps %s"%str(failures))
 get_tree().quit(0 if failures.is_empty() else 1)
