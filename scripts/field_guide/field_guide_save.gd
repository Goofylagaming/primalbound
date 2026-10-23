class_name FieldGuideSave
extends WorkshopSave

const GUIDE_PATH:="user://m19_progress.json"
const GUIDE_VERSION:=19
const GUIDE_MAX_SAVE_BYTES:=11534336

static func _entry_valid(value:Variant)->bool:
 if not value is Dictionary or value.size()!=11:return false
 var required:=["seen","tracks","nest","fought","defeated","recruited","hatched","mutant","best_level","best_growth","encounters"]
 for key in required:
  if not value.has(key):return false
 for key in ["seen","tracks","nest","fought","defeated","recruited","hatched","mutant"]:
  if not value[key] is bool:return false
 if not FrontierSave.integer(value.best_level,0,CompanionCatalog.MAX_LEVEL):return false
 if not FrontierSave.integer(value.best_growth,0,100):return false
 if not FrontierSave.integer(value.encounters,0,1000000):return false
 if bool(value.tracks) and not bool(value.seen):return false
 if bool(value.nest) and not bool(value.seen):return false
 if bool(value.fought) and not bool(value.seen):return false
 if bool(value.defeated) and (not bool(value.fought) or not bool(value.seen)):return false
 if bool(value.recruited) and not bool(value.seen):return false
 if bool(value.hatched) and (not bool(value.recruited) or not bool(value.seen)):return false
 if bool(value.mutant) and (not bool(value.defeated) or not bool(value.fought) or not bool(value.seen)):return false
 if (int(value.best_level)>0 or int(value.best_growth)>0) and not bool(value.recruited):return false
 return true

static func valid(data:Variant)->bool:
 if not data is Dictionary or data.get("version")!=GUIDE_VERSION or not data.get("state") is Dictionary:return false
 var s:Dictionary=data.state
 if not s.get("codex") is Dictionary or s.codex.size()>FieldGuideCatalog.ORDER.size():return false
 for id in s.codex:
  if not id is String or not FieldGuideCatalog.valid_id(id) or not _entry_valid(s.codex[id]):return false
 var base:Dictionary=data.duplicate(true)
 base.version=WorkshopSave.WORKSHOP_VERSION
 base.state.erase("codex")
 return WorkshopSave.valid(base)

static func migrate_m18(data:Dictionary)->Dictionary:
 if not WorkshopSave.valid(data):return {}
 var out:=data.duplicate(true)
 out.version=GUIDE_VERSION
 out.state.codex={}
 return out if valid(out) else {}

static func read_m18(path:String=WorkshopSave.WORKSHOP_PATH)->Dictionary:
 for candidate in [path,path+".bak"]:
  var f:=FileAccess.open(candidate,FileAccess.READ)
  if f==null:continue
  if f.get_length()>GUIDE_MAX_SAVE_BYTES:
   f.close();continue
  var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close()
  if e==OK and WorkshopSave.valid(j.data):return j.data
 return {}

func _read(path:String)->Dictionary:
 var f:=FileAccess.open(path,FileAccess.READ)
 if f==null:return {}
 if f.get_length()>GUIDE_MAX_SAVE_BYTES:
  f.close();return {}
 var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close()
 if e!=OK or not FieldGuideSave.valid(j.data):return {}
 return j.data

func load_save(path:String=GUIDE_PATH)->Dictionary:
 recovered_backup=false;last_error=""
 var data:=_read(path)
 if data.is_empty():
  data=_read(path+".bak")
  recovered_backup=not data.is_empty()
 if data.is_empty():last_error="No valid M19 save found; no progress was overwritten."
 return data

func write_save(data:Dictionary,path:String=GUIDE_PATH)->bool:
 last_error=""
 if not FieldGuideSave.valid(data):
  last_error="Invalid M19 save rejected."
  return false
 var tmp:=path+".tmp"
 var f:=FileAccess.open(tmp,FileAccess.WRITE)
 if f==null:
  last_error="Cannot write save."
  return false
 f.store_string(JSON.stringify(data,"",true,true));f.flush();var e:=f.get_error();f.close()
 if e!=OK or _read(tmp).is_empty():
  last_error="Save verification failed; previous save retained."
  return false
 if not _read(path).is_empty():
  if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:
   last_error="Cannot preserve save backup."
   return false
 if DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp),ProjectSettings.globalize_path(path))!=OK:
  last_error="Cannot replace save; previous save retained."
  return false
 return true
