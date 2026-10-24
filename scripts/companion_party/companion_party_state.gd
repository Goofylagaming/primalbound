class_name CompanionPartyState
extends MissionLodgeState

const MAX_PARTY:=3
const MAX_PRESETS:=5
const GEAR_CAPACITY:=120
const RECOVERY_MS:=60000.0
const RECOVERY_RATIO:=0.5
const STAMINA_CAP:=100
const STAMINA_REGEN_MS:=300000.0
const STAMINA_SWEEPS:=[2,5,10]
var creatures:Dictionary={}
var active_party:Array=[]
var party_presets:Array=[]
var companion_gear:Dictionary={"next_uid":1,"items":{}}
var stamina:Dictionary={"value":STAMINA_CAP,"updated_at":0.0}

func creature_gene_ids()->Array:return []
func creature_mutation_ids()->Array:return []

func _init()->void:
	super()
	_migrate_legacy_creatures()
	active_party=[active_companion] if unlocked_companions.has(active_companion) else []
	_sync_legacy_mirrors()

func _migrate_legacy_creatures()->void:
	creatures=legacy_records(unlocked_companions,companion_xp)

static func legacy_records(unlocked:Array,legacy_xp:Dictionary)->Dictionary:
	var out:Dictionary={}
	for id in ["ember","cinder","tide"]:
		if not id in unlocked:continue
		var profile:Dictionary=WorldCreatureRegistry.LEGACY[id];var xp:=int(legacy_xp.get(id,0))
		var level:=CompanionCatalog.level_from_xp(xp);var health:=int(profile.health)
		out[id]={"id":id,"species_id":str(profile.species_id),"display_name":str(profile.name),"origin":"legacy",
			"legacy_companion_id":id,"bond_xp":xp,"growth":clampi(roundi(float(level)/20.0*100.0),1,100),
			"prime":false,"genes":[],"mutations":[],"parents":[],"generation":0,"hatched_at":0,
			"health":health,"max_health":health,"breeding_ready_at":0,"recovering_until":0,"recovery_started_at":0,
			"recovery_from_health":health,"recovery_target_health":health,"equipment":{"fang":"","carapace":"","talisman":""}}
	return out

func _sync_legacy_mirrors()->void:
	var ids:Array[String]=[]
	for id in creatures:ids.append(str(id))
	ids.sort()
	unlocked_companions=ids
	active_party=active_party.slice(0,MAX_PARTY)
	active_party=active_party.filter(func(id):return creatures.has(id))
	active_companion=str(active_party[0]) if not active_party.is_empty() else ""
	for id in creatures:
		var record:Dictionary=creatures[id]
		companion_xp[id]=int(record.bond_xp)

func creature(id:String)->Dictionary:
	var record:Dictionary=(creatures.get(id,{}) as Dictionary).duplicate(true)
	var until:=float(record.get("recovering_until",0))
	if until>0:
		var ratio:=clampf((effective_now()-float(record.get("recovery_started_at",0)))/RECOVERY_MS,0,1)
		record.health=roundi(lerpf(float(record.get("recovery_from_health",record.get("health",0))),float(record.get("recovery_target_health",record.get("max_health",1))),ratio))
	return record

func owned_creature_ids()->Array[String]:
	var ids:Array[String]=[]
	for id in creatures:ids.append(str(id))
	ids.sort();return ids

func party_members()->Array[String]:
	var ids:Array[String]=[]
	for id in active_party:ids.append(str(id))
	return ids

func availability_reason(id:String,purpose:String="party",now:float=-1)->String:
	if not creatures.has(id):return "Creature is not in your Sanctuary roster."
	var record:Dictionary=creatures[id]
	var time:=effective_now(now)
	if float(record.get("recovering_until",0))>time:return "Recovering for %.0f more seconds."%ceil((float(record.recovering_until)-time)/1000.0)
	if int(record.get("health",0))<=0:return "Downed. Rest at the Sanctuary or a Resting Fire."
	var away:=mission_away_ids()
	if id in away:return "Away or Ready at the Expedition Lodge. Collect or recall first."
	if purpose=="mission" and id in active_party:return "Travelling in your active party. Choose a reserve creature."
	if purpose in ["party","mount"] and id in away:return "Away or Ready at the Expedition Lodge. Collect or recall first."
	return ""

