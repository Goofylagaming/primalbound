class_name M33Save
extends M32Save
## M33 imports a verified M32 checkpoint into its own file and never writes its source.

const M33_PATH:="user://m33_progress.json"
const M33_VERSION:=330
const M33_MAX_SAVE_BYTES:=20971520

static func migrate_m32(data:Dictionary)->Dictionary:
	if not M32Save.valid(data):return {}
	var out:=data.duplicate(true)
	out.version=M33_VERSION
	out.state.m33_meta=M33State.empty_m33_meta()
	return out if valid(out) else {}

static func _m32_projection(data:Dictionary)->Dictionary:
	var base:=data.duplicate(true)
	base.version=M32Save.M32_VERSION
	base.state.erase("m33_meta")
	return base

static func valid(data:Variant)->bool:
	if not data is Dictionary or data.get("version")!=M33_VERSION or not data.get("state") is Dictionary:return false
	if not M33State.valid_m33_meta(data.state.get("m33_meta")):return false
	return M32Save.valid(_m32_projection(data))

func _read_m33(path:String)->Dictionary:
	var file:=FileAccess.open(path,FileAccess.READ)
	if file==null:return {}
	if file.get_length()>M33_MAX_SAVE_BYTES:file.close();return {}
	var json:=JSON.new();var error:=json.parse(file.get_as_text());file.close()
	return json.data if error==OK and valid(json.data) else {}

func load_save(path:String=M33_PATH)->Dictionary:
	recovered_backup=false;migrated_legacy=false;last_error=""
	var data:=_read_m33(path)
	if not data.is_empty():return data
	if FileAccess.file_exists(path):
		data=_read_m33(path+".bak");recovered_backup=not data.is_empty()
		if not data.is_empty():return data
		last_error="M33 save and backup are invalid; no progress was overwritten."
		return {}
	data=_read_m33(path+".bak")
	if not data.is_empty():recovered_backup=true;return data
	if path!=M33_PATH:last_error="No valid M33 save found; no progress was overwritten.";return {}
	var source:=M32Save.new().load_save(M32Save.M32_PATH)
	if source.is_empty():last_error="No valid M32 source save found; no progress was overwritten.";return {}
	data=migrate_m32(source)
	migrated_legacy=not data.is_empty()
	if data.is_empty():last_error="M32 migration rejected; the source save remains unchanged."
	return data

func write_save(data:Dictionary,path:String=M33_PATH)->bool:
	last_error=""
	if not valid(data):last_error="Invalid M33 save rejected.";return false
	var temp:=path+".tmp";var file:=FileAccess.open(temp,FileAccess.WRITE)
	if file==null:last_error="Cannot write M33 save.";return false
	file.store_string(JSON.stringify(data,"",true,true));file.flush();var error:=file.get_error();file.close()
	if error!=OK or _read_m33(temp).is_empty():last_error="M33 save verification failed; the previous save was retained.";return false
	if FileAccess.file_exists(path):
		if not _read_m33(path).is_empty():
			if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:last_error="Cannot preserve the M33 backup.";return false
		elif _read_m33(path+".bak").is_empty():last_error="Existing M33 save is invalid; it was left untouched.";return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp),ProjectSettings.globalize_path(path))!=OK:last_error="Cannot replace M33 save; the previous save was retained.";return false
	return true
