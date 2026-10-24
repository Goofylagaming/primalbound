class_name MissionLodgeSave
extends WorldResourcesSave
## M21 uses integer schema 211; the player-facing milestone remains M21.

const LODGE_PATH:="user://m21_progress.json"
const LODGE_VERSION:=211
const PREVIOUS_LODGE_VERSION:=210
const LODGE_MAX_SAVE_BYTES:=13107200
var migrated_legacy:=false

static func _compact_storage(state:Dictionary)->void:
 state.shared_stockpile=MissionLodgeState._merge_legacy_storage(state.get("bank",{}),state.get("homesteads",{}))
 state.bank={};state.village_stock={}
 if state.get("homesteads") is Dictionary:
  for key in state.homesteads:(state.homesteads[key] as Dictionary).stock={}

static func _old_base_valid(data:Dictionary)->bool:
 var base:=data.duplicate(true);base.version=WorldResourcesSave.RESOURCES_VERSION
 base.state.erase("creature_wallet");base.state.erase("mission_lodge");base.state.erase("shared_stockpile")
 return WorldResourcesSave.valid(base)

static func valid(data:Variant)->bool:
 if not data is Dictionary or data.get("version")!=LODGE_VERSION or not data.get("state") is Dictionary:return false
 if not _old_base_valid(data):return false
 var storage:Variant=data.state.get("shared_stockpile")
 if not storage is Dictionary or storage.size()>FrontierState.GOODS.size():return false
 if not data.state.bank.is_empty() or not data.state.village_stock.is_empty():return false
 for record in data.state.homesteads.values():
  if not record.stock.is_empty():return false
 var capacity:=MissionLodgeState.shared_capacity_for(data.state.homesteads)
 var stored:=0
 for item in storage:
  if not item is String or not FrontierState.GOODS.has(item) or not MissionLodgeState.integer(storage[item],1,capacity):return false
  stored+=int(storage[item])
 if stored>capacity:return false
 var wallet:Variant=data.state.get("creature_wallet")
 if not wallet is Dictionary or wallet.size()!=3:return false
 for key in MissionLodgeCatalog.WALLET_CAPS:
  if not MissionLodgeState.integer(wallet.get(key),0,MissionLodgeCatalog.WALLET_CAPS[key]):return false
 var lodge:Variant=data.state.get("mission_lodge")
 if not lodge is Dictionary or lodge.size()!=6 or lodge.get("edition")!=1:return false
 if not lodge.get("jobs") is Array or lodge.jobs.size()>30:return false
 if not lodge.get("route_completions") is Dictionary or lodge.route_completions.size()>8:return false
 var normalized:=MissionLodgeState.normalize_lodge(lodge,data.state.get("unlocked_companions",[]),str(data.state.get("active_companion","ember")))
 if not MissionLodgeState.same(lodge,normalized):return false
 var total:=0
 for value in lodge.route_completions.values():total+=int(value)
 if total!=lodge.completed_total:return false
 return true

static func migrate_m20_2(data:Dictionary)->Dictionary:
 if not WorldResourcesSave.valid(data):return {}
 var out:=data.duplicate(true);out.version=LODGE_VERSION
 out.state.creature_wallet=MissionLodgeState.empty_wallet()
 out.state.mission_lodge=MissionLodgeState.empty_lodge()
 _compact_storage(out.state)
 return out if valid(out) else {}

static func migrate_schema_210(data:Dictionary)->Dictionary:
 if not data is Dictionary or data.get("version")!=PREVIOUS_LODGE_VERSION or not data.get("state") is Dictionary or not _old_base_valid(data):return {}
 var out:=data.duplicate(true);out.version=LODGE_VERSION
 _compact_storage(out.state)
 return out if valid(out) else {}

func _read_lodge(path:String)->Dictionary:
 var f:=FileAccess.open(path,FileAccess.READ)
 if f==null:return {}
 if f.get_length()>LODGE_MAX_SAVE_BYTES:
  f.close();return {}
 var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close()
 if e!=OK or not MissionLodgeSave.valid(j.data):return {}
 return j.data

func _read_previous_lodge(path:String)->Dictionary:
 var f:=FileAccess.open(path,FileAccess.READ)
 if f==null:return {}
 if f.get_length()>LODGE_MAX_SAVE_BYTES:f.close();return {}
 var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close()
 return MissionLodgeSave.migrate_schema_210(j.data) if e==OK and j.data is Dictionary else {}

func load_save(path:String=LODGE_PATH)->Dictionary:
 recovered_backup=false;migrated_legacy=false;last_error=""
 var data:=_read_lodge(path)
 if data.is_empty():
  data=_read_previous_lodge(path);migrated_legacy=not data.is_empty()
 if data.is_empty():
  data=_read_lodge(path+".bak");recovered_backup=not data.is_empty()
  if data.is_empty():
   data=_read_previous_lodge(path+".bak");recovered_backup=not data.is_empty();migrated_legacy=not data.is_empty()
 if data.is_empty():last_error="No valid M21 save found; no progress was overwritten."
 return data

func write_save(data:Dictionary,path:String=LODGE_PATH)->bool:
 last_error=""
 if not MissionLodgeSave.valid(data):
  last_error="Invalid M21 save rejected."
  return false
 var tmp:=path+".tmp";var f:=FileAccess.open(tmp,FileAccess.WRITE)
 if f==null:
  last_error="Cannot write save."
  return false
 f.store_string(JSON.stringify(data,"",true,true));f.flush();var e:=f.get_error();f.close()
 if e!=OK or _read_lodge(tmp).is_empty():
  last_error="Save verification failed; previous save retained."
  return false
 if not _read_lodge(path).is_empty() or not _read_previous_lodge(path).is_empty():
  if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:
   last_error="Cannot preserve save backup."
   return false
 if DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp),ProjectSettings.globalize_path(path))!=OK:
  last_error="Cannot replace save; previous save retained."
  return false
 return true