func mission_crew_reason(id:String,now:float=-1)->String:
	if id not in MissionLodgeCatalog.LEGACY_TAGS or not creatures.has(id):return "Recruit this companion first."
	if id in active_party:return "Travelling in your active party. Choose a reserve companion."
	return availability_reason(id,"mission",now)

func quote_mission(route_id:String,members:Array,now:float=-1)->Dictionary:
	if not MissionLodgeCatalog.valid_route(route_id):return _mission_error("Unknown route.")
	if not MissionLodgeCatalog.route_unlocked(self,route_id):return _mission_error("Campaign frontier or completed missions requirement not met.")
	if mission_lodge.jobs.size()>=mission_slots():return _mission_error("All mission slots are occupied.")
	if mission_lodge.next_id>MAX_COUNT:return _mission_error("Mission identity limit reached.")
	if members.is_empty() or members.size()>2:return _mission_error("Choose one or two reserve companions.")
	var ids:=members.duplicate();var seen:Array=[]
	for id in ids:
		if not id is String or id in seen:return _mission_error("Duplicate or invalid crew.")
		var reason:=mission_crew_reason(str(id),now)
		if not reason.is_empty():return _mission_error(reason)
		seen.append(id)
	ids.sort()
	var profiles:Array=[];var growth_total:=0.0;var role_bonus:=0
	for id in ids:
		var record:Dictionary=creatures[id];var growth:=float(record.growth);growth_total+=growth
		var tags:=WorldCreatureRegistry.mission_tags(str(record.species_id));var matched:=false
		for tag in tags:
			if tag in MissionLodgeCatalog.preferred_tags(route_id):matched=true;break
		if matched and role_bonus<10:role_bonus+=5
		profiles.append({"id":id,"name":str(record.display_name),"roles":tags,"growth":growth})
	var mastery:=mission_mastery(route_id)
	var bonus:Dictionary={"growth":int(floor(growth_total/float(ids.size())/25.0))*5,"role":role_bonus,"team":10 if ids.size()==2 else 0,"mastery":int(mastery.bonus)}
	bonus.total=int(bonus.growth)+int(bonus.role)+int(bonus.team)+int(bonus.mastery)
	var reward:=MissionLodgeCatalog.reward(route_id,int(bonus.total));var occupied:Array=[]
	for job in mission_lodge.jobs:occupied.append(str(job.id))
	occupied.sort()
	var route:=MissionLodgeCatalog.route(route_id)
	var terms:Dictionary={"route":route_id,"members":profiles,"bonus":bonus,"runs":mastery.runs,"completed":mission_lodge.completed_total,"next_id":mission_lodge.next_id,"occupied":occupied,"slots":mission_slots(),"reward":reward,"duration":route.duration_seconds}
	return {"ok":true,"reason":"","token":JSON.stringify(terms).sha256_text(),"members":ids,"bonus":bonus,"reward":reward,"duration_seconds":route.duration_seconds}

func party_quote(ids:Array,now:float=-1)->Dictionary:
	if ids.is_empty() or ids.size()>MAX_PARTY:return _party_error("Choose one to three companions.")
	var seen:Array=[]
	for value in ids:
		if not value is String or value in seen:return _party_error("Party contains a duplicate or invalid creature.")
		var reason:=availability_reason(str(value),"party",now)
		if not reason.is_empty():return _party_error(str(creatures.get(value,{}).get("display_name",value))+" / "+reason)
		seen.append(value)
	var ordered:=ids.duplicate();var members:Array=[]
	for id in ordered:
		var record:Dictionary=creatures[id]
		members.append({"id":id,"growth":record.growth,"health":record.health,"recovering_until":record.recovering_until,"equipment":record.equipment.duplicate(true)})
	var token_data:Dictionary={"party":ordered,"members":members,"previous":active_party.duplicate(),"away":mission_away_ids(),"frontier":frontier}
	return {"ok":true,"reason":"","members":ordered,"token":JSON.stringify(token_data).sha256_text()}

