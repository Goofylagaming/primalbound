class_name WorldResourcesSave
extends WorldPolishSave
## M20.2 uses integer schema 202; the player-facing milestone remains M20.2.

const RESOURCES_PATH:="user://m20_2_progress.json"
const RESOURCES_VERSION:=202
const RESOURCES_MAX_SAVE_BYTES:=13107200

static func valid(data:Variant)->bool:
 if not data is Dictionary or data.get("version")!=RESOURCES_VERSION or not data.get("state") is Dictionary:return false
 var resources:Variant=data.state.get("world_resources")
 if not resources is Dictionary or resources.get("edition")!=1:return false
 if resources.size()!=4:return false
 for field in ["depleted","discovered_resources","discovered_hotspots"]:
  if not resources.get(field) is Dictionary or resources[field].size()>200:return false
  for key in resources[field]:
   if not WorldResourceCatalog.valid_map_key(key):return false
   var entries:Variant=resources[field][key]
   if field=="depleted":
    if not entries is Dictionary or entries.size()>128:return false
    for node in entries:
     if not node is String or not WorldResourceCatalog.valid_node(node,key):return false
     var t:Variant=entries[node]
     if not (t is float or t is int) or not is_finite(float(t)) or float(t)<0 or float(t)>4102444800000:return false
   else:
    var allowed:Array=WorldResourceCatalog.IDS if field=="discovered_resources" else WorldResourceCatalog.HOTSPOTS
    if not entries is Array or entries.size()>allowed.size():return false
    for entry in entries:
     if not entry in allowed:return false
 var base:Dictionary=data.duplicate(true)
 base.version=WorldPolishSave.POLISH_VERSION;base.state.erase("world_resources")
 return WorldPolishSave.valid(base)

static func migrate_m20_1(data:Dictionary)->Dictionary:
 if not WorldPolishSave.valid(data):return {}
 var out:=data.duplicate(true);out.version=RESOURCES_VERSION
 out.state.world_resources=WorldResourcesState.empty_resources()
 return out if valid(out) else {}

func _read_resources(path:String)->Dictionary:
 var f:=FileAccess.open(path,FileAccess.READ)
 if f==null:return {}
 if f.get_length()>RESOURCES_MAX_SAVE_BYTES:
  f.close();return {}
 var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close()
 if e!=OK or not WorldResourcesSave.valid(j.data):return {}
 return j.data

func load_save(path:String=RESOURCES_PATH)->Dictionary:
 recovered_backup=false;last_error=""
 var data:=_read_resources(path)
 if data.is_empty():
  data=_read_resources(path+".bak");recovered_backup=not data.is_empty()
 if data.is_empty():last_error="No valid M20.2 save found; no progress was overwritten."
 return data

func write_save(data:Dictionary,path:String=RESOURCES_PATH)->bool:
 last_error=""
 if not WorldResourcesSave.valid(data):
  last_error="Invalid M20.2 save rejected."
  return false
 var tmp:=path+".tmp";var f:=FileAccess.open(tmp,FileAccess.WRITE)
 if f==null:
  last_error="Cannot write save."
  return false
 f.store_string(JSON.stringify(data,"",true,true));f.flush();var e:=f.get_error();f.close()
 if e!=OK or _read_resources(tmp).is_empty():
  last_error="Save verification failed; previous save retained."
  return false
 if not _read_resources(path).is_empty():
  if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:
   last_error="Cannot preserve save backup."
   return false
 if DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp),ProjectSettings.globalize_path(path))!=OK:
  last_error="Cannot replace save; previous save retained."
  return false
 return true
