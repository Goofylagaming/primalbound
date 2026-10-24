class_name GrowthSave
extends MutantSave

const GROWTH_PATH:="user://m26_progress.json"
const GROWTH_VERSION:=260

static func migrate_m25(data:Dictionary)->Dictionary:
	if not MutantSave.valid(data):return {}
	var out:=data.duplicate(true);out.version=GROWTH_VERSION
	var xp:Dictionary={}
	for id in out.state.get("creatures",{}):xp[str(id)]=0
	out.state.growth_training_xp=xp
	return out if valid(out) else {}

static func _base_m25_valid(data:Dictionary)->bool:
	if not data.get("state") is Dictionary:return false
	var base:=data.duplicate(true);base.version=MutantSave.MUTANT_VERSION
	base.state.erase("growth_training_xp")
	return MutantSave.valid(base)

static func valid(data:Variant)->bool:
	if not data is Dictionary or data.get("version")!=GROWTH_VERSION or not data.get("state") is Dictionary:return false
	if not _base_m25_valid(data):return false
	var records:Dictionary=data.state.get("creatures",{})
	var xp:Variant=data.state.get("growth_training_xp")
	if not xp is Dictionary or xp.size()!=records.size():return false
	for id in records:
		if not xp.has(id) or not MissionLodgeState.integer(xp[id],0,GrowthState.GROWTH_XP_CAP):return false
		if int(records[id].get("growth",0))>=100 and int(xp[id])!=0:return false
	return true

static func _read_m26(path:String)->Dictionary:
	var f:=FileAccess.open(path,FileAccess.READ)
	if f==null:return {}
	if f.get_length()>MutantSave.NURSERY_MAX_SAVE_BYTES:f.close();return {}
	var json:=JSON.new();var err:=json.parse(f.get_as_text());f.close()
	return json.data if err==OK and valid(json.data) else {}

func load_save(path:String=GROWTH_PATH)->Dictionary:
	recovered_backup=false;migrated_legacy=false;last_error=""
	var data:=_read_m26(path)
	if not data.is_empty():return data
	if FileAccess.file_exists(path):
		data=_read_m26(path+".bak");recovered_backup=not data.is_empty()
		if not data.is_empty():return data
		last_error="M26 save and backup are invalid; no progress was overwritten.";return {}
	data=_read_m26(path+".bak")
	if not data.is_empty():recovered_backup=true;return data
	if path!=GROWTH_PATH:last_error="No valid M26 save found; no progress was overwritten.";return {}
	var source:=MutantSave.new().load_save(MutantSave.MUTANT_PATH)
	if source.is_empty():last_error="No valid M25 source save found; no progress was overwritten.";return {}
	data=migrate_m25(source);migrated_legacy=not data.is_empty()
	if data.is_empty():last_error="M25 migration rejected; source save remains unchanged."
	return data

func write_save(data:Dictionary,path:String=GROWTH_PATH)->bool:
	last_error=""
	if not valid(data):last_error="Invalid M26 save rejected.";return false
	var temp:=path+".tmp";var f:=FileAccess.open(temp,FileAccess.WRITE)
	if f==null:last_error="Cannot write M26 save.";return false
	f.store_string(JSON.stringify(data,"",true,true));f.flush();var err:=f.get_error();f.close()
	if err!=OK or _read_m26(temp).is_empty():last_error="M26 save verification failed; previous save retained.";return false
	if FileAccess.file_exists(path) and DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:last_error="Cannot preserve M26 backup.";return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp),ProjectSettings.globalize_path(path))!=OK:last_error="Cannot replace M26 save; previous save retained.";return false
	return true