func apply_party(ids:Array,expected_token:String,now:float=-1)->bool:
	var quote:=party_quote(ids,now)
	if not quote.ok:last_result=str(quote.reason);return false
	if expected_token.is_empty() or expected_token!=quote.token:last_result="Party review changed. Review it again before applying.";return false
	active_party=quote.members.duplicate();_sync_legacy_mirrors();changed.emit()
	last_result="Party formation applied.";return true

func save_preset(slot:int,name:String,ids:Array)->bool:
	if slot<0 or slot>=MAX_PRESETS:last_result="Choose a preset slot from 1 to 5.";return false
	if name.strip_edges().is_empty() or name.length()>32:last_result="Preset names must be 1–32 characters.";return false
	if ids.is_empty() or ids.size()>MAX_PARTY:last_result="Choose one to three owned companions for this preset.";return false
	var unique:Array=[]
	for id in ids:
		if not id is String or not creatures.has(id) or id in unique:last_result="Preset must contain unique, owned companions.";return false
		unique.append(id)
	var value:Dictionary={"slot":slot,"name":name.strip_edges(),"members":unique}
	while party_presets.size()<=slot:party_presets.append({})
	party_presets[slot]=value
	changed.emit();last_result="Party preset saved.";return true

func apply_preset(slot:int,expected_token:String,now:float=-1)->bool:
	if slot<0 or slot>=party_presets.size() or not party_presets[slot] is Dictionary or not party_presets[slot].has("members"):
		last_result="Party preset not found.";return false
	return apply_party(party_presets[slot].members,expected_token,now)

func set_creature_health(id:String,value:int)->void:
	if not creatures.has(id) or value<0 or value>int(creatures[id].max_health):return
	var record:Dictionary=creatures[id];record.health=value
	if value>0:record.recovering_until=0.0
	changed.emit()

func mark_downed(id:String)->void:
	if not creatures.has(id):return
	var record:Dictionary=creatures[id];record.health=0;record.recovering_until=0.0;record.recovery_started_at=0.0
	changed.emit()

func begin_recovery(id:String,now:float=-1)->void:
	if not creatures.has(id):return
	var time:=effective_now(now);var changed_any:=false
	var record:Dictionary=creatures[id]
	if float(record.recovering_until)>time:return
	var current:=int(record.health);var target:=int(record.max_health)
	if current<=0:target=maxi(1,roundi(float(record.max_health)*RECOVERY_RATIO))
	if current==target:return
	record.recovery_started_at=time;record.recovering_until=time+RECOVERY_MS
	record.recovery_from_health=current;record.recovery_target_health=target;changed_any=true
	if changed_any:changed.emit()

func tick_recovery(now:float=-1)->bool:
	var time:=effective_now(now);var completed:=false
	for id in creatures:
		var record:Dictionary=creatures[id];var until:=float(record.get("recovering_until",0))
		if until<=0:continue
		if time>=until:
			record.health=int(record.recovery_target_health);record.recovering_until=0.0;record.recovery_started_at=0.0
			completed=true
	if completed:changed.emit()
	return completed

func finish_recovery(id:String,now:float=-1)->bool:
	if not creatures.has(id):return false
	var record:Dictionary=creatures[id]
	if float(record.recovering_until)<=0 or effective_now(now)<float(record.recovering_until):return false
	record.health=int(record.recovery_target_health);record.recovering_until=0.0;record.recovery_started_at=0.0;changed.emit();return true

func settle_stamina(now:float=-1)->Dictionary:
	var time:=effective_now(now);var value:=clampi(int(stamina.get("value",STAMINA_CAP)),0,STAMINA_CAP)
	var stamp:=clampf(float(stamina.get("updated_at",time)),0.0,time)
	if value>=STAMINA_CAP:return {"value":STAMINA_CAP,"updated_at":time}
	var gained:=floori(maxf(0.0,time-stamp)/STAMINA_REGEN_MS)
	var settled:=mini(STAMINA_CAP,value+gained)
	return {"value":settled,"updated_at":time if settled>=STAMINA_CAP else stamp+gained*STAMINA_REGEN_MS}

