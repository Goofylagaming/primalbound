class_name NurseryCatalog
extends RefCounted
## M23 uses the Web genetics definitions and World materials/currency.

const BREED_GROWTH:=25
const BREED_BONES:=1400
const BREED_REED:=3
const BREED_RECOVERY_MS:=21600000.0
const BASE_INCUBATION_MS:=2700000.0
const MIN_INCUBATION_MS:=900000.0
const EGG_CAP:=2
const OFFSPRING_CAP:=20
const FAVOURITE_CAP:=12
const MUTATION_CHANCE:=0.28
const FACILITY_LEVELS:=[
	{"level":0,"name":"Unbuilt Nursery","stage":0,"foraging":1,"bones":0,"materials":{}},
	{"level":1,"name":"Fern Nests","stage":51,"foraging":5,"bones":800,"materials":{"River Reed":30,"Flint":15}},
	{"level":2,"name":"Sheltered Incubators","stage":151,"foraging":15,"bones":2200,"materials":{"River Reed":80,"Flint":45}},
	{"level":3,"name":"Ancient Grove Nursery","stage":351,"foraging":30,"bones":5500,"materials":{"River Reed":180,"Flint":100}}
]
const GENES:=[
	{"id":"apex","name":"Apex Instinct","description":"+8% Attack","attack":0.08,"health":0.0},
	{"id":"shell","name":"Ancient Hide","description":"+10% HP","attack":0.0,"health":0.10},
	{"id":"adapt","name":"Adaptive Nature","description":"+4% Attack and HP","attack":0.04,"health":0.04}
]
const MUTATIONS:=[
	{"id":"predator-instinct","name":"Predator's Instinct","diet":"Carnivore","stat":"attack","bonus":0.13},
	{"id":"serrated-bite","name":"Serrated Bite","diet":"Carnivore","stat":"attack","bonus":0.19},
	{"id":"iron-hide","name":"Iron Hide","diet":"Any","stat":"health","bonus":0.16},
	{"id":"unyielding-bones","name":"Unyielding Bones","diet":"Herbivore","stat":"health","bonus":0.22},
	{"id":"herd-fury","name":"Herd Fury","diet":"Herbivore","stat":"attack","bonus":0.18},
	{"id":"opportunist","name":"Opportunist","diet":"Omnivore","stat":"attack","bonus":0.15},
	{"id":"resilient-metabolism","name":"Resilient Metabolism","diet":"Omnivore","stat":"health","bonus":0.20},
	{"id":"prime-resonance","name":"Prime Resonance","diet":"Any","stat":"both","bonus":0.12,"requires_prime":true}
]
const FACILITY_MAX_LEVEL:=3

static func gene_ids()->Array:
	var result:Array=[]
	for gene in GENES:result.append(str(gene.id))
	return result

static func mutation_ids()->Array:
	var result:Array=[]
	for mutation in MUTATIONS:result.append(str(mutation.id))
	return result

static func gene(id:String)->Dictionary:
	for entry in GENES:
		if str(entry.id)==id:return entry.duplicate(true)
	return {}

static func mutation(id:String)->Dictionary:
	for entry in MUTATIONS:
		if str(entry.id)==id:return entry.duplicate(true)
	return {}

static func natural_gene(diet:String)->String:
	match diet:
		"Herbivore":return "shell"
		"Carnivore":return "apex"
		_:return "adapt"

static func parent_gene_pool(record:Dictionary)->Array:
	var genes:Variant=record.get("genes",[])
	if genes is Array and not genes.is_empty():return genes.duplicate(true)
	return [natural_gene(WorldCreatureRegistry.diet(str(record.get("species_id",""))))]

static func incubation_ms(growth_a:int,growth_b:int,nursery_level:int)->int:
	var average_growth:=floori(float(growth_a+growth_b)/2.0)
	var stepped:=floori(float(average_growth)/25.0)
	var base:=maxi(int(MIN_INCUBATION_MS),int(BASE_INCUBATION_MS)-stepped*300000)
	var level:=clampi(nursery_level,0,FACILITY_MAX_LEVEL)
	var reduction:=facility_speed_percent(level)
	return maxi(int(MIN_INCUBATION_MS),ceili(float(base)*(100.0-float(reduction))/100.0))

static func facility_upgrade_cost(level:int)->Dictionary:
	if level<1 or level>FACILITY_MAX_LEVEL:return {}
	return FACILITY_LEVELS[level].duplicate(true)

static func facility_speed_percent(level:int)->int:return [0,10,20,30][clampi(level,0,FACILITY_MAX_LEVEL)]

static func gene_multiplier(genes:Array)->Dictionary:
	var attack:=1.0;var health:=1.0
	for id in genes:
		var data:=gene(str(id))
		if data.is_empty():continue
		attack+=float(data.attack);health+=float(data.health)
	return {"attack":attack,"health":health}

static func mutation_multiplier(mutations:Array,prime:bool=false)->Dictionary:
	var attack:=1.0;var health:=1.0;var seen:Array=[]
	for id in mutations:
		if id in seen:continue
		seen.append(id)
		var data:=mutation(str(id))
		if data.is_empty() or (bool(data.get("requires_prime",false)) and not prime):continue
		if data.stat in ["attack","both"]:attack+=float(data.bonus)
		if data.stat in ["health","both"]:health+=float(data.bonus)
	return {"attack":attack,"health":health}

static func valid_mutation_for(id:String,diet:String,prime:bool=false)->bool:
	var data:=mutation(id)
	if data.is_empty():return false
	if str(data.get("diet","Any")) not in ["Any",diet]:return false
	if bool(data.get("requires_prime",false)) and not prime:return false
	return true

static func valid_egg_id(id:String)->bool:
	if not id.begins_with("egg-"):return false
	return valid_uuid(id.substr(4))

static func valid_child_id(id:String)->bool:
	return id.begins_with("bred-") and valid_uuid(id.substr(5))

static func valid_uuid(value:String)->bool:
	if value.length()!=36:return false
	for index in value.length():
		var code:=value.unicode_at(index)
		if index in [8,13,18,23]:
			if code!=45:return false
		elif not ((code>=48 and code<=57) or (code>=97 and code<=102)):return false
	return true
