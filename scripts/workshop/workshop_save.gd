class_name WorkshopSave
extends MagicSave

const WORKSHOP_PATH := "user://m18_progress.json"
const WORKSHOP_VERSION := 18
const WORKSHOP_MAX_SAVE_BYTES := 10485760

static func _allowed_material(item:String)->bool:
 return item in FrontierTradeCatalog.LOCAL_GOODS or item in MagicCatalog.ARCANE_COMPONENTS

static func _job_valid(job:Variant)->bool:
 if not job is Dictionary or job.size()!=8:return false
 for key in ["id","kind","item","label","amount","duration","progress","reserved"]:
  if not job.has(key):return false
 if not FrontierSave.integer(job.id,1,1000000000) or not job.kind is String or not job.item is String or not job.label is String:return false
 if not FrontierSave.integer(job.amount,1,10000) or not SquadSave.finite_range(job.duration,1,600) or not SquadSave.finite_range(job.progress,0,float(job.duration)):return false
 if not job.reserved is Dictionary or job.reserved.size()>12:return false
 for material in job.reserved:
  if not material is String or not _allowed_material(material) or not FrontierSave.integer(job.reserved[material],1,1000000000):return false
 match str(job.kind):
  "gear":
   var d:=GearCatalog.item(str(job.item))
   if d.is_empty() or int(job.amount)!=1:return false
   if not is_equal_approx(float(job.duration),WorkshopCatalog.job_seconds("gear",d)):return false
  "ammo":
   var d:=RangedCatalog.ammo_data(str(job.item))
   if d.is_empty() or int(job.amount)!=int(d.count):return false
   if not is_equal_approx(float(job.duration),WorkshopCatalog.job_seconds("ammo",d)):return false
  "dressing":
   if str(job.item)!="dressing" or int(job.amount)!=1 or not is_equal_approx(float(job.duration),WorkshopCatalog.job_seconds("dressing")):return false
  _:
   return false
 return true

static func _completed_valid(job:Variant)->bool:
 if not job is Dictionary or job.size()!=5:return false
 if not FrontierSave.integer(job.get("id"),1,1000000000) or not job.get("kind") is String or not job.get("item") is String or not job.get("label") is String:return false
 if not FrontierSave.integer(job.get("amount"),1,10000):return false
 match str(job.kind):
  "gear":return not GearCatalog.item(str(job.item)).is_empty() and int(job.amount)==1
  "ammo":
   var d:=RangedCatalog.ammo_data(str(job.item));return not d.is_empty() and int(job.amount)==int(d.count)
  "dressing":return str(job.item)=="dressing" and int(job.amount)==1
 return false

static func _workshop_valid(v:Variant)->bool:
 if not v is Dictionary or v.size()!=4:return false
 if not FrontierSave.integer(v.get("level"),1,WorkshopCatalog.MAX_LEVEL) or not FrontierSave.integer(v.get("next_id"),1,1000000000):return false
 if not v.get("jobs") is Array or not v.get("completed") is Array:return false
 if v.jobs.size()>WorkshopCatalog.queue_capacity(int(v.level)) or v.completed.size()>WorkshopCatalog.COMPLETED_CAPACITY:return false
 var ids:Array[int]=[]
 for job in v.jobs:
  if not _job_valid(job) or ids.has(int(job.id)):return false
  ids.append(int(job.id))
 for job in v.completed:
  if not _completed_valid(job) or ids.has(int(job.id)):return false
  ids.append(int(job.id))
 return true

static func valid(data:Variant)->bool:
 if not data is Dictionary or data.get("version")!=WORKSHOP_VERSION or not data.get("state") is Dictionary:return false
 var s:Dictionary=data.state
 if not s.get("workshop_meta") is Dictionary or s.workshop_meta.size()!=s.homesteads.size():return false
 for key in s.homesteads:
  if not s.workshop_meta.has(key) or not _workshop_valid(s.workshop_meta[key]):return false
 var base:Dictionary=data.duplicate(true);base.version=MagicSave.MAGIC_VERSION;base.state.erase("workshop_meta")
 return MagicSave.valid(base)

static func migrate_m17(data:Dictionary)->Dictionary:
 if not MagicSave.valid(data):return {}
 var r:=data.duplicate(true);r.version=WORKSHOP_VERSION;r.state.workshop_meta={}
 for key in r.state.homesteads:r.state.workshop_meta[key]={"level":1,"jobs":[],"completed":[],"next_id":1}
 return r if valid(r) else {}

static func read_m17(path:String=MagicSave.MAGIC_PATH)->Dictionary:
 for candidate in [path,path+".bak"]:
  var f:=FileAccess.open(candidate,FileAccess.READ)
  if f==null:continue
  if f.get_length()>WORKSHOP_MAX_SAVE_BYTES:f.close();continue
  var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close()
  if e==OK and MagicSave.valid(j.data):return j.data
 return {}

func _read(path:String)->Dictionary:
 var f:=FileAccess.open(path,FileAccess.READ);if f==null:return {}
 if f.get_length()>WORKSHOP_MAX_SAVE_BYTES:f.close();return {}
 var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close()
 if e!=OK or not WorkshopSave.valid(j.data):return {}
 return j.data

func load_save(path:String=WORKSHOP_PATH)->Dictionary:
 recovered_backup=false;last_error="";var d:=_read(path)
 if d.is_empty():d=_read(path+".bak");recovered_backup=not d.is_empty()
 if d.is_empty():last_error="No valid M18 save found; no progress was overwritten."
 return d

func write_save(data:Dictionary,path:String=WORKSHOP_PATH)->bool:
 last_error=""
 if not WorkshopSave.valid(data):last_error="Invalid M18 save rejected.";return false
 var tmp:=path+".tmp";var f:=FileAccess.open(tmp,FileAccess.WRITE)
 if f==null:last_error="Cannot write save.";return false
 f.store_string(JSON.stringify(data,"",true,true));f.flush();var e:=f.get_error();f.close()
 if e!=OK or _read(tmp).is_empty():last_error="Save verification failed; previous save retained.";return false
 if not _read(path).is_empty():
  if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:last_error="Cannot preserve save backup.";return false
 if DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp),ProjectSettings.globalize_path(path))!=OK:last_error="Cannot replace save; previous save retained.";return false
 return true