func stamina_value(now:float=-1)->int:return int(settle_stamina(now).value)

func stage_sweep_quote(stage:int,runs:int,now:float=-1)->Dictionary:
	if runs not in STAMINA_SWEEPS:return _party_error("Choose a 2×, 5× or 10× encounter.")
	if stage<1 or stage>=frontier:return _party_error("Stamina sweeps unlock after you clear this stage once.")
	var info:=ExpeditionCatalog.encounter(stage)
	if info.is_empty():return _party_error("Unknown campaign encounter.")
	var settled:=settle_stamina(now)
	if int(settled.value)<runs:return _party_error("Not enough stamina. Regenerates 1 every 5 minutes.")
	var stamina_terms:Dictionary={"value":int(settled.value),"updated_at":float(settled.updated_at) if int(settled.value)<STAMINA_CAP else 0.0}
	var terms:Dictionary={"stage":stage,"runs":runs,"frontier":frontier,"coins":coins,"stamina":stamina_terms}
	return {"ok":true,"reason":"","token":JSON.stringify(terms).sha256_text(),"stage":stage,"runs":runs,"stamina_cost":runs,"coins_per_run":maxi(1,int(info.coins)/4),"stamina_after":int(settled.value)-runs}

func commit_stage_sweep(stage:int,runs:int,expected_token:String,now:float=-1)->Dictionary:
	var quote:=stage_sweep_quote(stage,runs,now)
	if not quote.ok:return quote
	if expected_token!=quote.token:return _party_error("Encounter review changed. Reopen the route marker.")
	var settled:=settle_stamina(now);settled.value=int(settled.value)-runs
	if int(settled.value)==STAMINA_CAP:settled.updated_at=effective_now(now)
	stamina=settled
	for _run in runs:
		if not complete_stage(stage):return _party_error("Encounter sweep stopped; no new campaign stage was cleared.")
	changed.emit()
	return {"ok":true,"reason":"%d× replay complete. Spent %d stamina."%[runs,runs],"stage":stage,"runs":runs,"stamina":stamina.duplicate(true),"coins_awarded":int(quote.coins_per_run)*runs}

func gear_item(uid:String)->Dictionary:
	return (companion_gear.items.get(uid,{}) as Dictionary).duplicate(true)

func gear_capacity()->int:return GEAR_CAPACITY
func gear_used()->int:return companion_gear.items.size()
func tier_unlocked(tier:int)->bool:return tier>=1 and tier<=10 and int(frontier)>tier*1000

func craft_companion_gear(template_id:String)->Dictionary:
	var template:=CompanionGearCatalog.template(template_id)
	if template.is_empty():return _party_error("Unknown companion gear recipe.")
	if not str(template.get("set_id","" )).is_empty():return _party_error("Guardian set pieces can only be earned from Mutant Guardian victories.")
	var tier:=int(template.tier)
	if not tier_unlocked(tier):return _party_error("Clear campaign tier %d before this gear tier unlocks."%tier)
	if gear_used()>=GEAR_CAPACITY:return _party_error("Companion gear storage is full (120 items).")
	if coins<int(template.coins):return _party_error("Need %d Expedition Coins."%int(template.coins))
	for item in template.cost:
		if count(str(item))<int(template.cost[item]):return _party_error("Need %d %s."%[int(template.cost[item]),item])
	# Spend only after every material, currency and capacity check passes.
	for item in template.cost:inventory[item]=count(str(item))-int(template.cost[item])
	coins-=int(template.coins)
	var uid:="cg-%d"%int(companion_gear.next_uid)
	companion_gear.next_uid=int(companion_gear.next_uid)+1
	companion_gear.items[uid]={"template_id":template_id,"tier":tier,"slot":str(template.slot),"set_id":"","locked":false,"equipped_by":""}
	changed.emit();return {"ok":true,"reason":"%s crafted."%str(template.name),"uid":uid,"item":gear_item(uid)}

