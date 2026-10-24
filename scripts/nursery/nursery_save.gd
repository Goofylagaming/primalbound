class_name NurserySave
extends CompanionPartySave

const NURSERY_PATH:="user://m23_progress.json"
const NURSERY_VERSION:=230
const NURSERY_MAX_SAVE_BYTES:=PARTY_MAX_SAVE_BYTES
const NURSERY_KEYS:=["level","eggs","favourites","total_hatched"]
const EGG_KEYS:=["egg_id","child_id","parent_a","parent_b","species_id","genes","inherited_mutations","generation","started_at","ready_at","terms_version"]

static func _base_m22_valid(data:Variant)->bool:
	if not data is Dictionary or not data.get("state") is Dictionary:return false
	var base:Dictionary=data.duplicate(true);base.version=CompanionPartySave.PARTY_VERSION
	base.state.erase("nursery")
	var records:Variant=base.state.get("creatures",{})
	if not records is Dictionary:return false
	for id in records:
		if not records[id] is Dictionary:return false
		records[id].genes=[];records[id].mutations=[]
	return CompanionPartySave.valid(base)

static func migrate_m22(data:Dictionary)->Dictionary:
	if not CompanionPartySave.valid(data):return {}
	var out:=data.duplicate(true);out.version=NURSERY_VERSION
	out.state.nursery={"level":0,"eggs":[],"favourites":[],"total_hatched":0}
	return out if valid(out) else {}

static func valid(data:Variant)->bool:
	if not data is Dictionary or data.get("version")!=NURSERY_VERSION or not data.get("state") is Dictionary:return false
	if not _base_m22_valid(data):return false
	var s:Dictionary=data.state
	var records:=CreatureRecordNormalizer.normalize_records(s.get("creatures",{}),NurseryCatalog.gene_ids(),NurseryCatalog.mutation_ids())
	if records.is_empty() or records.size()>300 or not MissionLodgeState.same(records,s.creatures):return false
	var expected_ids:Array=[]
	for id in records:
		expected_ids.append(str(id))
		if int(s.companion_xp.get(id,-1))!=int(records[id].bond_xp):return false
	expected_ids.sort()
	if not MissionLodgeState.same(expected_ids,s.get("unlocked_companions",[])):return false
	var by_id:Dictionary=records
	var bred_count:=0
	for id in records:
		var record:Dictionary=records[id]
		var diet:=WorldCreatureRegistry.diet(str(record.species_id))
		var mutation_seen:Array=[]
		for mutation_id in record.mutations:
			if mutation_id in mutation_seen or not NurseryCatalog.valid_mutation_for(str(mutation_id),diet,true):return false
			mutation_seen.append(mutation_id)
		if str(record.origin)=="bred":
			bred_count+=1
			if not NurseryCatalog.valid_child_id(str(id)) or record.parents.size()!=2 or int(record.generation)<1 or int(record.generation)>20 or int(record.hatched_at)<=0:return false
			if record.parents[0]==record.parents[1] or not by_id.has(record.parents[0]) or not by_id.has(record.parents[1]):return false
			var parent_a:Dictionary=by_id[str(record.parents[0])];var parent_b:Dictionary=by_id[str(record.parents[1])]
			if str(record.species_id) not in [str(parent_a.species_id),str(parent_b.species_id)]:return false
			if int(record.generation)!=mini(20,maxi(int(parent_a.generation),int(parent_b.generation))+1):return false
		elif id in ["ember","cinder","tide"]:
			if record.origin!="legacy":return false
		if id!=record.id:return false
	if bred_count>NurseryCatalog.OFFSPRING_CAP:return false
	var nursery:Variant=s.get("nursery")
	if not nursery is Dictionary or nursery.size()!=NURSERY_KEYS.size():return false
	for key in NURSERY_KEYS:
		if not nursery.has(key):return false
	if not MissionLodgeState.integer(nursery.level,0,NurseryCatalog.FACILITY_MAX_LEVEL):return false
	if not MissionLodgeState.integer(nursery.total_hatched,0,NurseryCatalog.OFFSPRING_CAP) or int(nursery.total_hatched)!=bred_count:return false
	var favourites:Variant=nursery.get("favourites")
	if not favourites is Array or favourites.size()>NurseryCatalog.FAVOURITE_CAP:return false
	var favourite_seen:Array=[]
	for id in favourites:
		if not id is String or not records.has(id) or id in favourite_seen:return false
		favourite_seen.append(id)
	var eggs:Variant=nursery.get("eggs")
	var egg_cap:=NurseryCatalog.EGG_CAP
	var facilities:Variant=s.get("facility_meta",{})
	if facilities is Dictionary and facilities.get("edition")==SpecialistFacilityCatalog.EDITION and facilities.get("levels") is Dictionary and int(facilities.levels.get("nursery",-1))==int(nursery.level):
		egg_cap=SpecialistFacilityCatalog.egg_capacity(int(nursery.level))
	if not eggs is Array or eggs.size()>egg_cap or bred_count+eggs.size()>NurseryCatalog.OFFSPRING_CAP:return false
	var egg_ids:Array=[];var child_ids:Array=[]
	var relation:=NurseryState.new();relation.restore(s)
	for egg in eggs:
		if not egg is Dictionary or egg.size()!=EGG_KEYS.size():return false
		for key in EGG_KEYS:
			if not egg.has(key):return false
		var egg_id:=str(egg.egg_id);var child_id:=str(egg.child_id)
		if not NurseryCatalog.valid_egg_id(egg_id) or egg_id in egg_ids:return false
		if not NurseryCatalog.valid_child_id(child_id):return false
		if child_id in child_ids or records.has(child_id):return false
		if not records.has(egg.parent_a) or not records.has(egg.parent_b) or egg.parent_a==egg.parent_b:return false
		if not WorldCreatureRegistry.valid_species(str(egg.species_id)):return false
		var parent_a:Dictionary=records[str(egg.parent_a)];var parent_b:Dictionary=records[str(egg.parent_b)]
		if str(egg.species_id) not in [str(parent_a.species_id),str(parent_b.species_id)]:return false
		if int(egg.generation)!=mini(20,maxi(int(parent_a.generation),int(parent_b.generation))+1):return false
		if float(parent_a.breeding_ready_at)<float(egg.started_at)+NurseryCatalog.BREED_RECOVERY_MS or float(parent_b.breeding_ready_at)<float(egg.started_at)+NurseryCatalog.BREED_RECOVERY_MS:return false
		if WorldCreatureRegistry.diet(str(records[egg.parent_a].species_id))!=WorldCreatureRegistry.diet(str(records[egg.parent_b].species_id)):return false
		if not relation.relative_reason(str(egg.parent_a),str(egg.parent_b)).is_empty():return false
		var genes:Variant=egg.get("genes");var mutations:Variant=egg.get("inherited_mutations")
		if not genes is Array or genes.size()!=2 or not mutations is Array or mutations.size()>1:return false
		for gene in genes:
			if gene not in NurseryCatalog.gene_ids():return false
		for mutation_id in mutations:
			if not NurseryCatalog.valid_mutation_for(str(mutation_id),WorldCreatureRegistry.diet(str(egg.species_id)),true):return false
		if not MissionLodgeState.integer(egg.generation,1,20) or int(egg.terms_version)!=1:return false
		if not MissionLodgeState.timestamp(egg.started_at) or not MissionLodgeState.timestamp(egg.ready_at):return false
		var duration:=float(egg.ready_at)-float(egg.started_at)
		if duration<NurseryCatalog.MIN_INCUBATION_MS or duration>NurseryCatalog.BASE_INCUBATION_MS:return false
		egg_ids.append(egg_id);child_ids.append(child_id)
	return true

