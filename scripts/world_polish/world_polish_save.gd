class_name WorldPolishSave
extends LivingBestiarySave
## M20.1 uses integer schema 201; the player-facing milestone remains M20.1.

const POLISH_PATH:="user://m20_1_progress.json"
const POLISH_VERSION:=201
const POLISH_MAX_SAVE_BYTES:=13107200

static func valid(data:Variant)->bool:
	if not data is Dictionary or data.get("version")!=POLISH_VERSION or not data.get("state") is Dictionary:return false
	var runtime:Variant=data.state.get("companion_runtime")
	if not runtime is Dictionary:return false
	var runtime_dict:=runtime as Dictionary
	if runtime_dict.size()!=1 or not runtime_dict.get("summoned") is bool:return false
	var base:Dictionary=data.duplicate(true)
	base.version=LivingBestiarySave.LIVING_VERSION
	base.state.erase("companion_runtime")
	return LivingBestiarySave.valid(base)

static func migrate_m20(data:Dictionary)->Dictionary:
	if not LivingBestiarySave.valid(data):return {}
	var out:=data.duplicate(true)
	out.version=POLISH_VERSION
	out.state.companion_runtime={"summoned":false}
	return out if valid(out) else {}

static func read_m20(path:String=LivingBestiarySave.LIVING_PATH)->Dictionary:
	for candidate in [path,path+".bak"]:
		var f:=FileAccess.open(candidate,FileAccess.READ)
		if f==null:continue
		if f.get_length()>POLISH_MAX_SAVE_BYTES:
			f.close();continue
		var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close()
		if e==OK and LivingBestiarySave.valid(j.data):return j.data
	return {}

func _read_polish(path:String)->Dictionary:
	var f:=FileAccess.open(path,FileAccess.READ)
	if f==null:return {}
	if f.get_length()>POLISH_MAX_SAVE_BYTES:
		f.close();return {}
	var j:=JSON.new();var e:=j.parse(f.get_as_text());f.close()
	if e!=OK or not WorldPolishSave.valid(j.data):return {}
	return j.data

func load_save(path:String=POLISH_PATH)->Dictionary:
	recovered_backup=false;last_error=""
	var data:=_read_polish(path)
	if data.is_empty():
		data=_read_polish(path+".bak");recovered_backup=not data.is_empty()
	if data.is_empty():last_error="No valid M20.1 save found; no progress was overwritten."
	return data

func write_save(data:Dictionary,path:String=POLISH_PATH)->bool:
	last_error=""
	if not WorldPolishSave.valid(data):
		last_error="Invalid M20.1 save rejected."
		return false
	var tmp:=path+".tmp";var f:=FileAccess.open(tmp,FileAccess.WRITE)
	if f==null:
		last_error="Cannot write save."
		return false
	f.store_string(JSON.stringify(data,"",true,true));f.flush();var e:=f.get_error();f.close()
	if e!=OK or _read_polish(tmp).is_empty():
		last_error="Save verification failed; previous save retained."
		return false
	if not _read_polish(path).is_empty():
		if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:
			last_error="Cannot preserve save backup."
			return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp),ProjectSettings.globalize_path(path))!=OK:
		last_error="Cannot replace save; previous save retained."
		return false
	return true
