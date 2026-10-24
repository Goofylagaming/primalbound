class_name CompanionPartySave
extends MissionLodgeSave

const PARTY_PATH:="user://m22_progress.json"
const PARTY_VERSION:=220
const PARTY_MAX_SAVE_BYTES:=15728640

static func _base_m21_valid(data:Variant)->bool:
	if not data is Dictionary or not data.get("state") is Dictionary:return false
	var base:Dictionary=data.duplicate(true);base.version=MissionLodgeSave.LODGE_VERSION
	for key in ["creatures","active_party","party_presets","companion_gear","stamina"]:base.state.erase(key)
	# M22+ mirrors include every owned creature ID. The older M21 validator only
	# understands the three legacy companions, so validate this compatibility
	# projection without discarding the authoritative M22+ creature records.
	var legacy_ids:Array=[];var legacy_xp:Dictionary={}
	for id in base.state.get("unlocked_companions",[]):
		if id in ["ember","cinder","tide"]:
			legacy_ids.append(str(id));legacy_xp[str(id)]=int(base.state.get("companion_xp",{}).get(id,0))
	legacy_ids.sort();base.state.unlocked_companions=legacy_ids;base.state.companion_xp=legacy_xp
	return MissionLodgeSave.valid(base)

static func migrate_m21(data:Dictionary)->Dictionary:
	if not _base_m21_valid(data):return {}
	var out:=data.duplicate(true);out.version=PARTY_VERSION
	var legacy:Array=out.state.get("unlocked_companions",[])
	out.state.creatures=CompanionPartyState.legacy_records(legacy,out.state.get("companion_xp",{}))
	var lead:=str(out.state.get("active_companion","ember"))
	out.state.active_party=[lead] if out.state.creatures.has(lead) else []
	out.state.party_presets=[]
	out.state.companion_gear={"next_uid":1,"items":{}}
	out.state.stamina={"value":CompanionPartyState.STAMINA_CAP,"updated_at":0.0}
	var ids:Array[String]=[]
	for id in out.state.creatures:ids.append(str(id))
	ids.sort();out.state.unlocked_companions=ids
	return out if valid(out) else {}

static func valid(data:Variant)->bool:
	if not data is Dictionary or data.get("version")!=PARTY_VERSION or not data.get("state") is Dictionary:return false
	if not _base_m21_valid(data):return false
	var s:Dictionary=data.state
	var records:=CreatureRecordNormalizer.normalize_records(s.get("creatures",{}))
	if records.is_empty() or records.size()>300 or not MissionLodgeState.same(records,s.creatures):return false
	var expected_ids:Array=[]
	for id in records:
		var r:Dictionary=records[id]
		expected_ids.append(str(id))
		if r.legacy_companion_id.is_empty():
			if id in ["ember","cinder","tide"]:return false
		else:
			if id!=r.legacy_companion_id or r.species_id!=WorldCreatureRegistry.legacy_species(id):return false
	expected_ids.sort()
	if expected_ids!=s.unlocked_companions:return false
	for id in records:
		if int(s.companion_xp.get(id,-1))!=int(records[id].bond_xp):return false
	var party:Variant=s.get("active_party")
	if not party is Array or party.is_empty() or party.size()>CompanionPartyState.MAX_PARTY:return false
	var seen:Array=[]
	for id in party:
		if not id is String or not records.has(id) or id in seen:return false
		seen.append(id)
	if str(s.get("active_companion",""))!=str(party[0]):return false
	var presets:Variant=s.get("party_presets")
	if not presets is Array or presets.size()>CompanionPartyState.MAX_PRESETS:return false
	var names:Array=[]
	for i in presets.size():
		var preset:Variant=presets[i]
		if preset is Dictionary and preset.is_empty():continue
		if not preset is Dictionary or int(preset.get("slot",-1))!=i:return false
		var name:=str(preset.get("name",""));var members:Variant=preset.get("members")
		if name.is_empty() or name.length()>32 or name in names or not members is Array or members.is_empty() or members.size()>3:return false
		names.append(name);seen=[]
		for id in members:
			if not id is String or not records.has(id) or id in seen:return false
			seen.append(id)
	var gear:Variant=s.get("companion_gear")
	if not gear is Dictionary or gear.size()!=2 or not gear.get("items") is Dictionary or gear.items.size()>CompanionPartyState.GEAR_CAPACITY:return false
	if not MissionLodgeState.integer(gear.get("next_uid"),1,MissionLodgeState.MAX_COUNT):return false
	var item_seen:Array=[];var max_uid:=0
	for uid in gear.items:
		if not uid is String or uid in item_seen:return false
		item_seen.append(uid)
		var parsed:=str(uid).trim_prefix("cg-")
		if parsed==str(uid) or not parsed.is_valid_int() or int(parsed)<1:return false
		max_uid=maxi(max_uid,int(parsed))
		var item:Variant=gear.items[uid]
		if not item is Dictionary or item.size()!=6:return false
		var template:=CompanionGearCatalog.template(str(item.get("template_id","")))
		if template.is_empty() or int(item.get("tier",0))!=int(template.tier) or str(item.get("slot",""))!=str(template.slot):return false
		var required_frontier:int=int(template.tier)*1000+1 if str(template.get("set_id","" )).is_empty() else (int(template.tier)-1)*1000+1
		if int(s.get("frontier",1))<required_frontier:return false
		if str(item.get("set_id",""))!=str(template.get("set_id","")) or not item.get("locked") is bool:return false
		var equipped_by:=str(item.get("equipped_by",""))
		if not equipped_by.is_empty() and not records.has(equipped_by):return false
		if not equipped_by.is_empty():
			var slot:=str(item.slot)
			if str(records[equipped_by].equipment.get(slot,""))!=uid:return false
	if int(gear.next_uid)<=max_uid:return false
	var stamina:Variant=s.get("stamina")
	if not stamina is Dictionary or stamina.size()!=2 or not MissionLodgeState.integer(stamina.get("value",null),0,CompanionPartyState.STAMINA_CAP) or not MissionLodgeState.timestamp(stamina.get("updated_at",null)):return false
	for id in records:
		for slot in CompanionGearCatalog.SLOTS:
			var uid:=str(records[id].equipment.get(slot,""))
			if uid.is_empty():continue
			if not gear.items.has(uid) or str(gear.items[uid].slot)!=slot or str(gear.items[uid].equipped_by)!=id:return false
	return true

