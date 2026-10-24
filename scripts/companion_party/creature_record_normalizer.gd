class_name CreatureRecordNormalizer
extends RefCounted

const EQUIPMENT_SLOTS := ["fang", "carapace", "talisman"]

static func valid_creature_id(id:String)->bool:
	if id in ["ember","cinder","tide"]:return true
	var prefix:="bred-" if id.begins_with("bred-") else "hybrid-" if id.begins_with("hybrid-") else ""
	if prefix.is_empty():return false
	var suffix:=id.substr(prefix.length())
	if suffix.is_empty() or suffix.length()>64:return false
	for i in suffix.length():
		var code:=suffix.unicode_at(i)
		if not ((code>=48 and code<=57) or (code>=97 and code<=102) or code==45):return false
	return true

static func fresh_record(id:String, species_id:String, display_name:String="", origin:String="bred") -> Dictionary:
	var health:=roundi(WorldCreatureRegistry.base_health(species_id))
	if display_name.is_empty():display_name=str(WorldCreatureRegistry.profile(species_id).get("name",id))
	return {"id":id,"species_id":species_id,"display_name":display_name,"origin":origin,
		"legacy_companion_id":"","bond_xp":0,"growth":1,"prime":false,"genes":[],"mutations":[],
		"parents":[],"generation":0,"hatched_at":0,"health":health,"max_health":health,
		"breeding_ready_at":0,"recovering_until":0,"recovery_started_at":0,"recovery_from_health":health,
		"recovery_target_health":health,"equipment":{"fang":"","carapace":"","talisman":""}}

static func normalize_record(value:Variant, fallback_id:String="", allowed_gene_ids:Array=[], allowed_mutation_ids:Array=[]) -> Dictionary:
	if not value is Dictionary: return {}
	var id:=str(value.get("id",fallback_id));var species:=str(value.get("species_id",""))
	if id.length()>96 or not valid_creature_id(id) or not WorldCreatureRegistry.valid_species(species): return {}
	var profile:=WorldCreatureRegistry.profile(species)
	var out:=fresh_record(id,species,str(value.get("display_name",profile.get("name",id))),str(value.get("origin","bred")))
	if out.display_name.is_empty() or out.display_name.length()>48 or out.origin not in ["legacy","bred","hybrid"]: return {}
	out.legacy_companion_id=str(value.get("legacy_companion_id",""))
	if not out.legacy_companion_id.is_empty() and not WorldCreatureRegistry.LEGACY.has(out.legacy_companion_id):return {}
	if not MissionLodgeState.integer(value.get("bond_xp",0),0,100000) or not MissionLodgeState.integer(value.get("growth",1),1,100):return {}
	out.bond_xp=int(value.get("bond_xp",0));out.growth=int(value.get("growth",1))
	out.prime=bool(value.get("prime",false))
	for key in ["genes","mutations","parents"]:
		var data:Variant=value.get(key,[])
		var limit:=2 if key=="genes" and not allowed_gene_ids.is_empty() else 3 if key=="mutations" and not allowed_mutation_ids.is_empty() else 32
		if not data is Array or data.size()>limit:return {}
		for entry in data:
			if not entry is String or entry.length()>96:return {}
			if key=="parents" and not valid_creature_id(str(entry)):return {}
			if key=="genes" and not allowed_gene_ids.is_empty() and entry not in allowed_gene_ids:return {}
			if key=="mutations" and not allowed_mutation_ids.is_empty() and entry not in allowed_mutation_ids:return {}
		# The M22 path drops genetics unless a later schema supplies its verified catalogs.
		out[key]=data.duplicate(true) if key=="parents" or (key=="genes" and not allowed_gene_ids.is_empty()) or (key=="mutations" and not allowed_mutation_ids.is_empty()) else []
	var bounds:Dictionary={"generation":[0,100],"hatched_at":[0,int(MissionLodgeState.MAX_TIME)],
		"max_health":[1,100000],"health":[0,100000],"breeding_ready_at":[0,int(MissionLodgeState.MAX_TIME)],
		"recovering_until":[0,int(MissionLodgeState.MAX_TIME)],"recovery_started_at":[0,int(MissionLodgeState.MAX_TIME)],
		"recovery_from_health":[0,100000],"recovery_target_health":[1,100000]}
	for key in bounds:
		if value.has(key) and not MissionLodgeState.integer(value[key],bounds[key][0],bounds[key][1]):return {}
	out.generation=clampi(int(value.get("generation",0)),0,100)
	out.hatched_at=clampi(int(value.get("hatched_at",0)),0,int(MissionLodgeState.MAX_TIME))
	out.max_health=clampi(int(value.get("max_health",profile.get("health",100))),1,100000)
	out.health=clampi(int(value.get("health",out.max_health)),0,out.max_health)
	out.breeding_ready_at=clampi(int(value.get("breeding_ready_at",0)),0,int(MissionLodgeState.MAX_TIME))
	out.recovering_until=clampi(int(value.get("recovering_until",0)),0,int(MissionLodgeState.MAX_TIME))
	out.recovery_started_at=clampi(int(value.get("recovery_started_at",0)),0,int(MissionLodgeState.MAX_TIME))
	out.recovery_from_health=clampi(int(value.get("recovery_from_health",out.health)),0,out.max_health)
	out.recovery_target_health=clampi(int(value.get("recovery_target_health",out.max_health)),1,out.max_health)
	var equipment:Variant=value.get("equipment",{})
	if not equipment is Dictionary:return {}
	for slot in EQUIPMENT_SLOTS:
		var uid:=str(equipment.get(slot,""))
		if uid.length()>96:return {}
		out.equipment[slot]=uid
	return out

static func normalize_records(value:Variant, allowed_gene_ids:Array=[], allowed_mutation_ids:Array=[]) -> Dictionary:
	if not value is Dictionary or value.size()>300:return {}
	var out:Dictionary={}
	for key in value:
		if not key is String:return {}
		var record:=normalize_record(value[key],key,allowed_gene_ids,allowed_mutation_ids)
		if record.is_empty() or record.id!=key:return {}
		out[key]=record
	return out
