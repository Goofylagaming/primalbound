class_name NurseryState
extends CompanionPartyState

const MAX_EGGS:=NurseryCatalog.EGG_CAP
const MAX_OFFSPRING:=NurseryCatalog.OFFSPRING_CAP
const MAX_FAVOURITES:=NurseryCatalog.FAVOURITE_CAP

var nursery:Dictionary={"level":0,"eggs":[],"favourites":[],"total_hatched":0}

func creature_gene_ids()->Array:return NurseryCatalog.gene_ids()
func creature_mutation_ids()->Array:return NurseryCatalog.mutation_ids()

func level(skill:String)->int:
	if skill=="Foraging":return mini(30,1+int(xp.get(skill,0))/50)
	return super.level(skill)

func availability_reason(id:String,purpose:String="party",now:float=-1)->String:
	var base:=super.availability_reason(id,purpose,now)
	if not base.is_empty():return base
	if purpose in ["breeding","mission","party","mount"]:
		var until:=float(creatures[id].get("breeding_ready_at",0))
		var time:=effective_now(now)
		if until>time:return "Resting after breeding for %.0f more minutes."%ceil((until-time)/60000.0)
	return ""

func mission_crew_reason(id:String,now:float=-1)->String:
	if not creatures.has(id):return "Recruit this creature first."
	if id in active_party:return "Travelling in your active party. Choose a reserve creature."
	if WorldCreatureRegistry.mission_tags(str(creatures[id].species_id)).is_empty():return "This creature has no verified Expedition role tags yet."
	return availability_reason(id,"mission",now)

func egg_records()->Array:
	return (nursery.get("eggs",[]) as Array).duplicate(true)

func nursery_level()->int:return clampi(int(nursery.get("level",0)),0,NurseryCatalog.FACILITY_MAX_LEVEL)

func egg_capacity()->int:return NurseryCatalog.EGG_CAP

func offspring_count()->int:
	var total:=0
	for id in creatures:
		if str(creatures[id].get("origin",""))=="bred":total+=1
	return total

func material_count(item:String)->int:
	return maxi(0,count(item))+maxi(0,int(shared_stockpile.get(item,0)))

func _consume_material(item:String,amount:int)->bool:
	if amount<0 or material_count(item)<amount:return false
	var from_stock:=mini(amount,maxi(0,int(shared_stockpile.get(item,0))))
	if from_stock>0:shared_stockpile[item]=int(shared_stockpile[item])-from_stock
	var from_pack:=amount-from_stock
	if from_pack>0:inventory[item]=count(item)-from_pack
	if int(shared_stockpile.get(item,0))==0:shared_stockpile.erase(item)
	if count(item)==0:inventory.erase(item)
	return true

func _put_material_back(item:String,amount:int)->void:
	if amount<=0:return
	shared_stockpile[item]=int(shared_stockpile.get(item,0))+amount

func _close_relative_reason(a:String,b:String)->String:
	if a==b:return "Choose two different creatures."
	var ancestors_a:=_ancestors(a,2);var ancestors_b:=_ancestors(b,2)
	if b in ancestors_a or a in ancestors_b:return "Parents, children, grandparents and grandchildren cannot breed together."
	var parents_a:=_parent_ids(a);var parents_b:=_parent_ids(b)
	for id in parents_a:
		if id in parents_b:return "Siblings cannot breed together."
	return ""

func _parent_ids(id:String)->Array:
	var record:Dictionary=creatures.get(id,{})
	var parents:Variant=record.get("parents",[])
	return parents.duplicate(true) if parents is Array else []

func _ancestors(id:String,depth:int)->Array:
	var out:Array=[];var frontier:=_parent_ids(id)
	for _level in depth:
		var next:Array=[]
		for parent in frontier:
			if parent in out:continue
			out.append(parent);next.append_array(_parent_ids(str(parent)))
		frontier=next
	return out

func relative_reason(a:String,b:String)->String:return _close_relative_reason(a,b)

