class_name ProfessionCatalog
extends RefCounted
## M28 data for player professions, mastery and skill-gated field sites.

const SKILLS := ["Foraging", "Woodcraft", "Quarrying", "Crafting", "Combat", "Fossil Excavation"]
const PROFESSION_SKILLS := ["Foraging", "Woodcraft", "Quarrying", "Crafting", "Fossil Excavation"]
const MASTERY_THRESHOLDS := [50, 250, 1000]
const MAX_ACTIONS := 100000000
const SITE_KEYS := ["fossil_quarry", "amber_bonebed", "titan_graveyard", "advanced_reedbed", "deep_ash_seam", "relic_excavation"]
const SITES := {
	"fossil_quarry": {"name":"Fossil Quarry", "hotspot":"fossil-quarry-0", "resource":"ancient-fragment", "skill":"Fossil Excavation", "required":1, "yield":2, "biomes":["bones", "ruins"], "tool":"fossil"},
	"amber_bonebed": {"name":"Amber Bonebed", "hotspot":"amber-bonebed-0", "resource":"ancient-fragment", "skill":"Fossil Excavation", "required":10, "yield":3, "biomes":["bones"], "tool":"fossil"},
	"titan_graveyard": {"name":"Titan Graveyard", "hotspot":"titan-graveyard-0", "resource":"ancient-fragment", "skill":"Fossil Excavation", "required":25, "yield":4, "biomes":["bones"], "tool":"fossil"},
	"advanced_reedbed": {"name":"Advanced Reedbed", "hotspot":"advanced-reedbed-0", "resource":"river-reed", "skill":"Foraging", "required":15, "yield":3, "biomes":["marsh", "coast"], "tool":"forage"},
	"deep_ash_seam": {"name":"Deep Ash Ore Seam", "hotspot":"deep-ash-seam-0", "resource":"ash-ore", "skill":"Quarrying", "required":20, "yield":3, "biomes":["lava", "stone", "crystal", "ice", "rift"], "tool":"quarry"},
	"relic_excavation": {"name":"Relic Excavation Site", "hotspot":"relic-excavation-0", "resource":"ancient-fragment", "skill":"Fossil Excavation", "required":35, "yield":4, "biomes":["ruins", "rift"], "tool":"fossil"}
}

static func site(id:String)->Dictionary:
	var value:Dictionary=(SITES.get(id,{}) as Dictionary).duplicate(true)
	if not value.is_empty():value.key=id
	return value

static func valid_site_key(id:String)->bool:
	return SITE_KEYS.has(id)

static func site_for_map(tier:int, biome:String)->Dictionary:
	if tier<1 or tier>10:return {}
	if biome=="bones":
		return site("titan_graveyard" if tier>=6 else ("amber_bonebed" if tier>=3 else "fossil_quarry"))
	if biome=="ruins":
		return site("relic_excavation" if tier>=4 else "fossil_quarry")
	if biome in ["marsh", "coast"] and tier>=2:return site("advanced_reedbed")
	if biome in ["lava", "stone", "crystal", "ice", "rift"] and tier>=2:
		return site("relic_excavation" if biome=="rift" and tier>=5 else "deep_ash_seam")
	return {}

static func mastery_rank(actions:int)->int:
	return int(actions>=MASTERY_THRESHOLDS[0])+int(actions>=MASTERY_THRESHOLDS[1])+int(actions>=MASTERY_THRESHOLDS[2])

static func mastery_name(rank:int)->String:
	return ["Novice", "Practised", "Skilled", "Master"][clampi(rank,0,3)]

static func mastery_percent(skill:String,rank:int)->int:
	var bonuses:Array=[0,5,10,15] if skill=="Crafting" else [0,10,20,30]
	return int(bonuses[clampi(rank,0,3)])

static func tool_id(skill:String)->String:
	match skill:
		"Foraging":return "sickle"
		"Woodcraft":return "axe"
		"Quarrying":return "pickaxe"
		"Fossil Excavation":return "fossil_brush"
	return ""

