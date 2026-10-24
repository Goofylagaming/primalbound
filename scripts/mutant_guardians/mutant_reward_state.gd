class_name MutantRewardState
extends RefCounted
## Pure reward review/commit rules; all mutations happen on the inherited M24 state.

static func claims(state:GeneticsState)->Array:
	return state.get("mutant_rewards").get("first_clear_claimed",[])
static func can_start_mutant(state:GeneticsState,boss_id:String,tier:int,free_gear_slots:int)->Dictionary:
	var p:=MutantCatalog.profile(boss_id)
	if p.is_empty():return {"ok":false,"reason":"Unknown Mutant Guardian."}
	if not MutantCatalog.unlocked(boss_id,state):return {"ok":false,"reason":"Clear the required frontier and earn Tier 2 before challenging this Guardian."}
	if tier<2 or tier>10 or (state as ExpeditionState).earned_tier()<tier:return {"ok":false,"reason":"Earn this Expedition tier first. Mutant hunts use tiers 2–10."}
	if free_gear_slots<1:return {"ok":false,"reason":"Free one companion gear slot before starting a hunt."}
	return {"ok":true,"reason":""}
static func preview_reward(state:GeneticsState,boss_id:String,tier:int,rng:RandomNumberGenerator)->Dictionary:
	var reward:=MutantCatalog.reward_for(boss_id,tier,rng)
	if reward.is_empty():return {}
	var ledger:Dictionary=state.get("mutant_rewards")
	reward.first_clear=not boss_id in ledger.get("first_clear_claimed",[])
	if not reward.first_clear:reward.dna=0;reward.prime_essence=0
	return reward