func _gene_outcomes(a:Dictionary,b:Dictionary)->Array:
	var pool_a:=NurseryCatalog.parent_gene_pool(a);var pool_b:=NurseryCatalog.parent_gene_pool(b)
	var outcomes:Dictionary={}
	for gene_a in pool_a:
		for gene_b in pool_b:
			var genes:=[str(gene_a),str(gene_b)];var key:="%s|%s"%[genes[0],genes[1]]
			var chance:=1.0/float(pool_a.size()*pool_b.size())
			if outcomes.has(key):outcomes[key].chance=float(outcomes[key].chance)+chance
			else:
				var bonuses:=NurseryCatalog.gene_multiplier(genes)
				outcomes[key]={"genes":genes,"chance":chance,"attack_bonus":roundi((float(bonuses.attack)-1.0)*1000.0)/10.0,"health_bonus":roundi((float(bonuses.health)-1.0)*1000.0)/10.0}
	var result:Array=outcomes.values();result.sort_custom(func(x,y):return str(x.genes)<str(y.genes));return result

func _mutation_outcomes(a:Dictionary,b:Dictionary)->Dictionary:
	var pool:Array=[]
	for id in a.get("mutations",[]):
		if NurseryCatalog.valid_mutation_for(str(id),WorldCreatureRegistry.diet(str(a.species_id)),bool(a.get("prime",false))):pool.append(str(id))
	for id in b.get("mutations",[]):
		if NurseryCatalog.valid_mutation_for(str(id),WorldCreatureRegistry.diet(str(b.species_id)),bool(b.get("prime",false))):pool.append(str(id))
	var counts:Dictionary={}
	for id in pool:counts[id]=int(counts.get(id,0))+1
	var outcomes:Array=[]
	for id in counts:
		outcomes.append({"id":str(id),"chance":NurseryCatalog.MUTATION_CHANCE*float(counts[id])/float(pool.size())})
	outcomes.sort_custom(func(x,y):return str(x.id)<str(y.id))
	return {"pool":pool,"outcomes":outcomes,"no_mutation_chance":1.0 if pool.is_empty() else 1.0-NurseryCatalog.MUTATION_CHANCE}

func breeding_plan(parent_a:String,parent_b:String,now:float=-1)->Dictionary:
	var issues:Array[String]=[]
	if not creatures.has(parent_a) or not creatures.has(parent_b) or parent_a==parent_b:return {"ok":false,"reason":"Choose two different owned creatures."}
	var a:Dictionary=creatures[parent_a];var b:Dictionary=creatures[parent_b]
	if str(a.origin)=="hybrid" or str(b.origin)=="hybrid" or str(a.species_id).begins_with("hybrid-") or str(b.species_id).begins_with("hybrid-"):
		return {"ok":false,"reason":"Hybrids cannot enter ordinary Nursery breeding yet."}
	var diet_a:=WorldCreatureRegistry.diet(str(a.species_id));var diet_b:=WorldCreatureRegistry.diet(str(b.species_id))
	if diet_a!=diet_b:return {"ok":false,"reason":"Parents must share the same diet."}
	if int(a.growth)<NurseryCatalog.BREED_GROWTH or int(b.growth)<NurseryCatalog.BREED_GROWTH:issues.append("Both parents need at least 25% growth.")
	if maxi(int(a.get("generation",0)),int(b.get("generation",0)))>=100:issues.append("Generation 100 creatures cannot breed further.")
	if egg_capacity()-nursery.eggs.size()<=0:issues.append("Nursery is full (%d eggs maximum)."%egg_capacity())
	if offspring_count()+nursery.eggs.size()>=NurseryCatalog.OFFSPRING_CAP:issues.append("Nursery is full (20 offspring maximum).")
	var kin_reason:=_close_relative_reason(parent_a,parent_b)
	if not kin_reason.is_empty():issues.append(kin_reason)
	for id in [parent_a,parent_b]:
		var reason:=availability_reason(str(id),"breeding",now)
		if not reason.is_empty():issues.append("%s / %s"%[str(creatures[id].display_name),reason])
	if wallet_count("bones")<NurseryCatalog.BREED_BONES:issues.append("Need %d Bones."%NurseryCatalog.BREED_BONES)
	if material_count("River Reed")<NurseryCatalog.BREED_REED:issues.append("Need %d River Reed."%NurseryCatalog.BREED_REED)
	var duration:=NurseryCatalog.incubation_ms(int(a.growth),int(b.growth),nursery_level())
	var mutation_data:=_mutation_outcomes(a,b)
	var members:Array=[]
	for id in [parent_a,parent_b]:
		var record:Dictionary=creatures[id]
		members.append({"id":id,"species_id":record.species_id,"growth":record.growth,"prime":record.prime,"genes":record.genes.duplicate(true),"mutations":record.mutations.duplicate(true),"ready_at":record.breeding_ready_at,"health":record.health,"recovering_until":record.recovering_until})
	var eggs:Array=[]
	for egg in nursery.eggs:eggs.append(egg.duplicate(true))
	var clock:=effective_now(now)
	var terms:Dictionary={"members":members,"diet":diet_a,"kin":kin_reason,"nursery_level":nursery_level(),"eggs":eggs,"offspring":offspring_count(),"wallet":creature_wallet.duplicate(true),"materials":{"pack":inventory.duplicate(true),"stock":shared_stockpile.duplicate(true)},"duration_ms":duration,"mutation_outcomes":mutation_data}
	return {"ok":issues.is_empty(),"reason":issues[0] if not issues.is_empty() else "","issues":issues,"token":JSON.stringify(terms).sha256_text(),
		"parents":[parent_a,parent_b],"diet":diet_a,"cost":{"bones":NurseryCatalog.BREED_BONES,"river_reed":NurseryCatalog.BREED_REED},
		"nursery_level":nursery_level(),"duration_ms":duration,"ready_at":clock+duration,"generation":mini(20,maxi(int(a.get("generation",0)),int(b.get("generation",0)))+1),
		"species_outcomes":[{"species_id":str(a.species_id),"chance":0.5},{"species_id":str(b.species_id),"chance":0.5}],"gene_outcomes":_gene_outcomes(a,b),"mutation_outcomes":mutation_data.outcomes,"no_mutation_chance":mutation_data.no_mutation_chance}