static func _drop_unverified_genetics(data:Dictionary)->Dictionary:
	var cleaned:=data.duplicate(true)
	var records:=CreatureRecordNormalizer.normalize_records(cleaned.get("state",{}).get("creatures",{}))
	if records.is_empty():return {}
	cleaned.state.creatures=records
	return cleaned

static func _read_party(path:String)->Dictionary:
	var f:=FileAccess.open(path,FileAccess.READ)
	if f==null:return {}
	if f.get_length()>PARTY_MAX_SAVE_BYTES:f.close();return {}
	var json:=JSON.new();var error:=json.parse(f.get_as_text());f.close()
	if error!=OK or not json.data is Dictionary:return {}
	var cleaned:=_drop_unverified_genetics(json.data)
	if cleaned.is_empty() or not valid(cleaned):return {}
	return cleaned

func load_save(path:String=PARTY_PATH)->Dictionary:
	recovered_backup=false;migrated_legacy=false;last_error=""
	var data:=_read_party(path)
	if not data.is_empty():return data
	if FileAccess.file_exists(path):
		data=_read_party(path+".bak");recovered_backup=not data.is_empty()
		if not data.is_empty():return data
		last_error="M22 save and backup are invalid; no progress was overwritten.";return {}
	data=_read_party(path+".bak")
	if not data.is_empty():recovered_backup=true;return data
	var m21:=MissionLodgeSave.new().load_save(MissionLodgeSave.LODGE_PATH)
	if m21.is_empty():
		var m20:=WorldResourcesSave.new().load_save(WorldResourcesSave.RESOURCES_PATH)
		if not m20.is_empty():m21=MissionLodgeSave.migrate_m20_2(m20)
	if m21.is_empty():
		var f:=FileAccess.open("user://m21_progress.json",FileAccess.READ)
		if f!=null and f.get_length()<=MissionLodgeSave.LODGE_MAX_SAVE_BYTES:
			var json:=JSON.new();var err:=json.parse(f.get_as_text());f.close()
			if err==OK and json.data is Dictionary:m21=MissionLodgeSave.migrate_schema_210(json.data)
	if m21.is_empty():last_error="No valid M21 or schema-202 source save found; no progress was overwritten.";return {}
	data=migrate_m21(m21);migrated_legacy=not data.is_empty()
	if data.is_empty():last_error="M21 migration rejected; source save remains unchanged."
	return data

func write_save(data:Dictionary,path:String=PARTY_PATH)->bool:
	last_error=""
	if not valid(data):last_error="Invalid M22 save rejected.";return false
	var temp:=path+".tmp";var f:=FileAccess.open(temp,FileAccess.WRITE)
	if f==null:last_error="Cannot write M22 save.";return false
	f.store_string(JSON.stringify(data,"",true,true));f.flush();var err:=f.get_error();f.close()
	if err!=OK or _read_party(temp).is_empty():last_error="M22 save verification failed; previous save retained.";return false
	if FileAccess.file_exists(path):
		if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak"))!=OK:
			last_error="Cannot preserve M22 backup.";return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp),ProjectSettings.globalize_path(path))!=OK:
		last_error="Cannot replace M22 save; previous save retained.";return false
	return true
