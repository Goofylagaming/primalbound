class_name GeneticsCatalog
extends RefCounted
## M24's frozen hybrid catalog. DNA is supplied by the M25 Guardian fights.

const DNA_CAP:=1000
const HYBRIDS:= [
	{"id":"twin-rex","species_id":"hybrid-twin-rex","name":"Bicephalon","source_boss":"two-headed-tyrant","source_name":"Two-Headed Tyrant","role":"Apex","ability_id":"twin_fang_barrage","ability_name":"Twin Fang Barrage","ability":"Two bites at 0.75× damage, with the second bite 0.25 seconds later.","cooldown":16,"stage":1001,"dna":6,"shards":20,"bones":8000,"health":220,"attack":18.0,"interval":1.1,"speed":6.4,"body":"large","visual":"alpha","diet":"Carnivore","tags":["Apex","Striker"]},
	{"id":"apex-chimera","species_id":"hybrid-apex-chimera","name":"Veilstalker","source_boss":"rex-raptor-chimera","source_name":"Rex-Raptor Chimera","role":"Ambusher","ability_id":"predator_veil","ability_name":"Predator Veil","ability":"Flank safely, veil for 2 seconds, then deal up to 60% more damage on the next hit within 4 seconds.","cooldown":18,"stage":1001,"dna":8,"shards":35,"bones":12000,"health":130,"attack":16.0,"interval":0.75,"speed":10.0,"body":"medium","visual":"stalker","diet":"Carnivore","tags":["Ambusher","Scout"]},
	{"id":"abyss-splicer","species_id":"hybrid-abyss-splicer","name":"Tidefang","source_boss":"abyss-splicer","source_name":"Abyss Splicer","role":"Tank","ability_id":"venom_tide","ability_name":"Venom Tide","ability":"Create a visible 4 metre field for 5 seconds; enemies take 8% attack damage per second and 25% slow. Fields do not stack.","cooldown":20,"stage":2001,"dna":10,"shards":50,"bones":18000,"health":240,"attack":14.0,"interval":1.25,"speed":6.1,"body":"large","visual":"stalker","diet":"Carnivore","tags":["Tank","Hunter"]},
	{"id":"ironjaw","species_id":"hybrid-ironjaw","name":"Ironhide","source_boss":"ironjaw-abomination","source_name":"Ironjaw Abomination","role":"Guardian","ability_id":"iron_carapace","ability_name":"Iron Carapace","ability":"Reduce incoming enemy attack damage by 50% for 5 seconds.","cooldown":24,"stage":3001,"dna":12,"shards":65,"bones":26000,"health":300,"attack":13.0,"interval":1.35,"speed":5.5,"body":"large","visual":"alpha","diet":"Carnivore","tags":["Guardian","Tank"]},
	{"id":"void-stalker","species_id":"hybrid-void-stalker","name":"Nightfall","source_boss":"void-stalker","source_name":"Void Stalker","role":"Apex","ability_id":"rift_frenzy","ability_name":"Rift Frenzy","ability":"Blink to a safe angle and strike three times for 0.55× damage per hit.","cooldown":20,"stage":4001,"dna":14,"shards":80,"bones":36000,"health":170,"attack":20.0,"interval":0.85,"speed":8.4,"body":"medium","visual":"raptor","diet":"Carnivore","tags":["Apex","Ambusher"]},
	{"id":"frosthowl","species_id":"hybrid-frosthowl","name":"Frostbane","source_boss":"frosthowl-leviathan","source_name":"Frosthowl Leviathan","role":"Support","ability_id":"shattering_howl","ability_name":"Shattering Howl","ability":"In a 6 metre radius, reduce enemy damage by 20% and movement speed by 30% for 6 seconds.","cooldown":22,"stage":5001,"dna":16,"shards":95,"bones":50000,"health":230,"attack":15.0,"interval":1.15,"speed":6.0,"body":"large","visual":"alpha","diet":"Carnivore","tags":["Support","Guardian"]}
]

static func all_hybrids()->Array:return HYBRIDS.duplicate(true)
static func hybrid(id:String)->Dictionary:
	for value in HYBRIDS:
		if id in [str(value.id),str(value.species_id)]:return value.duplicate(true)
	return {}
static func hybrid_for_boss(id:String)->Dictionary:
	for value in HYBRIDS:
		if str(value.source_boss)==id:return value.duplicate(true)
	return {}
static func hybrid_cost(id:String)->Dictionary:
	var value:=hybrid(id)
	return {} if value.is_empty() else {"dna":int(value.dna),"mutation_shards":int(value.shards),"bones":int(value.bones)}
static func dna_ids()->Array[String]:
	var out:Array[String]=[]
	for value in HYBRIDS:out.append(str(value.id))
	return out
static func species_ids()->Array[String]:
	var out:Array[String]=[]
	for value in HYBRIDS:out.append(str(value.species_id))
	return out
static func valid_source_boss(id:String)->bool:return not hybrid_for_boss(id).is_empty()