func equip_companion(uid:String,id:String)->Dictionary:
	if not companion_gear.items.has(uid) or not creatures.has(id):return _party_error("Choose owned gear and a roster companion.")
	var reason:=availability_reason(id,"equipment")
	if not reason.is_empty():return _party_error(reason)
	var item:Dictionary=companion_gear.items[uid];var slot:=str(item.slot);var record:Dictionary=creatures[id]
	if str(item.equipped_by) not in ["",id]:return _party_error("That item is already equipped. Gear cannot be taken from another companion.")
	var old:=str(record.equipment.get(slot,""))
	if old==uid:return {"ok":true,"reason":"Already equipped."}
	if not old.is_empty() and bool(companion_gear.items.get(old,{}).get("locked",false)):return _party_error("Unlock the current item first.")
	if not old.is_empty():companion_gear.items[old].equipped_by=""
	record.equipment[slot]=uid;item.equipped_by=id
	changed.emit();return {"ok":true,"reason":"%s equipped on %s."%[CompanionGearCatalog.template(str(item.template_id)).name,record.display_name]}

func unequip_companion(slot:String,id:String)->Dictionary:
	if not creatures.has(id) or slot not in CompanionGearCatalog.SLOTS:return _party_error("Choose a roster companion and gear slot.")
	var uid:=str(creatures[id].equipment.get(slot,""))
	if uid.is_empty():return _party_error("That slot is already empty.")
	if bool(companion_gear.items.get(uid,{}).get("locked",false)):return _party_error("Unlock the item before removing it.")
	creatures[id].equipment[slot]="";companion_gear.items[uid].equipped_by="";changed.emit()
	return {"ok":true,"reason":"Item unequipped."}

func set_gear_lock(uid:String,locked:bool)->bool:
	if not companion_gear.items.has(uid):last_result="Companion gear item not found.";return false
	companion_gear.items[uid].locked=locked;changed.emit();last_result="Item %s."%("locked" if locked else "unlocked");return true

func _gear_score(item:Dictionary)->float:
	var template:=CompanionGearCatalog.template(str(item.get("template_id","")))
	return float(template.get("attack_pct",0))*WorldCreatureRegistry.base_attack("ember")/100.0+float(template.get("health_pct",0))*0.1

func best_companion_loadout(id:String)->Dictionary:
	if not creatures.has(id):return {}
	var result:Dictionary={};var record:Dictionary=creatures[id]
	for slot in CompanionGearCatalog.SLOTS:
		var current:=str(record.equipment.get(slot,""));var best:=current;var score:=_gear_score(companion_gear.items.get(current,{})) if not current.is_empty() else -1.0
		for uid in companion_gear.items:
			var item:Dictionary=companion_gear.items[uid]
			if str(item.slot)!=slot or bool(item.locked) or str(item.equipped_by) not in ["",id]:continue
			var value:=_gear_score(item)
			if value>score:best=str(uid);score=value
		result[slot]=best
	return result

func _best_party_loadout(selected:Array)->Dictionary:
	var result:Dictionary={};var reserved:Array=[]
	for id in selected:
		if not creatures.has(id):continue
		result[id]={}
		for slot in CompanionGearCatalog.SLOTS:
			var current:=str(creatures[id].equipment.get(slot,""));var best:=current;var score:=_gear_score(companion_gear.items.get(current,{})) if not current.is_empty() else -1.0
			for uid in companion_gear.items:
				var item:Dictionary=companion_gear.items[uid]
				if uid in reserved or str(item.slot)!=slot or bool(item.locked) or str(item.equipped_by) not in ["",id]:continue
				var value:=_gear_score(item)
				if value>score:best=str(uid);score=value
			result[id][slot]=best
			if not best.is_empty():reserved.append(best)
	return result

func best_party_loadout()->Dictionary:return _best_party_loadout(active_party)

func auto_equip_companion(id:String)->Dictionary:
	var plan:=best_companion_loadout(id)
	if plan.is_empty():return _party_error("Companion not found.")
	for slot in CompanionGearCatalog.SLOTS:
		var uid:=str(plan[slot]);if uid.is_empty() or str(creatures[id].equipment[slot])==uid:continue
		var result:=equip_companion(uid,id)
		if not result.ok:return result
	return {"ok":true,"reason":"Best available gear equipped without taking items from other companions."}

