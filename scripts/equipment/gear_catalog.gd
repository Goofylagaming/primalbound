class_name GearCatalog
extends RefCounted
## Original, deterministic equipment. Ownership includes worn items; no random stat rolls.
const SLOTS := ["main", "off", "head", "chest", "hands", "legs", "boots"]
const TYPES := ["sword", "spear", "shield", "head", "chest", "hands", "legs", "boots"]
const SETS := ["Trail Scout", "Boneguard", "Iron Warden"]
const PREFIX := ["scout", "bone", "iron"]
const LABELS := {"sword":"Sword", "spear":"Spear", "shield":"Shield", "head":"Helm", "chest":"Cuirass", "hands":"Bracers", "legs":"Greaves", "boots":"Boots"}
const REQUIRED := [0, 10, 50]
const BAG_CAPACITY := 60

static func ids() -> Array[String]:
	var result: Array[String] = []
	for rank in range(3):
		for kind in TYPES: result.append(PREFIX[rank]+"_"+kind)
	return result

static func item(id: String) -> Dictionary:
	var parts := id.split("_")
	if parts.size()!=2 or not PREFIX.has(parts[0]) or not TYPES.has(parts[1]): return {}
	var rank := PREFIX.find(parts[0])
	var kind: String = parts[1]
	var slot := "main" if kind in ["sword","spear"] else ("off" if kind=="shield" else kind)
	var armour := 0.0
	if slot in ["head","chest","hands","legs","boots"]:
		armour = {"head":0.025,"chest":0.06,"hands":0.015,"legs":0.03,"boots":0.02}[slot]*(rank+1)
	var cost := {"Mosswood":3+rank*2,"Flint":3+rank*2,"Mosswood Fibre":2+rank}
	if rank>0: cost["Ash Ore"]=rank*3
	var damage: float = ([11.0,17.0,24.0][rank] if kind=="sword" else [13.0,20.0,28.0][rank]) if slot=="main" else 0.0
	var price := (30 if slot=="main" else 22)*(rank+1)*(rank+1)
	return {"id":id,"rank":rank,"kind":kind,"slot":slot,"name":SETS[rank]+" "+LABELS[kind],
		"damage":damage,"interval":0.70 if kind=="sword" else 1.0,"reach":2.25 if kind=="sword" else 3.3,
		"armour":armour,"block":0.45+rank*0.10 if kind=="shield" else 0.0,
		"two_handed":kind=="spear","required":REQUIRED[rank],"price":price,"sell":maxi(1,price/4),"cost":cost,
		"salvage_item":"Flint" if rank==0 else ("Ash Ore" if rank==1 else "Ancient Fragment"),"salvage_count":2 if rank<2 else 1}

static func slot_name(slot: String) -> String:
	return {"main":"Main hand","off":"Off hand","head":"Head","chest":"Chest","hands":"Hands","legs":"Legs","boots":"Boots"}.get(slot,slot)

static func cost_text(id: String) -> String:
	var data := item(id)
	if data.is_empty(): return "Unknown item"
	var parts := PackedStringArray()
	for material in data.cost: parts.append("%d %s" % [int(data.cost[material]),material])
	return " + ".join(parts)

static func reward(stage: int) -> String:
	if stage<1 or stage>10000 or stage%10!=0: return ""
	var rank := 0 if stage<50 else (1 if stage<150 else 2)
	return PREFIX[rank]+"_"+TYPES[(stage/10-1)%TYPES.size()]