func _draw(rng:Variant)->float:
	var result:=randf()
	if rng is Callable and rng.is_valid():result=float(rng.call())
	elif rng is RandomNumberGenerator:result=rng.randf()
	return clampf(result,0.0,0.999999)

func _pick(values:Array,rng:Variant)->Variant:
	if values.is_empty():return null
	return values[mini(values.size()-1,floori(_draw(rng)*float(values.size())))]

func _new_uuid_id(prefix:String)->String:
	var bytes:=Crypto.new().generate_random_bytes(16)
	if bytes.size()!=16:return ""
	bytes[6]=(bytes[6]&0x0f)|0x40
	bytes[8]=(bytes[8]&0x3f)|0x80
	var hex:=bytes.hex_encode()
	var uuid:="%s-%s-%s-%s-%s"%[hex.substr(0,8),hex.substr(8,4),hex.substr(12,4),hex.substr(16,4),hex.substr(20,12)]
	return prefix+uuid

func breed_egg(parent_a:String,parent_b:String,expected_token:String,now:float=-1,rng:Variant=null)->Dictionary:
	var plan:=breeding_plan(parent_a,parent_b,now)
	if not plan.ok:return _nursery_error(str(plan.reason))
	if expected_token.is_empty() or expected_token!=plan.token:return _nursery_error("Breeding review changed. Review this pair again before breeding.")
	var a:Dictionary=creatures[parent_a];var b:Dictionary=creatures[parent_b]
	var gene_a:=str(_pick(NurseryCatalog.parent_gene_pool(a),rng));var gene_b:=str(_pick(NurseryCatalog.parent_gene_pool(b),rng))
	var species_source:Dictionary=a if _draw(rng)<0.5 else b
	var mutation_data:Dictionary=_mutation_outcomes(a,b);var inherited:Array=[]
	if not mutation_data.pool.is_empty() and _draw(rng)<NurseryCatalog.MUTATION_CHANCE:
		var mutation_id:=str(_pick(mutation_data.pool,rng))
		if not mutation_id.is_empty():inherited.append(mutation_id)
	var id:=_new_uuid_id("egg-");var child_id:=_new_uuid_id("bred-");var clock:=effective_now(now)
	if not NurseryCatalog.valid_egg_id(id) or not NurseryCatalog.valid_child_id(child_id):return _nursery_error("Could not reserve a secure egg identity. No progress changed.")
	for existing in nursery.eggs:
		if str(existing.egg_id)==id or str(existing.child_id)==child_id:return _nursery_error("Could not reserve a unique egg identity. No progress changed.")
	if creatures.has(child_id):return _nursery_error("Could not reserve a unique offspring identity. No progress changed.")
	var egg:Dictionary={"egg_id":id,"child_id":child_id,"parent_a":parent_a,"parent_b":parent_b,"species_id":str(species_source.species_id),"genes":[gene_a,gene_b],"inherited_mutations":inherited,"generation":int(plan.generation),"started_at":clock,"ready_at":clock+float(plan.duration_ms),"terms_version":1}
	# Complete all wallet/material checks before the single state mutation.
	if wallet_count("bones")<NurseryCatalog.BREED_BONES or material_count("River Reed")<NurseryCatalog.BREED_REED:return _nursery_error("Breeding resources changed. Review the pair again.")
	creature_wallet.bones-=NurseryCatalog.BREED_BONES
	_consume_material("River Reed",NurseryCatalog.BREED_REED)
	creatures[parent_a].breeding_ready_at=int(clock+NurseryCatalog.BREED_RECOVERY_MS)
	creatures[parent_b].breeding_ready_at=int(clock+NurseryCatalog.BREED_RECOVERY_MS)
	nursery.eggs.append(egg)
	changed.emit()
	return {"ok":true,"reason":"Egg %s is incubating. Both parents need six hours to recover."%id,"egg":egg.duplicate(true),"cost":{"bones":NurseryCatalog.BREED_BONES,"river_reed":NurseryCatalog.BREED_REED}}

