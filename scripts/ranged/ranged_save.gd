class_name RangedSave
extends FrontierStrongholdSave
const RANGED_PATH:="user://m16_progress.json"
const RANGED_VERSION:=16
const RANGED_MAX_SAVE_BYTES:=8388608
static func valid(data:Variant)->bool:
 if not data is Dictionary or data.get("version")!=16 or not data.get("state") is Dictionary:return false
 var s:Dictionary=data.state
 if not s.get("ammunition") is Dictionary or s.ammunition.size()>50:return false
 if not FrontierSave.integer(s.get("ranged_xp"),0,100000000):return false
 for id in s.ammunition:
  if not id is String or RangedCatalog.ammo_data(id).is_empty() or not FrontierSave.integer(s.ammunition[id],1,RangedCatalog.QUIVER_LIMIT):return false
 # Guard parent validators against malformed nested input before delegating.
 if not s.get("homesteads") is Dictionary:return false
 var base:Dictionary=data.duplicate(true);base.version=15;base.state.erase("ammunition");base.state.erase("ranged_xp")
 return _legacy_valid(base)
static func migrate_m15(data:Dictionary)->Dictionary:
 if not _legacy_valid(data):return {}
 var result:=data.duplicate(true);result.version=16;result.state.ammunition={"01_arrow":90};result.state.ranged_xp=0
 # Starter kit goes to mail if the imported gear bag is full.
 var total:=0
 for count in result.state.gear.values():total+=int(count)
 var bag:Dictionary=result.state.gear if total<GearCatalog.BAG_CAPACITY else result.state.gear_mail
 var mail_total:=0
 for count in result.state.gear_mail.values():mail_total+=int(count)
 if total<GearCatalog.BAG_CAPACITY or mail_total<10000:bag["r01_reed"]=int(bag.get("r01_reed",0))+1
 return result if valid(result) else {}
func _read(path:String)->Dictionary:
 var f:=FileAccess.open(path,FileAccess.READ);if f==null:return {}
 if f.get_length()>RANGED_MAX_SAVE_BYTES:f.close();return {}
 var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close();if e!=OK or not RangedSave.valid(j.data):return {}
 return j.data
func load_save(path:String=RANGED_PATH)->Dictionary:
 recovered_backup=false;last_error="";var d:=_read(path)
 if d.is_empty():d=_read(path+".bak");recovered_backup=not d.is_empty()
 if d.is_empty():last_error="No valid M16 save found; no progress was overwritten."
 return d
func write_save(data:Dictionary,path:String=RANGED_PATH)->bool:
 last_error="";if not RangedSave.valid(data):last_error="Invalid M16 save rejected.";return false
 var tmp:=path+".tmp";var f:=FileAccess.open(tmp,FileAccess.WRITE);if f==null:last_error="Cannot write save.";return false
 f.store_string(JSON.stringify(data,"",true,true));f.flush();var e:=f.get_error();f.close();if e!=OK or _read(tmp).is_empty():last_error="Save verification failed; previous save retained.";return false
 if not _read(path).is_empty():
  if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:last_error="Cannot preserve save backup.";return false
 if DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp),ProjectSettings.globalize_path(path))!=OK:last_error="Cannot replace save; previous save retained.";return false
 return true


static func _legacy_valid(data:Variant)->bool:
 if not data is Dictionary or not data.get("state") is Dictionary:return false
 var s:Dictionary=data.state
 if not s.get("homesteads") is Dictionary or not s.get("settlement_meta") is Dictionary:return false
 for record in s.homesteads.values():
  if not FrontierSiegeSave._record_valid(record):return false
 for meta in s.settlement_meta.values():
  if not meta is Dictionary or not meta.get("specialists") is Dictionary:return false
  for entry in meta.specialists.values():
   if not entry is Dictionary:return false
 return FrontierStrongholdSave.valid(data)
static func read_m15(path:String=FrontierStrongholdSave.STRONGHOLD_PATH)->Dictionary:
 for candidate in [path,path+".bak"]:
  var file:=FileAccess.open(candidate,FileAccess.READ)
  if file==null:continue
  if file.get_length()>RANGED_MAX_SAVE_BYTES:file.close();continue
  var json:=JSON.new();var error:=json.parse(file.get_as_text());file.close()
  if error==OK and _legacy_valid(json.data):return json.data
 return {}
