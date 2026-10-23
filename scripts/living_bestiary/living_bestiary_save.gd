class_name LivingBestiarySave
extends FieldGuideSave

const LIVING_PATH:="user://m20_progress.json"
const LIVING_VERSION:=20
const LIVING_MAX_SAVE_BYTES:=12582912

static func valid(data:Variant)->bool:
 if not data is Dictionary or data.get("version")!=LIVING_VERSION:return false
 var base:Dictionary=data.duplicate(true)
 base.version=FieldGuideSave.GUIDE_VERSION
 return FieldGuideSave.valid(base)

static func migrate_m19(data:Dictionary)->Dictionary:
 if not FieldGuideSave.valid(data):return {}
 var out:=data.duplicate(true)
 out.version=LIVING_VERSION
 return out if valid(out) else {}

static func read_m19(path:String=FieldGuideSave.GUIDE_PATH)->Dictionary:
 for candidate in [path,path+".bak"]:
  var f:=FileAccess.open(candidate,FileAccess.READ)
  if f==null:continue
  if f.get_length()>LIVING_MAX_SAVE_BYTES:
   f.close();continue
  var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close()
  if e==OK and FieldGuideSave.valid(j.data):return j.data
 return {}

func _read(path:String)->Dictionary:
 var f:=FileAccess.open(path,FileAccess.READ)
 if f==null:return {}
 if f.get_length()>LIVING_MAX_SAVE_BYTES:
  f.close();return {}
 var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close()
 if e!=OK or not LivingBestiarySave.valid(j.data):return {}
 return j.data

func load_save(path:String=LIVING_PATH)->Dictionary:
 recovered_backup=false;last_error=""
 var data:=_read(path)
 if data.is_empty():
  data=_read(path+".bak");recovered_backup=not data.is_empty()
 if data.is_empty():last_error="No valid M20 save found; no progress was overwritten."
 return data

func write_save(data:Dictionary,path:String=LIVING_PATH)->bool:
 last_error=""
 if not LivingBestiarySave.valid(data):
  last_error="Invalid M20 save rejected."
  return false
 var tmp:=path+".tmp";var f:=FileAccess.open(tmp,FileAccess.WRITE)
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
