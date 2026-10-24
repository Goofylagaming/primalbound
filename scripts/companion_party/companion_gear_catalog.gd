class_name CompanionGearCatalog
extends RefCounted

const SLOTS := ["fang","carapace","talisman"]
const SLOT_LABELS := {"fang":"Fang","carapace":"Carapace","talisman":"Talisman"}
const TIERS := ["Mossbound","Riversteel","Emberforged","Frostward","Sunscar","Riftguard","Relicforged","Stormwarden","Dreadiron","Primal"]
const FANG_ATTACK := [6,8,10,12,14,16,18,20,22,24]
const CARAPACE_HP := [8,10,12,14,17,20,23,26,28,30]
const TALISMAN_BOTH := [3,4,5,6,7,8,9,10,11,12]
const RECIPES := [
	{"Mosswood Fibre":8,"Mosswood":4,"Flint":2},
	{"River Reed":6,"Flint":6,"Mosswood Fibre":4},
	{"Ash Ore":6,"Flint":8,"Mosswood Fibre":4},
	{"Ash Ore":8,"River Reed":6,"Ancient Fragment":1},
	{"Ash Ore":10,"Flint":10,"Ancient Fragment":1},
	{"Ash Ore":12,"River Reed":8,"Ancient Fragment":2},
	{"Ash Ore":14,"Flint":12,"Ancient Fragment":2},
	{"Ash Ore":16,"River Reed":10,"Ancient Fragment":3},
	{"Ash Ore":20,"Flint":16,"Ancient Fragment":4},
	{"Ash Ore":24,"River Reed":14,"Ancient Fragment":5}
]
const SLOT_MULTIPLIERS := {"fang":1.0,"carapace":1.25,"talisman":0.75}

static func template_id(slot:String,tier:int)->String:
	return "%s_t%d"%[slot,tier]

static func template(id:String)->Dictionary:
	if id.begins_with("set_"):
		var parts:=id.trim_prefix("set_").rsplit("_",true,2)
		if parts.size()!=3:return {}
		var set_id:=str(parts[0]);var slot:=str(parts[1]);var tier_text:=str(parts[2]).trim_prefix("t")
		if set_id not in ["twinfang","ironhide","venomheart","lifebloom"] or slot not in SLOTS or not tier_text.is_valid_int():return {}
		var tier:=int(tier_text)
		if tier<2 or tier>10:return {}
		var base:=template(template_id(slot,tier));var atk:=int(base.attack_pct);var hp:=int(base.health_pct)
		if slot=="fang":atk+=2
		elif slot=="carapace":hp+=3
		else:atk+=1;hp+=1
		var set_names:={"twinfang":"Twinfang","ironhide":"Ironhide","venomheart":"Venomheart","lifebloom":"Lifebloom"}
		return {"id":id,"slot":slot,"tier":tier,"set_id":set_id,"name":"%s %s %s"%[TIERS[tier-1],str(set_names[set_id]),SLOT_LABELS[slot]],"attack_pct":atk,"health_pct":hp,"cost":{},"coins":0}
	var parts:=id.rsplit("_t",true,1)
	if parts.size()!=2 or parts[0] not in SLOTS:return {}
	var tier:=int(parts[1])
	if tier<1 or tier>10 or str(tier)!=parts[1]:return {}
	var slot:=str(parts[0]);var percent:=int(FANG_ATTACK[tier-1])
	if slot=="carapace":percent=int(CARAPACE_HP[tier-1])
	if slot=="talisman":percent=int(TALISMAN_BOTH[tier-1])
	var cost:Dictionary={}
	for item in RECIPES[tier-1]:cost[item]=int(ceil(float(RECIPES[tier-1][item])*float(SLOT_MULTIPLIERS[slot])))
	return {"id":id,"slot":slot,"tier":tier,"name":"%s %s"%[TIERS[tier-1],SLOT_LABELS[slot]],"attack_pct":percent if slot in ["fang","talisman"] else 0,"health_pct":percent if slot in ["carapace","talisman"] else 0,"cost":cost,"coins":40*tier*tier}

static func set_template(set_id:String,slot:String,tier:int)->Dictionary:
	if set_id not in ["twinfang","ironhide","venomheart","lifebloom"] or slot not in SLOTS or tier<2 or tier>10:return {}
	return template("set_%s_%s_t%d"%[set_id,slot,tier])

static func all_templates()->Array:
	var out:Array=[]
	for tier in range(1,11):
		for slot in SLOTS:out.append(template(template_id(slot,tier)))
	return out