func egg_status(egg_id:String,now:float=-1)->Dictionary:
	var clock:=effective_now(now)
	for egg in nursery.eggs:
		if str(egg.egg_id)==egg_id:return {"found":true,"ready":clock>=float(egg.ready_at),"remaining_ms":maxf(0.0,float(egg.ready_at)-clock),"egg":egg.duplicate(true)}
	return {"found":false,"ready":false,"remaining_ms":0.0,"egg":{}}

func hatch_egg(egg_id:String,now:float=-1)->Dictionary:
	var index:=-1
	for i in nursery.eggs.size():
		if str(nursery.eggs[i].egg_id)==egg_id:index=i;break
	if index<0:return _nursery_error("Egg not found.")
	var egg:Dictionary=nursery.eggs[index]
	var clock:=effective_now(now)
	if clock<float(egg.ready_at):return _nursery_error("This egg is still incubating.")
	if offspring_count()>=NurseryCatalog.OFFSPRING_CAP:return _nursery_error("Nursery is full.")
	var child_id:=str(egg.child_id)
	if creatures.has(child_id):return _nursery_error("Reserved offspring identity already exists; no progress changed.")
	var record:=CreatureRecordNormalizer.fresh_record(child_id,str(egg.species_id),str(WorldCreatureRegistry.profile(str(egg.species_id)).get("name","Creature"))+" Hatchling","bred")
	record.growth=1;record.genes=egg.genes.duplicate(true);record.mutations=egg.inherited_mutations.duplicate(true)
	record.parents=[str(egg.parent_a),str(egg.parent_b)];record.generation=int(egg.generation);record.hatched_at=int(clock)
	record=CreatureRecordNormalizer.normalize_record(record,child_id,NurseryCatalog.gene_ids(),NurseryCatalog.mutation_ids())
	if record.is_empty():return _nursery_error("The saved egg contains invalid genetics; it remains safely incubating.")
	creatures[child_id]=record;nursery.eggs.remove_at(index);nursery.total_hatched=int(nursery.total_hatched)+1
	_sync_legacy_mirrors();changed.emit()
	return {"ok":true,"reason":"%s hatched and joined your Sanctuary roster."%str(record.display_name),"creature":record.duplicate(true)}

func toggle_breeder_favourite(id:String)->Dictionary:
	if not creatures.has(id):return _nursery_error("Choose an owned creature.")
	var favourites:Array=nursery.favourites
	if id in favourites:favourites.erase(id);changed.emit();return {"ok":true,"favourite":false,"reason":"Removed from breeding favourites."}
	if favourites.size()>=MAX_FAVOURITES:return _nursery_error("The breeding roster is full (12 favourites). Remove one first.")
	favourites.append(id);changed.emit();return {"ok":true,"favourite":true,"reason":"Added to breeding favourites."}