static func commit_mutant_victory(state:GeneticsState,boss_id:String,tier:int,encounter_token:String,reward:Dictionary)->Dictionary:
	if not state is MutantState or not (state as MutantState).active_mutant_encounter.get("status","")=="defeated" or not (state as MutantState).active_mutant_encounter.get("boss_id","")==boss_id or int((state as MutantState).active_mutant_encounter.get("tier",0))!=tier or str((state as MutantState).active_mutant_encounter.get("token","")).is_empty() or str((state as MutantState).active_mutant_encounter.get("token",""))!=encounter_token:
		return {"ok":false,"reason":"No matching defeated live Guardian encounter can be claimed."}
	if reward.is_empty() or int(reward.get("tier",0))!=tier or not MutantCatalog.profile(boss_id):return {"ok":false,"reason":"Guardian reward review is invalid."}
	if str(reward.get("boss_id",""))!=boss_id or str(reward.get("encounter_token",""))!=encounter_token:return {"ok":false,"reason":"Guardian reward is not bound to this encounter."}
	var ledger:Dictionary=state.get("mutant_rewards")
	var wins:Dictionary=ledger.get("mutant_victories",{})
	var old_claimed:Array=ledger.get("first_clear_claimed",[])
	var reward_copy:=reward.duplicate(true)
	var claim_key:=encounter_token
	if wins.has(claim_key):return {"ok":false,"reason":"This Guardian victory was already claimed."}
	var first:=not boss_id in old_claimed
	if bool(reward_copy.get("first_clear",false))!=first:return {"ok":false,"reason":"Guardian reward snapshot is stale."}
	var profile:=MutantCatalog.profile(boss_id)
	var hybrid:=GeneticsCatalog.hybrid_for_boss(boss_id)
	if int(reward_copy.get("bones",-1))!=floori(500.0*tier*float(profile.reward_bonus)) or int(reward_copy.get("mutation_shards",-1))!=4+tier or int(reward_copy.get("ancient_fragments",-1))!=1+floori(float(tier)/3.0):return {"ok":false,"reason":"Guardian reward snapshot no longer matches the frozen formulas."}
	var gear:Dictionary=state.companion_gear
	if gear.items.size()>=CompanionPartyState.GEAR_CAPACITY:return {"ok":false,"reason":"Companion gear storage is full; no reward was collected."}
	for key in ["bones","mutation_shards","prime_essence"]:
		var amount:=int(reward_copy.get(key,0));var cap:=int(MissionLodgeCatalog.WALLET_CAPS[key])
		if amount<0 or amount>cap-state.wallet_count(key):return {"ok":false,"reason":"%s wallet is full; no Guardian reward was collected."%key.capitalize()}
	var dna_id:=str(GeneticsCatalog.hybrid_for_boss(boss_id).get("id",""))
	if first and (dna_id.is_empty() or int(reward_copy.get("dna",0))!=int(hybrid.get("dna",0)) or state.dna_count(dna_id)+int(reward_copy.dna)>GeneticsCatalog.DNA_CAP):return {"ok":false,"reason":"The first-clear DNA reward is invalid or exceeds its cap."}
	if not first and int(reward_copy.get("dna",0))!=0:return {"ok":false,"reason":"Replay victories cannot grant DNA."}
	if int(reward_copy.get("prime_essence",0))!=(1 if first else 0):return {"ok":false,"reason":"Prime Essence is a first-clear reward only."}
	var set_id:=str(reward_copy.get("set_id",""));var slot:=str(reward_copy.get("slot",""));var t:=int(reward_copy.get("tier",0))
	if set_id not in MutantCatalog.sets_for_boss(boss_id) or slot not in CompanionGearCatalog.SLOTS or t<2 or t>10 or t!=tier:return {"ok":false,"reason":"Guardian set reward source or tier is invalid."}
	var set_template:=CompanionGearCatalog.set_template(set_id,slot,tier)
	if set_template.is_empty():return {"ok":false,"reason":"Guardian set piece is invalid."}
	var fragments:=int(reward_copy.get("ancient_fragments",0))
	if fragments<0 or not FrontierState.GOODS.has("Ancient Fragment") or state.used()+fragments>state.capacity():return {"ok":false,"reason":"Pack is full; no Guardian reward was collected."}
	# Preflight all caps and the UID before the one atomic state mutation.
	var next_uid:=int(gear.next_uid)
	if next_uid<1 or next_uid>=MissionLodgeState.MAX_COUNT:return {"ok":false,"reason":"Gear identity storage is unavailable."}
	if not (state as MutantState).consume_mutant_victory(boss_id,tier,encounter_token):return {"ok":false,"reason":"Guardian victory has already been consumed."}
	if not state.add_wallet("bones",int(reward_copy.bones)) or not state.add_wallet("mutation_shards",int(reward_copy.mutation_shards)) or (first and not state.add_wallet("prime_essence",1)):
		return {"ok":false,"reason":"Wallet changed during reward claim; no Guardian reward was collected."}
	state.inventory["Ancient Fragment"]=state.count("Ancient Fragment")+fragments
	if first:
		state.genetics.dna[dna_id]=int(state.genetics.dna[dna_id])+int(reward_copy.dna)
		state.genetics.dna_claims.append("mutant-firstclear:"+dna_id)
		old_claimed.append(boss_id)
	var uid:="cg-%d"%next_uid
	gear.next_uid=next_uid+1
	gear.items[uid]={"template_id":str(set_template.id),"tier":tier,"slot":slot,"set_id":set_id,"locked":false,"equipped_by":""}
	wins[claim_key]={"boss_id":boss_id,"tier":tier,"set_piece":uid,"at":int(Time.get_unix_time_from_system())}
	ledger.first_clear_claimed=old_claimed;ledger.mutant_victories=wins
	var research:Dictionary=state.get("mutant_research")
	var entry:Dictionary=research.get(boss_id,{"seen":false,"fought":false,"defeated":false,"dna_recovered":false,"victories":0,"set_sources_discovered":[]})
	entry.seen=true;entry.fought=true;entry.defeated=true;entry.dna_recovered=bool(entry.dna_recovered) or first;entry.victories=int(entry.victories)+1
	if set_id not in entry.set_sources_discovered:entry.set_sources_discovered.append(set_id)
	research[boss_id]=entry
	state.set("mutant_rewards",ledger);state.set("mutant_research",research);state.changed.emit()
	return {"ok":true,"reason":"Guardian defeated: %d Bones, %d Mutation Shards, %d Ancient Fragments%s, and %s %s. %s"%[int(reward_copy.bones),int(reward_copy.mutation_shards),int(reward_copy.ancient_fragments)," and 1 Prime Essence" if first else "",str(set_template.name),"piece",("DNA recovered." if first else "Replay rewards; no DNA." )],"reward":reward_copy,"gear_uid":uid}

