class_name MagicSave
extends RangedSave

const MAGIC_PATH := "user://m17_progress.json"
const MAGIC_VERSION := 17
const MAGIC_MAX_SAVE_BYTES := 9437184

static func valid(data:Variant)->bool:
 if not data is Dictionary or data.get("version")!=MAGIC_VERSION or not data.get("state") is Dictionary:return false
 var s:Dictionary=data.state
 if not FrontierSave.integer(s.get("magic_xp"),0,100000000):return false
 if not s.get("arcane_meta") is Dictionary or s.arcane_meta.size()!=s.homesteads.size():return false
 for key in s.homesteads:
  if not s.arcane_meta.has(key):return false
  var a:Dictionary=s.arcane_meta[key] as Dictionary
  if not a is Dictionary or a.size()!=3 or not a.get("workers") is Array or not a.get("components") is Dictionary:return false
  if a.workers.size()>2 or not SquadSave.finite_range(a.get("progress"),0,MagicCatalog.ARCANIST_SECONDS):return false
  if float(a.progress)>=MagicCatalog.ARCANIST_SECONDS:return false
  for id in a.workers:
   if not id is String or not s.homesteads[key].villagers.has(id):return false
  for item in a.components:
   if not item is String or item not in MagicCatalog.ARCANE_COMPONENTS or not FrontierSave.integer(a.components[item],1,MagicCatalog.ARCANE_CAPACITY):return false
 if not SquadSave.finite_range(s.get("aether"),0,1000):return false
 if not SquadSave.finite_range(s.get("ward_points"),0,200):return false
 if not s.get("spell_slots") is Array or s.spell_slots.size()!=4:return false
 for id in s.spell_slots:
  if not id is String or MagicCatalog.spell(id).is_empty():return false
 for key in ["spell_mastery","spell_cooldowns"]:
  if not s.get(key) is Dictionary or s[key].size()>50:return false
 for id in s.spell_mastery:
  if not id is String or MagicCatalog.spell(id).is_empty() or not FrontierSave.integer(s.spell_mastery[id],0,100000000):return false
 for id in s.spell_cooldowns:
  if not id is String or MagicCatalog.spell(id).is_empty() or not SquadSave.finite_range(s.spell_cooldowns[id],0,60):return false
 var base:Dictionary=data.duplicate(true)
 base.version=RangedSave.RANGED_VERSION
 for key in ["magic_xp","aether","spell_slots","spell_mastery","spell_cooldowns","ward_points","arcane_meta"]:base.state.erase(key)
 return RangedSave.valid(base)

static func migrate_m16(data:Dictionary)->Dictionary:
 if not RangedSave.valid(data):return {}
 var r:=data.duplicate(true)
 r.version=MAGIC_VERSION
 r.state.magic_xp=0
 r.state.arcane_meta={}
 for key in r.state.homesteads:r.state.arcane_meta[key]={"workers":[],"progress":0.0,"components":{}}
 r.state.aether=100.0
 r.state.spell_slots=["s01_0","s01_1","s01_2","s01_3"]
 r.state.spell_mastery={}
 r.state.spell_cooldowns={}
 r.state.ward_points=0.0
 var total:=0
 for count in r.state.gear.values():total+=int(count)
 var mail_total:=0
 for count in r.state.gear_mail.values():mail_total+=int(count)
 for id in ["m01_wand","m01_grimoire"]:
  if total<GearCatalog.BAG_CAPACITY:
   r.state.gear[id]=int(r.state.gear.get(id,0))+1
   total+=1
  elif mail_total<10000:
   r.state.gear_mail[id]=int(r.state.gear_mail.get(id,0))+1
   mail_total+=1
 return r if valid(r) else {}

static func read_m16(path:String=RangedSave.RANGED_PATH)->Dictionary:
 for candidate in [path,path+".bak"]:
  var f:=FileAccess.open(candidate,FileAccess.READ)
  if f==null:continue
  if f.get_length()>MAGIC_MAX_SAVE_BYTES:
   f.close()
   continue
  var j:=JSON.new()
  var e:=j.parse(f.get_as_text())
  f.close()
  if e==OK and RangedSave.valid(j.data):return j.data
 return {}

func _read(path:String)->Dictionary:
 var f:=FileAccess.open(path,FileAccess.READ)
 if f==null:return {}
 if f.get_length()>MAGIC_MAX_SAVE_BYTES:
  f.close()
  return {}
 var j:=JSON.new()
 var e:=j.parse(f.get_as_text())
 f.close()
 if e!=OK or not MagicSave.valid(j.data):return {}
 return j.data

func load_save(path:String=MAGIC_PATH)->Dictionary:
 recovered_backup=false
 last_error=""
 var d:=_read(path)
 if d.is_empty():
  d=_read(path+".bak")
  recovered_backup=not d.is_empty()
 if d.is_empty():last_error="No valid M17 save found; no progress was overwritten."
 return d

func write_save(data:Dictionary,path:String=MAGIC_PATH)->bool:
 last_error=""
 if not MagicSave.valid(data):
  last_error="Invalid M17 save rejected."
  return false
 var tmp:=path+".tmp"
 var f:=FileAccess.open(tmp,FileAccess.WRITE)
 if f==null:
  last_error="Cannot write save."
  return false
 f.store_string(JSON.stringify(data,"",true,true))
 f.flush()
 var e:=f.get_error()
 f.close()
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
