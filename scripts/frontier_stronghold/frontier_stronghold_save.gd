class_name FrontierStrongholdSave
extends FrontierSiegeSave
const STRONGHOLD_PATH:="user://m15_progress.json"
const STRONGHOLD_VERSION:=15
const M15_MAX_SAVE_BYTES:=8388608
static func _stronghold_valid(v:Variant,record:Dictionary)->bool:
 if not v is Dictionary or v.size()!=4:return false
 if not v.get("walls") is Array or not v.get("towers") is Array or not v.get("repairers") is Array:return false
 if not FrontierSave.integer(v.get("guard_posts"),0,FrontierStrongholdCatalog.MAX_GUARD_POSTS):return false
 var seen:Array[int]=[]
 for x in v.walls:
  if not FrontierSave.integer(x,0,FrontierStrongholdCatalog.WALL_SLOTS-1) or seen.has(int(x)):return false
  seen.append(int(x))
 seen=[]
 for x in v.towers:
  if not FrontierSave.integer(x,0,FrontierStrongholdCatalog.TOWER_SLOTS-1) or seen.has(int(x)):return false
  seen.append(int(x))
 if v.repairers.size()>FrontierStrongholdCatalog.MAX_REPAIRERS:return false
 var names:Array[String]=[]
 for id in v.repairers:
  if not id is String or names.has(id) or not record.villagers.has(id):return false
  names.append(id)
 return true
static func valid(data:Variant)->bool:
 if not data is Dictionary or data.get("version")!=STRONGHOLD_VERSION or not data.get("state") is Dictionary:return false
 var state:=data.state as Dictionary
 if not state.get("stronghold_meta") is Dictionary or state.stronghold_meta.size()!=state.homesteads.size():return false
 for key in state.homesteads:
  if not state.stronghold_meta.has(key) or not _stronghold_valid(state.stronghold_meta[key],state.homesteads[key]):return false
 var base:=data.duplicate(true) as Dictionary;base.version=FrontierSiegeSave.FRONTIER_SIEGE_VERSION;base.state.erase("stronghold_meta")
 return FrontierSiegeSave.valid(base)
static func migrate_m14(data:Dictionary)->Dictionary:
 if not FrontierSiegeSave.valid(data):return {}
 var r:=data.duplicate(true);r.version=STRONGHOLD_VERSION;r.state.stronghold_meta={}
 for key in r.state.homesteads:r.state.stronghold_meta[key]={"walls":[],"towers":[],"guard_posts":0,"repairers":[]}
 return r if valid(r) else {}
func _read(path:String)->Dictionary:
 var f:=FileAccess.open(path,FileAccess.READ);if f==null:return {}
 if f.get_length()>M15_MAX_SAVE_BYTES:f.close();return {}
 var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close();if e!=OK or not FrontierStrongholdSave.valid(j.data):return {}
 return j.data
func load_save(path:String=STRONGHOLD_PATH)->Dictionary:
 recovered_backup=false;last_error="";var d:=_read(path)
 if d.is_empty():d=_read(path+".bak");recovered_backup=not d.is_empty()
 if d.is_empty():last_error="No valid M15 save found; no progress was overwritten."
 return d
func write_save(data:Dictionary,path:String=STRONGHOLD_PATH)->bool:
 last_error="";if not FrontierStrongholdSave.valid(data):last_error="Invalid M15 save rejected.";return false
 var tmp:=path+".tmp";var f:=FileAccess.open(tmp,FileAccess.WRITE);if f==null:last_error="Cannot write save.";return false
 f.store_string(JSON.stringify(data,"",true,true));f.flush();var e:=f.get_error();f.close();if e!=OK or _read(tmp).is_empty():last_error="Save verification failed; previous save retained.";return false
 if not _read(path).is_empty():
  if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:last_error="Cannot preserve save backup.";return false
 if DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp),ProjectSettings.globalize_path(path))!=OK:last_error="Cannot replace save; previous save retained.";return false
 return true
