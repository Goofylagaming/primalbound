class_name M301State
extends M30State
## M30.1 adds plant research and higher-tier recovery tonics.

const HERBAL_META_KEYS := ["plant_research", "refined_tonics", "prime_tonics"]
const PROCESSED_TONIC_CAP := 100
const RESEARCH_COSTS := [
	{},
	{"coins":120,"materials":{"River Reed":15,"Mosswood Fibre":10}},
	{"coins":320,"materials":{"River Reed":35,"Mosswood Fibre":25,"Ash Ore":5}},
	{"coins":650,"materials":{"River Reed":60,"Mosswood Fibre":45,"Ancient Fragment":12}}
]
const PROCESSED_RECIPES := {
	2: {"coins":35,"materials":{"River Reed":3,"Mosswood Fibre":2}},
	3: {"coins":60,"materials":{"River Reed":5,"Mosswood Fibre":3,"Ancient Fragment":1}}
}
const TONIC_HEAL_BY_TIER := {2:50, 3:65}
const PARTY_HEAL_PERCENT_BY_TIER := {2:35, 3:50}

var herbal_meta:Dictionary = empty_herbal_meta()

func _init() -> void:
	super()
	herbal_meta = empty_herbal_meta()

static func empty_herbal_meta() -> Dictionary:
	return {"plant_research":0,"refined_tonics":0,"prime_tonics":0}

static func normalize_herbal_meta(raw:Variant) -> Dictionary:
	var out := empty_herbal_meta()
	if not raw is Dictionary:
		return out
	if MissionLodgeState.integer(raw.get("plant_research",0),0,3):
		out.plant_research = int(raw.plant_research)
	if MissionLodgeState.integer(raw.get("refined_tonics",0),0,PROCESSED_TONIC_CAP):
		out.refined_tonics = int(raw.refined_tonics)
	if MissionLodgeState.integer(raw.get("prime_tonics",0),0,PROCESSED_TONIC_CAP):
		out.prime_tonics = int(raw.prime_tonics)
	return out

static func valid_herbal_meta(raw:Variant) -> bool:
	if not raw is Dictionary or raw.size() != HERBAL_META_KEYS.size():
		return false
	return (
		MissionLodgeState.integer(raw.get("plant_research",null),0,3)
		and MissionLodgeState.integer(raw.get("refined_tonics",null),0,PROCESSED_TONIC_CAP)
		and MissionLodgeState.integer(raw.get("prime_tonics",null),0,PROCESSED_TONIC_CAP)
	)

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.m301_meta = normalize_herbal_meta(herbal_meta)
	return data

func restore(data:Dictionary) -> void:
	super.restore(data)
	herbal_meta = normalize_herbal_meta(data.get("m301_meta",{}))

func plant_research_quote() -> Dictionary:
	var current := int(herbal_meta.plant_research)
	var next := current + 1
	if facility_level("herbalist") < 1:
		return {"ok":false,"reason":"Build the Herbalist Hut first."}
	if current >= 3:
		return {"ok":false,"reason":"Plant research is complete."}
	if facility_level("herbalist") < next:
		return {"ok":false,"reason":"Upgrade the Herbalist Hut to Level %d first." % next}
	var cost:Dictionary = RESEARCH_COSTS[next].duplicate(true)
	var issues := _cost_issues(cost)
	var token := JSON.stringify(["plant-research",current,next,cost,coins,inventory,shared_stockpile]).sha256_text()
	return {"ok":issues.is_empty(),"reason":issues[0] if not issues.is_empty() else "","level":current,"next_level":next,"cost":cost,"token":token}

func research_plants(expected_token:String) -> Dictionary:
	var quote := plant_research_quote()
	if not bool(quote.get("ok",false)):
		return {"ok":false,"reason":str(quote.get("reason","Plant research is unavailable."))}
	if expected_token.is_empty() or expected_token != str(quote.token):
		return {"ok":false,"reason":"Plant research review changed. Review the current cost again."}
	var before := snapshot()
	if not _pay_cost(quote.cost):
		restore(before)
		return {"ok":false,"reason":"Materials changed. No plant research was completed."}
	herbal_meta.plant_research = int(quote.next_level)
	changed.emit()
	return {"ok":true,"reason":"Plant research reached Rank %d. Higher-tier River Reed processing is available." % int(quote.next_level),"level":int(quote.next_level)}

