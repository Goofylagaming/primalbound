class_name WorldResourcesState
extends WorldPolishState

var world_resources:Dictionary=empty_resources()

static func now_ms()->float:return Time.get_unix_time_from_system()*1000.0
static func empty_resources()->Dictionary:
 return {"edition":1,"depleted":{},"discovered_resources":{},"discovered_hotspots":{}}

static func normalize(raw:Variant,now:float=-1)->Dictionary:
 var out:=empty_resources()
 if now<0:now=now_ms()
 if not raw is Dictionary or raw.get("edition")!=1:return out
 for field in ["depleted","discovered_resources","discovered_hotspots"]:
  var maps:Variant=raw.get(field,{})
  if not maps is Dictionary:continue
  for map_key in maps:
   if not WorldResourceCatalog.valid_map_key(map_key):continue
   if field=="depleted":
    if not maps[map_key] is Dictionary:continue
    var entries:Dictionary={}
    for node in maps[map_key]:
     if entries.size()>=128:break
     var timestamp:Variant=maps[map_key][node]
     if not node is String or not WorldResourceCatalog.valid_node(node,map_key):continue
     if not (timestamp is float or timestamp is int):continue
     if not is_finite(float(timestamp)) or float(timestamp)<=now or float(timestamp)>4102444800000:continue
     entries[node]=minf(float(timestamp),now+180000)
    if not entries.is_empty():out[field][map_key]=entries
   else:
    if not maps[map_key] is Array:continue
    var allowed:Array=WorldResourceCatalog.IDS if field=="discovered_resources" else WorldResourceCatalog.HOTSPOTS
    var entries:Array=[]
    for value in maps[map_key]:
     if value in allowed and not entries.has(value):entries.append(value)
    entries.sort()
    if not entries.is_empty():out[field][map_key]=entries
 return out

func ready_at(map_key:String,node:String)->float:
 return float(world_resources.depleted.get(map_key,{}).get(node,0))

func deplete(map_key:String,node:String,resource:String,hotspot:String="")->void:
 if not WorldResourceCatalog.valid_node(node,map_key) or not resource in WorldResourceCatalog.IDS:return
 if not world_resources.depleted.has(map_key):world_resources.depleted[map_key]={}
 world_resources.depleted[map_key][node]=now_ms()+WorldResourceCatalog.respawn(resource)*1000.0
 discover_resource(map_key,resource,hotspot)
 changed.emit()

func discover_resource(map_key:String,resource:String,hotspot:String="")->void:
 if not WorldResourceCatalog.valid_map_key(map_key):return
 for pair in [["discovered_resources",resource,WorldResourceCatalog.IDS],["discovered_hotspots",hotspot,WorldResourceCatalog.HOTSPOTS]]:
  if not pair[1] in pair[2]:continue
  if not world_resources[pair[0]].has(map_key):world_resources[pair[0]][map_key]=[]
  if not pair[1] in world_resources[pair[0]][map_key]:
   world_resources[pair[0]][map_key].append(pair[1]);changed.emit()

func expire(map_key:String,node:String)->void:
 if not world_resources.depleted.has(map_key):return
 world_resources.depleted[map_key].erase(node)
 if world_resources.depleted[map_key].is_empty():world_resources.depleted.erase(map_key)

func snapshot()->Dictionary:
 world_resources=normalize(world_resources)
 var data:=super.snapshot();data.world_resources=world_resources.duplicate(true);return data

func restore(data:Dictionary)->void:
 world_resources=normalize(data.get("world_resources",{}))
 super.restore(data)