static func _read_nursery(path:String)->Dictionary:
	var f:=FileAccess.open(path,FileAccess.READ)
	if f==null:return {}
	if f.get_length()>NURSERY_MAX_SAVE_BYTES:f.close();return {}
	var json:=JSON.new();var error:=json.parse(f.get_as_text());f.close()
	if error!=OK or not json.data is Dictionary:return {}
	return json.data if valid(json.data) else {}

func load_save(path:String=NURSERY_PATH)->Dictionary:
	recovered_backup=false;migrated_legacy=false;last_error=""
	var data:=_read_nursery(path)
	if not data.is_empty():return data
	if FileAccess.file_exists(path):
		data=_read_nursery(path+".bak");recovered_backup=not data.is_empty()
		if not data.is_empty():return data
		last_error="M23 save and backup are invalid; no progress was overwritten.";return {}
	data=_read_nursery(path+".bak")
	if not data.is_empty():recovered_backup=true;return data
	var source:=CompanionPartySave.new().load_save(CompanionPartySave.PARTY_PATH)
	if source.is_empty():last_error="No valid M22 or earlier source save found; no progress was overwritten.";return {}
	data=migrate_m22(source);migrated_legacy=not data.is_empty()
	if data.is_empty():last_error="M22 migration rejected; source save remains unchanged."
	return data

func write_save(data:Dictionary,path:String=NURSERY_PATH)->bool:
	last_error=""
	if not valid(data):last_error="Invalid M23 save rejected.";return false
	var temp:=path+".tmp";var f:=FileAccess.open(temp,FileAccess.WRITE)
	if f==null:last_error="Cannot write M23 save.";return false
	f.store_string(JSON.stringify(data,"",true,true));f.flush();var err:=f.get_error();f.close()
	if err!=OK or _read_nursery(temp).is_empty():last_error="M23 save verification failed; previous save retained.";return false
	if FileAccess.file_exists(path) and DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:
		last_error="Cannot preserve M23 backup.";return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp),ProjectSettings.globalize_path(path))!=OK:
		last_error="Cannot replace M23 save; previous save retained.";return false
	return true