func processed_tonic_quote(tier:int,batch:int) -> Dictionary:
	if tier not in [2,3]:
		return {"ok":false,"reason":"Choose a refined or prime tonic recipe."}
	if batch not in [1,5,10]:
		return {"ok":false,"reason":"Choose a batch of 1, 5 or 10 tonics."}
	if facility_level("herbalist") < tier:
		return {"ok":false,"reason":"Upgrade the Herbalist Hut to Level %d first." % tier}
	if int(herbal_meta.plant_research) < tier:
		return {"ok":false,"reason":"Complete plant research Rank %d first." % tier}
	var key := "refined_tonics" if tier == 2 else "prime_tonics"
	if int(herbal_meta[key]) + batch > PROCESSED_TONIC_CAP:
		return {"ok":false,"reason":"Herbalist storage holds at most %d tonics of each grade." % PROCESSED_TONIC_CAP}
	var recipe:Dictionary = PROCESSED_RECIPES[tier]
	var cost := {"coins":int(recipe.coins)*batch,"materials":{}}
	for item in recipe.materials:
		cost.materials[item] = int(recipe.materials[item])*batch
	var issues := _cost_issues(cost)
	var token := JSON.stringify(["processed-tonic",tier,batch,int(herbal_meta[key]),cost,coins,inventory,shared_stockpile]).sha256_text()
	return {"ok":issues.is_empty(),"reason":issues[0] if not issues.is_empty() else "","tier":tier,"batch":batch,"cost":cost,"token":token}

func craft_processed_tonics(tier:int,batch:int,expected_token:String) -> Dictionary:
	var quote := processed_tonic_quote(tier,batch)
	if not bool(quote.get("ok",false)):
		return {"ok":false,"reason":str(quote.get("reason","Processed tonic order is unavailable."))}
	if expected_token.is_empty() or expected_token != str(quote.token):
		return {"ok":false,"reason":"Tonic order changed. Review the batch and cost again."}
	var before := snapshot()
	if not _pay_cost(quote.cost):
		restore(before)
		return {"ok":false,"reason":"Materials changed. No tonics were crafted."}
	var key := "refined_tonics" if tier == 2 else "prime_tonics"
	herbal_meta[key] = int(herbal_meta[key]) + batch
	changed.emit()
	return {"ok":true,"reason":"Crafted %d %s Tonic%s." % [batch,"Refined" if tier == 2 else "Prime","" if batch == 1 else "s"],"count":int(herbal_meta[key])}

func consume_processed_tonic(tier:int) -> Dictionary:
	if tier not in [2,3]:
		return {"ok":false,"reason":"Unknown tonic grade."}
	var key := "refined_tonics" if tier == 2 else "prime_tonics"
	if int(herbal_meta[key]) < 1:
		return {"ok":false,"reason":"No %s Tonics are in storage." % ("Refined" if tier == 2 else "Prime")}
	var healed:Array[String] = []
	for value in active_party:
		var id := str(value)
		if not creatures.has(id):
			continue
		var record:Dictionary = creatures[id]
		if int(record.get("health",0)) <= 0 or int(record.get("health",0)) >= int(record.get("max_health",0)):
			continue
		var amount := maxi(1,ceili(float(record.max_health)*float(PARTY_HEAL_PERCENT_BY_TIER[tier])/100.0))
		set_creature_health(id,mini(int(record.max_health),int(record.health)+amount))
		healed.append(id)
	herbal_meta[key] = int(herbal_meta[key])-1
	changed.emit()
	return {"ok":true,"reason":"Used a %s Tonic. It restores %d explorer HP and heals living active companions by %d%% max HP; it cannot revive a downed companion." % ["Refined" if tier == 2 else "Prime",int(TONIC_HEAL_BY_TIER[tier]),int(PARTY_HEAL_PERCENT_BY_TIER[tier])],"healed":healed}
