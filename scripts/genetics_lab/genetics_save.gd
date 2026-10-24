class_name GeneticsSave
extends NurserySave

const GENETICS_PATH:="user://m24_progress.json"
const GENETICS_VERSION:=240

static func migrate_m23(data:Dictionary)->Dictionary:
	if not NurserySave.valid(data):return {}
	var out:=data.duplicate(true);out.version=GENETICS_VERSION
	var dna:Dictionary={}
	for id in GeneticsCatalog.dna_ids():dna[id]=0
	out.state.genetics={"dna":dna,"dna_claims":[],"forged_species":[]}
	return out if valid(out) else {}

static func _base_m23_valid(data:Dictionary)->bool:
	var base:=data.duplicate(true);base.version=NurserySave.NURSERY_VERSION
	if not base.get("state") is Dictionary:return false
	base.state.erase("genetics")
	return NurserySave.valid(base)

static func valid(data:Variant)->bool:
	if not data is Dictionary or data.get("version")!=GENETICS_VERSION or not data.get("state") is Dictionary:return false
	if not _base_m23_valid(data):return false
	var s:Dictionary=data.state;var raw:Variant=s.get("genetics")
	if not raw is Dictionary or raw.size()!=GeneticsState.GENETICS_KEYS.size():return false
	for key in GeneticsState.GENETICS_KEYS:
		if not raw.has(key):return false
	var dna:Variant=raw.dna;var ids:=GeneticsCatalog.dna_ids()
	if not dna is Dictionary or dna.size()!=ids.size():return false
	for id in ids:
		if not MissionLodgeState.integer(dna.get(id,null),0,GeneticsCatalog.DNA_CAP):return false
	var claims:Variant=raw.dna_claims
	if not claims is Array or claims.size()>ids.size():return false
	var seen_claims:Array=[]
	for claim in claims:
		if not claim is String or not str(claim).begins_with("mutant-firstclear:") or claim in seen_claims:return false
		var hybrid_id:=str(claim).trim_prefix("mutant-firstclear:")
		if GeneticsCatalog.hybrid(hybrid_id).is_empty():return false
		seen_claims.append(claim)
	var forged:Variant=raw.forged_species
	if not forged is Array or forged.size()>ids.size():return false
	var seen_species:Array=[]
	for species in forged:
		if not species is String or species not in GeneticsCatalog.species_ids() or species in seen_species:return false
		seen_species.append(species)
	var records:Dictionary=s.creatures
	for species in seen_species:
		var found:=false
		for id in records:
			var record:Dictionary=records[id]
			if str(record.get("species_id",""))==str(species) and str(record.get("origin",""))=="hybrid":found=true;break
		if not found:return false
	for id in records:
		var record:Dictionary=records[id]
		if str(record.get("origin",""))=="hybrid" and str(record.get("species_id","")) not in seen_species:return false
	return true

static func _read_genetics(path:String)->Dictionary:
	var f:=FileAccess.open(path,FileAccess.READ)
	if f==null:return {}
	if f.get_length()>NURSERY_MAX_SAVE_BYTES:f.close();return {}
	var json:=JSON.new();var error:=json.parse(f.get_as_text());f.close()
	return json.data if error==OK and valid(json.data) else {}

func load_save(path:String=GENETICS_PATH)->Dictionary:
	recovered_backup=false;migrated_legacy=false;last_error=""
	var data:=_read_genetics(path)
	if not data.is_empty():return data
	if FileAccess.file_exists(path):
		data=_read_genetics(path+".bak");recovered_backup=not data.is_empty()
		if not data.is_empty():return data
		last_error="M24 save and backup are invalid; no progress was overwritten.";return {}
	data=_read_genetics(path+".bak")
	if not data.is_empty():recovered_backup=true;return data
	var source:=NurserySave.new().load_save(NurserySave.NURSERY_PATH)
	if source.is_empty():last_error="No valid M23 or earlier source save found; no progress was overwritten.";return {}
	data=migrate_m23(source);migrated_legacy=not data.is_empty()
	if data.is_empty():last_error="M23 migration rejected; source save remains unchanged."
	return data

func write_save(data:Dictionary,path:String=GENETICS_PATH)->bool:
	last_error=""
	if not valid(data):last_error="Invalid M24 save rejected.";return false
	var temp:=path+".tmp";var f:=FileAccess.open(temp,FileAccess.WRITE)
	if f==null:last_error="Cannot write M24 save.";return false
	f.store_string(JSON.stringify(data,"",true,true));f.flush();var err:=f.get_error();f.close()
	if err!=OK or _read_genetics(temp).is_empty():last_error="M24 save verification failed; previous save retained.";return false
	if FileAccess.file_exists(path) and DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:
		last_error="Cannot preserve M24 backup.";return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp),ProjectSettings.globalize_path(path))!=OK:
		last_error="Cannot replace M24 save; previous save retained.";return false
	return true

