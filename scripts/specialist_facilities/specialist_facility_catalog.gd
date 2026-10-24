class_name SpecialistFacilityCatalog
extends RefCounted
## M30 Outpost facility costs and future-use benefits.

const EDITION := 1
const IDS := ["lodge", "nursery", "training", "archive", "herbalist", "genetics"]
const DEFINITIONS := {
	"lodge": {"name":"Expedition Lodge", "identity":"Mission staging, readiness and route trophies.", "levels":[
		{}, {"coins":0,"materials":{}},
		{"coins":350,"materials":{"Mosswood":50,"Flint":25}},
		{"coins":900,"materials":{"Mosswood":120,"Ancient Fragment":18}}]},
	"nursery": {"name":"Nursery Shelter", "identity":"More incubator space and faster incubation for newly laid eggs.", "levels":[
		{}, {"coins":180,"materials":{"River Reed":20,"Flint":10}},
		{"coins":420,"materials":{"River Reed":65,"Flint":35}},
		{"coins":950,"materials":{"River Reed":150,"Ash Ore":25}}]},
	"training": {"name":"Training Yard", "identity":"Practice, growth drills and Prime ceremonies.", "levels":[
		{}, {"coins":0,"materials":{}},
		{"coins":350,"materials":{"Mosswood":50,"Flint":25}},
		{"coins":900,"materials":{"Mosswood":110,"Ash Ore":22}}]},
	"archive": {"name":"Fossil Archive", "identity":"Excavation research and fossil specimen displays.", "levels":[
		{}, {"coins":220,"materials":{"Ancient Fragment":12,"Flint":10}},
		{"coins":480,"materials":{"Ancient Fragment":42,"Ash Ore":20}},
		{"coins":1050,"materials":{"Ancient Fragment":100,"Ash Ore":55}}]},
	"herbalist": {"name":"Herbalist Hut", "identity":"Process River Reed into recovery tonics.", "levels":[
		{}, {"coins":220,"materials":{"River Reed":30,"Mosswood Fibre":20}},
		{"coins":480,"materials":{"River Reed":75,"Mosswood Fibre":55}},
		{"coins":1050,"materials":{"River Reed":150,"Ash Ore":25}}]},
	"genetics": {"name":"Genetics Research Wing", "identity":"Hybrid research and expanded specimen displays.", "levels":[
		{}, {"coins":0,"materials":{}},
		{"coins":480,"materials":{"Ancient Fragment":30,"Ash Ore":15}},
		{"coins":1100,"materials":{"Ancient Fragment":85,"Ash Ore":50}}]}
}

static func definition(id:String) -> Dictionary:
	return DEFINITIONS.get(id, {}).duplicate(true)

static func upgrade_cost(id:String, next_level:int) -> Dictionary:
	var levels:Array = DEFINITIONS.get(id, {}).get("levels", [])
	if next_level < 1 or next_level >= levels.size():
		return {}
	return levels[next_level].duplicate(true)

static func egg_capacity(level:int) -> int:
	return [2, 2, 3, 4][clampi(level, 0, 3)]

static func incubation_percent(level:int) -> int:
	return NurseryCatalog.facility_speed_percent(level)

static func archive_yield_percent(research_level:int) -> int:
	return clampi(research_level, 0, 3) * 5

static func research_cost(next_level:int) -> Dictionary:
	if next_level < 1 or next_level > 3:
		return {}
	return [
		{},
		{"coins":160,"materials":{"Ancient Fragment":5}},
		{"coins":320,"materials":{"Ancient Fragment":12,"Ash Ore":3}},
		{"coins":650,"materials":{"Ancient Fragment":24,"Ash Ore":8}}
	][next_level].duplicate(true)

static func tonic_recipe() -> Dictionary:
	return {"coins":20, "materials":{"River Reed":2,"Mosswood Fibre":1}}

static func training_drill_cost(level:int) -> Dictionary:
	return [
		{},
		{"coins":70,"materials":{"Flint":1}},
		{"coins":140,"materials":{"Flint":2,"Mosswood Fibre":1}},
		{"coins":240,"materials":{"Flint":3,"Mosswood Fibre":2}}
	][clampi(level, 0, 3)].duplicate(true)

static func training_drill_xp(level:int) -> int:
	return 0 if level < 1 else 5 * (1 + 2 * level)
