class_name ProfessionSave
extends GrowthSave

const PROFESSION_PATH:="user://m28_progress.json"
const PROFESSION_VERSION:=280

static func migrate_m27(data:Dictionary)->Dictionary:
	if not GrowthSave.valid(data):return {}
	var out:=data.duplicate(true);out.version=PROFESSION_VERSION
	out.state.profession_meta=ProfessionState.empty_profession_meta()
	return out if valid(out) else {}

static func _base_m27_valid(data:Dictionary)->bool:
	if not data is Dictionary or not data.get("state") is Dictionary:return false
	var base:=data.duplicate(true);base.version=GrowthSave.GROWTH_VERSION;base.state.erase("profession_meta")
	return GrowthSave.valid(base)

static func valid(data:Variant)->bool:
	if not data is Dictionary or data.get("version")!=PROFESSION_VERSION or not data.get("state") is Dictionary:return false
	if not _base_m27_valid(data):return false
	return ProfessionState.valid_profession_meta(data.state.get("profession_meta"))

static func _read_profession(path:String)->Dictionary:
	var file:=FileAccess.open(path,FileAccess.READ)
	if file==null:return {}
	if file.get_length()>MutantSave.NURSERY_MAX_SAVE_BYTES:file.close();return {}
	var json:=JSON.new();var error:=json.parse(file.get_as_text());file.close()
	return json.data if error==OK and valid(json.data) else {}

func load_save(path:String=PROFESSION_PATH)->Dictionary:
	recovered_backup=false;migrated_legacy=false;last_error=""
	var data:=_read_profession(path)
	if not data.is_empty():return data
	if FileAccess.file_exists(path):
		data=_read_profession(path+".bak");recovered_backup=not data.is_empty()
		if not data.is_empty():return data
		last_error="M28 save and backup are invalid; no progress was overwritten.";return {}
	data=_read_profession(path+".bak")
	if not data.is_empty():recovered_backup=true;return data
	if path!=PROFESSION_PATH:last_error="No valid M28 save found; no progress was overwritten.";return {}
	var source:=GrowthSave.new().load_save(GrowthSave.GROWTH_PATH)
	if source.is_empty():last_error="No valid M27 or earlier source save found; no progress was overwritten.";return {}
	data=migrate_m27(source);migrated_legacy=not data.is_empty()
	if data.is_empty():last_error="M27 migration rejected; source save remains unchanged."
	return data

func write_save(data:Dictionary,path:String=PROFESSION_PATH)->bool:
	last_error=""
	if not valid(data):last_error="Invalid M28 save rejected.";return false
	var temp:=path+".tmp";var file:=FileAccess.open(temp,FileAccess.WRITE)
	if file==null:last_error="Cannot write M28 save.";return false
	file.store_string(JSON.stringify(data,"",true,true));file.flush();var error:=file.get_error();file.close()
	if error!=OK or _read_profession(temp).is_empty():last_error="M28 save verification failed; previous save retained.";return false
	if FileAccess.file_exists(path) and DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:
		last_error="Cannot preserve M28 backup.";return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp),ProjectSettings.globalize_path(path))!=OK:
		last_error="Cannot replace M28 save; previous save retained.";return false
	return true