func auto_equip_party(ids:Array)->Dictionary:
	var selected:=active_party if ids.is_empty() else ids
	var plan:=_best_party_loadout(selected)
	if plan.is_empty():return _party_error("Choose at least one roster companion.")
	var before:=snapshot()
	for id in selected:
		for slot in CompanionGearCatalog.SLOTS:
			var uid:=str(plan[id][slot]);if uid.is_empty() or str(creatures[id].equipment[slot])==uid:continue
			var result:=equip_companion(uid,id)
			if not result.ok:restore(before);return result
	return {"ok":true,"reason":"Best available party gear equipped."}

func _party_error(reason:String)->Dictionary:return {"ok":false,"reason":reason}

func snapshot()->Dictionary:
	stamina=settle_stamina()
	var data:=super.snapshot()
	data.creatures=creatures.duplicate(true);data.active_party=active_party.duplicate(true)
	data.party_presets=party_presets.duplicate(true);data.companion_gear=companion_gear.duplicate(true)
	data.stamina=stamina.duplicate(true)
	return data

func restore(data:Dictionary)->void:
	super.restore(data)
	var raw:Variant=data.get("creatures",{})
	if raw is Dictionary:
		var normalized:=CreatureRecordNormalizer.normalize_records(raw,creature_gene_ids(),creature_mutation_ids())
		creatures=normalized if not normalized.is_empty() or raw.is_empty() else {}
	else:creatures={}
	if creatures.is_empty():_migrate_legacy_creatures()
	var raw_stamina:Variant=data.get("stamina",{"value":STAMINA_CAP,"updated_at":0.0})
	stamina={"value":STAMINA_CAP,"updated_at":0.0}
	if raw_stamina is Dictionary and MissionLodgeState.integer(raw_stamina.get("value",null),0,STAMINA_CAP) and MissionLodgeState.timestamp(raw_stamina.get("updated_at",null)):
		stamina={"value":int(raw_stamina.value),"updated_at":float(raw_stamina.updated_at)}
	var party:Variant=data.get("active_party",null)
	active_party=party.duplicate(true) if party is Array else ([active_companion] if creatures.has(active_companion) else [])
	var presets:Variant=data.get("party_presets",[]);party_presets=presets.duplicate(true) if presets is Array else []
	if party_presets.size()>MAX_PRESETS:party_presets.resize(MAX_PRESETS)
	var raw_gear:Variant=data.get("companion_gear",{})
	companion_gear={"next_uid":1,"items":{}}
	if raw_gear is Dictionary and raw_gear.get("items",{}) is Dictionary:
		companion_gear.next_uid=clampi(int(raw_gear.get("next_uid",1)),1,MissionLodgeState.MAX_COUNT)
		for uid in raw_gear.items:
			var item:Variant=raw_gear.items[uid]
			if uid is String and item is Dictionary and companion_gear.items.size()<GEAR_CAPACITY:
				var template:=CompanionGearCatalog.template(str(item.get("template_id","")))
				if not template.is_empty() and str(item.get("set_id",""))==str(template.get("set_id","")):companion_gear.items[uid]={"template_id":template.id,"tier":template.tier,"slot":template.slot,"set_id":str(template.get("set_id","")),"locked":bool(item.get("locked",false)),"equipped_by":""}
	# Rebuild ownership links from creature records; saved mirrors cannot duplicate an item.
	var linked:Array=[]
	for id in creatures:
		var record:Dictionary=creatures[id]
		for slot in CompanionGearCatalog.SLOTS:
			var uid:=str(record.equipment.get(slot,""))
			if uid.is_empty():continue
			if not companion_gear.items.has(uid) or str(companion_gear.items[uid].slot)!=slot or uid in linked:record.equipment[slot]=""
			else:companion_gear.items[uid].equipped_by=id;linked.append(uid)
	_sync_legacy_mirrors()
