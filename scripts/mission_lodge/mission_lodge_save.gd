class_name MissionLodgeSave
extends WorldResourcesSave
## M21 uses integer schema 210; the player-facing milestone remains M21.

const LODGE_PATH:="user://m21_progress.json"
const LODGE_VERSION:=210
const LODGE_MAX_SAVE_BYTES:=13107200

static func valid(data:Variant)->bool:
 if not data is Dictionary or data.get("version")!=LODGE_VERSION or not data.get("state") is Dictionary:return false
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
 var base:Dictionary=data.duplicate(true)
 base.version=WorldResourcesSave.RESOURCES_VERSION
 base.state.erase("creature_wallet");base.state.erase("mission_lodge")
 return WorldResourcesSave.valid(base)

static func migrate_m20_2(data:Dictionary)->Dictionary:
 if not WorldResourcesSave.valid(data):return {}
 var out:=data.duplicate(true);out.version=LODGE_VERSION
 out.state.creature_wallet=MissionLodgeState.empty_wallet()
 out.state.mission_lodge=MissionLodgeState.empty_lodge()
 return out if valid(out) else {}

func _read_lodge(path:String)->Dictionary:
 var f:=FileAccess.open(path,FileAccess.READ)
 if f==null:return {}
 if f.get_length()>LODGE_MAX_SAVE_BYTES:
  f.close();return {}
 var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close()
 if e!=OK or not MissionLodgeSave.valid(j.data):return {}
 return j.data

func load_save(path:String=LODGE_PATH)->Dictionary:
 recovered_backup=false;last_error=""
 var data:=_read_lodge(path)
 if data.is_empty():
  data=_read_lodge(path+".bak");recovered_backup=not data.is_empty()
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
 if not _read_lodge(path).is_empty():
  if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:
   last_error="Cannot preserve save backup."
   return false
 if DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp),ProjectSettings.globalize_path(path))!=OK:
  last_error="Cannot replace save; previous save retained."
  return false
 return true