func lineage_record(id:String)->Dictionary:
	if not creatures.has(id):return {}
	var record:Dictionary=creatures[id];var siblings:Array=[];var offspring:Array=[]
	var parent_set:=_parent_ids(id)
	for other_id in creatures:
		if other_id==id:continue
		var other_parents:=_parent_ids(str(other_id))
		for parent in parent_set:
			if parent in other_parents:siblings.append(str(other_id));break
		if id in _parent_ids(str(other_id)):offspring.append(str(other_id))
	var grandparents:Array=[]
	for parent_id in parent_set:
		for grandparent_id in _parent_ids(str(parent_id)):
			if grandparent_id not in grandparents:grandparents.append(grandparent_id)
	return {"id":id,"name":str(record.display_name),"species_id":str(record.species_id),"parents":parent_set,"grandparents":grandparents,"siblings":siblings,"offspring":offspring,"generation":int(record.generation)}

func nursery_upgrade_quote()->Dictionary:
	var current:=nursery_level()
	if current>=NurseryCatalog.FACILITY_MAX_LEVEL:return {"ok":false,"reason":"Nursery is already Level 3."}
	var next:=current+1;var cost:=NurseryCatalog.facility_upgrade_cost(next);var issues:Array[String]=[]
	if frontier<int(cost.stage):issues.append("Clear campaign stage %d first."%int(cost.stage))
	if level("Foraging")<int(cost.foraging):issues.append("Reach Foraging level %d first."%int(cost.foraging))
	if wallet_count("bones")<int(cost.bones):issues.append("Need %d Bones."%int(cost.bones))
	for item in cost.materials:
		if material_count(str(item))<int(cost.materials[item]):issues.append("Need %d %s."%[int(cost.materials[item]),str(item)])
	var terms:Dictionary={"level":current,"next":next,"frontier":frontier,"foraging":level("Foraging"),"bones":wallet_count("bones"),"cost":cost,"materials":inventory.duplicate(true),"stock":shared_stockpile.duplicate(true)}
	return {"ok":issues.is_empty(),"reason":issues[0] if not issues.is_empty() else "","token":JSON.stringify(terms).sha256_text(),"level":current,"next_level":next,"cost":cost,"speed_percent":NurseryCatalog.facility_speed_percent(next)}

func nursery_quote()->Dictionary:return nursery_upgrade_quote()

func upgrade_nursery(expected_token:String)->Dictionary:
	var quote:=nursery_upgrade_quote()
	if not quote.ok:return _nursery_error(str(quote.reason))
	if expected_token.is_empty() or expected_token!=quote.token:return _nursery_error("Nursery upgrade review changed. Review the new cost before building.")
	var before:=snapshot();var cost:Dictionary=quote.cost
	for item in cost.materials:
		if not _consume_material(str(item),int(cost.materials[item])):restore(before);return _nursery_error("Materials changed; no Nursery upgrade was made.")
	creature_wallet.bones=int(creature_wallet.bones)-int(cost.bones)
	nursery.level=int(quote.next_level);changed.emit()
	return {"ok":true,"reason":"Nursery upgraded to Level %d. Existing eggs keep their original hatch time."%nursery.level,"level":nursery.level}

func _nursery_error(reason:String)->Dictionary:return {"ok":false,"reason":reason}

func snapshot()->Dictionary:
	var data:=super.snapshot();data.nursery=nursery.duplicate(true);return data

func restore(data:Dictionary)->void:
	super.restore(data)
	var raw:Variant=data.get("nursery",{})
	nursery={"level":0,"eggs":[],"favourites":[],"total_hatched":0}
	if not raw is Dictionary or raw.is_empty():return
	if MissionLodgeState.integer(raw.get("level",0),0,NurseryCatalog.FACILITY_MAX_LEVEL):nursery.level=int(raw.level)
	if MissionLodgeState.integer(raw.get("total_hatched",0),0,100000):nursery.total_hatched=int(raw.total_hatched)
	var eggs:Variant=raw.get("eggs",[])
	if eggs is Array and eggs.size()<=egg_capacity():nursery.eggs=eggs.duplicate(true)
	var favourites:Variant=raw.get("favourites",[])
	if favourites is Array and favourites.size()<=MAX_FAVOURITES:nursery.favourites=favourites.duplicate(true)
