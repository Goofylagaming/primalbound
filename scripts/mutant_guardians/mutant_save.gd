class_name MutantSave
extends GeneticsSave

const MUTANT_PATH:="user://m25_progress.json"
const MUTANT_VERSION:=250
const RESEARCH_KEYS:=["seen","fought","defeated","dna_recovered","victories","set_sources_discovered"]

static func migrate_m24(data:Dictionary)->Dictionary:
	if not GeneticsSave.valid(data):return {}
	var out:=data.duplicate(true);out.version=MUTANT_VERSION
	var dna:Dictionary={}
	for id in GeneticsCatalog.dna_ids():dna[id]=0
	out.state.genetics.dna=dna;out.state.genetics.dna_claims=[]
	out.state.mutant_rewards={"mutant_victories":{},"first_clear_claimed":[]}
	out.state.mutant_research={}
	for p in MutantCatalog.all_profiles():out.state.mutant_research[str(p.id)]={"seen":false,"fought":false,"defeated":false,"dna_recovered":false,"victories":0,"set_sources_discovered":[]}
	return out if valid(out) else {}

static func _base_m24_valid(data:Dictionary)->bool:
	var base:=data.duplicate(true);base.version=GeneticsSave.GENETICS_VERSION
	if not base.get("state") is Dictionary:return false
	base.state.erase("mutant_rewards");base.state.erase("mutant_research")
	return GeneticsSave.valid(base)

static func valid(data:Variant)->bool:
	if not data is Dictionary or data.get("version")!=MUTANT_VERSION or not data.get("state") is Dictionary or not _base_m24_valid(data):return false
	var s:Dictionary=data.state;var raw:Variant=s.get("mutant_rewards")
	if not raw is Dictionary or raw.size()!=MutantState.REWARD_KEYS.size():return false
	for key in MutantState.REWARD_KEYS:
		if not raw.has(key):return false
	var wins:Variant=raw.mutant_victories;var claims:Variant=raw.first_clear_claimed
	if not wins is Dictionary or wins.size()>1000000 or not claims is Array or claims.size()>MutantCatalog.BOSS_IDS.size():return false
	var piece_seen:Array=[]
	for token in wins:
		var record:Variant=wins[token]
		if not token is String or str(token).is_empty() or not record is Dictionary or record.size()!=4:return false
		if str(record.get("boss_id","")) not in MutantCatalog.BOSS_IDS or not MissionLodgeState.integer(record.get("tier",null),2,10):return false
		if not record.get("set_piece") is String or not str(record.set_piece).begins_with("cg-") or record.set_piece in piece_seen or not MissionLodgeState.timestamp(record.get("at",null)):return false
		piece_seen.append(str(record.set_piece))
	var seen:Array=[]
	for id in claims:
		if not id is String or id not in MutantCatalog.BOSS_IDS or id in seen:return false
		seen.append(id)
	var research:Variant=s.get("mutant_research")
	if not research is Dictionary or research.size()!=MutantCatalog.BOSS_IDS.size():return false
	for id in MutantCatalog.BOSS_IDS:
		var entry:Variant=research.get(id)
		if not entry is Dictionary or entry.size()!=RESEARCH_KEYS.size():return false
		for key in ["seen","fought","defeated","dna_recovered"]:
			if not entry.get(key) is bool:return false
		if not MissionLodgeState.integer(entry.get("victories",null),0,1000000):return false
		var sources:Variant=entry.get("set_sources_discovered")
		if not sources is Array:return false
		var source_seen:Array=[]
		for set_id in sources:
			if set_id not in MutantCatalog.sets_for_boss(id) or set_id in source_seen:return false
			source_seen.append(set_id)
		if bool(entry.fought) and not bool(entry.seen):return false
		if int(entry.victories)>0 and (not bool(entry.fought) or not bool(entry.defeated)):return false
		if bool(entry.defeated)!=(int(entry.victories)>0):return false
		if bool(entry.dna_recovered)!=(id in claims):return false
	for id in claims:
		if not GeneticsCatalog.hybrid_for_boss(str(id)).size():return false
	var dna_claims:Array=[]
	for id in MutantCatalog.BOSS_IDS:
		if id in claims:
			var hybrid:=GeneticsCatalog.hybrid_for_boss(str(id));dna_claims.append("mutant-firstclear:"+str(hybrid.id))
	dna_claims.sort()
	var saved_dna:Array=s.genetics.get("dna_claims",[]).duplicate(true);saved_dna.sort()
	if dna_claims!=saved_dna:return false
	for id in wins:
		var record:Dictionary=wins[id];var gear:Dictionary=s.companion_gear
		var item:Dictionary=gear.items.get(str(record.set_piece),{})
		if item.is_empty() or str(item.get("set_id","")) not in MutantCatalog.sets_for_boss(str(record.boss_id)) or int(item.get("tier",0))!=int(record.tier):return false
	for boss_id in MutantCatalog.BOSS_IDS:
		var win_count:=0;var sources_from_wins:Array=[]
		for token in wins:
			var win:Dictionary=wins[token]
			if str(win.boss_id)!=str(boss_id):continue
			win_count+=1
			var piece:Dictionary=s.companion_gear.items[str(win.set_piece)]
			if str(piece.set_id) not in sources_from_wins:sources_from_wins.append(str(piece.set_id))
		var entry:Dictionary=research[boss_id]
		if int(entry.victories)!=win_count or not MissionLodgeState.same(entry.set_sources_discovered,sources_from_wins):return false
	return true

static func _read_m25(path:String)->Dictionary:
	var f:=FileAccess.open(path,FileAccess.READ)
	if f==null:return {}
	if f.get_length()>GeneticsSave.NURSERY_MAX_SAVE_BYTES:f.close();return {}
	var json:=JSON.new();var err:=json.parse(f.get_as_text());f.close()
	return json.data if err==OK and valid(json.data) else {}

func load_save(path:String=MUTANT_PATH)->Dictionary:
	recovered_backup=false;migrated_legacy=false;last_error=""
	var data:=_read_m25(path)
	if not data.is_empty():return data
	if FileAccess.file_exists(path):
		data=_read_m25(path+".bak");recovered_backup=not data.is_empty()
		if not data.is_empty():return data
		last_error="M25 save and backup are invalid; no progress was overwritten.";return {}
	data=_read_m25(path+".bak")
	if not data.is_empty():recovered_backup=true;return data
	var source:=GeneticsSave.new().load_save(GeneticsSave.GENETICS_PATH)
	if source.is_empty():last_error="No valid M24 or earlier source save found; no progress was overwritten.";return {}
	data=migrate_m24(source);migrated_legacy=not data.is_empty()
	if data.is_empty():last_error="M24 migration rejected; source save remains unchanged."
	return data

func write_save(data:Dictionary,path:String=MUTANT_PATH)->bool:
	last_error=""
	if not valid(data):last_error="Invalid M25 save rejected.";return false
	var temp:=path+".tmp";var f:=FileAccess.open(temp,FileAccess.WRITE)
	if f==null:last_error="Cannot write M25 save.";return false
	f.store_string(JSON.stringify(data,"",true,true));f.flush();var err:=f.get_error();f.close()
	if err!=OK or _read_m25(temp).is_empty():last_error="M25 save verification failed; previous save retained.";return false
	if FileAccess.file_exists(path) and DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:last_error="Cannot preserve M25 backup.";return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp),ProjectSettings.globalize_path(path))!=OK:last_error="Cannot replace M25 save; previous save retained.";return false
	return true

