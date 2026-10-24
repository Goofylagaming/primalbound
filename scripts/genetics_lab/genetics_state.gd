class_name GeneticsState
extends NurseryState

const GENETICS_KEYS:=["dna","dna_claims","forged_species"]
var genetics:Dictionary={"dna":{},"dna_claims":[],"forged_species":[]}

func _init()->void:
	super()
	_reset_genetics()

func _reset_genetics()->void:
	var dna:Dictionary={}
	for id in GeneticsCatalog.dna_ids():dna[id]=0
	genetics={"dna":dna,"dna_claims":[],"forged_species":[]}

func _hybrid_id(id:String)->String:
	var hybrid:=GeneticsCatalog.hybrid(id)
	if hybrid.is_empty():hybrid=GeneticsCatalog.hybrid_for_boss(id)
	return str(hybrid.get("id",""))

func dna_count(id:String)->int:
	var key:=_hybrid_id(id)
	return int(genetics.get("dna",{}).get(key,0)) if not key.is_empty() else 0

func dna_claimed(id:String)->bool:
	var key:=_hybrid_id(id)
	return not key.is_empty() and ("mutant-firstclear:"+key) in genetics.dna_claims

func owns_hybrid_species(species_id:String)->bool:
	return species_id in genetics.forged_species

func forge_quote(id:String)->Dictionary:
	var hybrid:=GeneticsCatalog.hybrid(id)
	if hybrid.is_empty():return _genetics_error("Unknown hybrid blueprint.")
	var cost:=GeneticsCatalog.hybrid_cost(str(hybrid.id));var issues:Array[String]=[]
	if frontier<int(hybrid.stage):issues.append("Clear campaign stage %d first."%int(hybrid.stage))
	if owns_hybrid_species(str(hybrid.species_id)):issues.append("This hybrid species is already in your roster.")
	if dna_count(str(hybrid.id))<int(cost.dna):issues.append("Recover DNA from the corresponding Mutant Guardian.")
	if wallet_count("mutation_shards")<int(cost.mutation_shards):issues.append("Need %d Mutation Shards."%int(cost.mutation_shards))
	if wallet_count("bones")<int(cost.bones):issues.append("Need %d Bones."%int(cost.bones))
	var creature_ids:Array=[]
	for creature_id in creatures:creature_ids.append(str(creature_id))
	creature_ids.sort()
	var terms:Dictionary={"hybrid":hybrid,"cost":cost,"frontier":frontier,"owned":genetics.forged_species.duplicate(true),"dna":genetics.dna.duplicate(true),"wallet":creature_wallet.duplicate(true),"creature_ids":creature_ids,"next_identity":"allocated-after-token-revalidation"}
	return {"ok":issues.is_empty(),"reason":issues[0] if not issues.is_empty() else "","issues":issues,"token":JSON.stringify(terms).sha256_text(),"hybrid":hybrid,"cost":cost}

func forge_hybrid(id:String,expected_token:String)->Dictionary:
	var quote:=forge_quote(id)
	if not quote.ok:return _genetics_error(str(quote.reason))
	if expected_token.is_empty() or expected_token!=quote.token:return _genetics_error("Forge review changed. Review the blueprint and costs again.")
	var hybrid:Dictionary=quote.hybrid;var cost:Dictionary=quote.cost
	# Secure identity allocation follows quote validation, so stale reviews consume no IDs or resources.
	var child_id:=_new_uuid_id("hybrid-")
	if not CreatureRecordNormalizer.valid_creature_id(child_id) or creatures.has(child_id):return _genetics_error("Could not reserve a secure hybrid identity. No progress changed.")
	var before:=snapshot()
	var key:=str(hybrid.id)
	if not genetics.dna.has(key) or int(genetics.dna[key])<int(cost.dna) or wallet_count("mutation_shards")<int(cost.mutation_shards) or wallet_count("bones")<int(cost.bones):return _genetics_error("Forge resources changed. Review the blueprint again.")
	genetics.dna[key]=int(genetics.dna[key])-int(cost.dna)
	creature_wallet.mutation_shards=int(creature_wallet.mutation_shards)-int(cost.mutation_shards)
	creature_wallet.bones=int(creature_wallet.bones)-int(cost.bones)
	var record:=CreatureRecordNormalizer.fresh_record(child_id,str(hybrid.species_id),str(hybrid.name),"hybrid")
	record.growth=25;record.health=int(hybrid.health);record.max_health=int(hybrid.health);record.recovery_from_health=record.health;record.recovery_target_health=record.health
	creatures[child_id]=record;genetics.forged_species.append(str(hybrid.species_id));_sync_legacy_mirrors()
	if not _genetics_save_valid():restore(before);return _genetics_error("Forge result failed save validation; no resources were spent.")
	changed.emit()
	return {"ok":true,"reason":"%s has joined your Sanctuary roster."%str(hybrid.name),"creature":record.duplicate(true),"species_id":str(hybrid.species_id)}

func _genetics_save_valid()->bool:
	# Save validators intentionally validate the complete world envelope, not a
	# state-only fragment. Keep the in-memory forge check aligned with the real
	# M24 save shape so a valid recruit is not rolled back after costing.
	return GeneticsSave.valid({"version":GeneticsSave.GENETICS_VERSION,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":snapshot()})

func _genetics_error(reason:String)->Dictionary:return {"ok":false,"reason":reason}

func snapshot()->Dictionary:
	var data:=super.snapshot();data.genetics=genetics.duplicate(true);return data

func restore(data:Dictionary)->void:
	super.restore(data)
	_reset_genetics()
	var raw:Variant=data.get("genetics",{})
	if not raw is Dictionary:return
	var dna:Variant=raw.get("dna",{})
	if dna is Dictionary:
		for id in GeneticsCatalog.dna_ids():
			if MissionLodgeState.integer(dna.get(id,0),0,GeneticsCatalog.DNA_CAP):genetics.dna[id]=int(dna.get(id,0))
	var claims:Variant=raw.get("dna_claims",[])
	if claims is Array and claims.size()<=GeneticsCatalog.HYBRIDS.size():genetics.dna_claims=claims.duplicate(true)
	var forged:Variant=raw.get("forged_species",[])
	if forged is Array and forged.size()<=GeneticsCatalog.HYBRIDS.size():genetics.forged_species=forged.duplicate(true)

