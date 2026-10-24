class_name MutantCatalog
extends RefCounted
## Frozen M25 Guardian profiles. IDs intentionally match M24 hybrid DNA sources.

const BOSS_IDS:=["two-headed-tyrant","rex-raptor-chimera","abyss-splicer","ironjaw-abomination","void-stalker","frosthowl-leviathan"]
const PROFILES:=[
	{"id":"two-headed-tyrant","name":"Two-Headed Tyrant","region":6,"biome":"Savanna","frontier":1001,"threat":1.42,"reward_bonus":1.48,"sets":["twinfang"],"mechanic":"Alternating bites; two warning cones, the second tracking your escape direction.","ability_name":"Twin Fang Barrage"},
	{"id":"rex-raptor-chimera","name":"Rex–Raptor Chimera","region":0,"biome":"Forest","frontier":1001,"threat":1.49,"reward_bonus":1.55,"sets":["twinfang","lifebloom"],"mechanic":"Veil warning, safe flank reposition and a pounce line; a late feint precedes the real pounce.","ability_name":"Predator Veil"},
	{"id":"abyss-splicer","name":"Abyss Splicer","region":2,"biome":"Marsh","frontier":2001,"threat":1.46,"reward_bonus":1.50,"sets":["ironhide","venomheart"],"mechanic":"Visible pools slow and damage; additional tighter pools appear below 40% health.","ability_name":"Venom Tide"},
	{"id":"ironjaw-abomination","name":"Ironjaw Abomination","region":4,"biome":"Stone","frontier":3001,"threat":1.55,"reward_bonus":1.63,"sets":["ironhide"],"mechanic":"Armoured and exposed cycles; a marked crushing slam gains an outward shockwave late.","ability_name":"Iron Carapace"},
	{"id":"void-stalker","name":"Void Stalker","region":14,"biome":"Prime Rift","frontier":4001,"threat":1.48,"reward_bonus":1.51,"sets":["venomheart"],"mechanic":"Marked rift relocation and three rapid strikes; attack speed rises at 70% and 35%.","ability_name":"Rift Frenzy"},
	{"id":"frosthowl-leviathan","name":"Frosthowl Leviathan","region":3,"biome":"Ice","frontier":5001,"threat":1.52,"reward_bonus":1.57,"sets":["lifebloom"],"mechanic":"Expanding howl fractures targets; frost zones slow, with four extra zones in its final phase.","ability_name":"Shattering Howl"}
]
const SETS:={
	"twinfang":{"name":"Twinfang","two":"+12% Attack","three":"Every third qualifying direct attack deals +25% current Attack."},
	"ironhide":{"name":"Ironhide","two":"+15% HP","three":"Reduce incoming enemy attack damage by 10%; environmental damage is excluded."},
	"venomheart":{"name":"Venomheart","two":"+8% Attack and HP","three":"Each eligible direct strike deals an immediate +12% Attack bonus; damage-over-time cannot proc it."},
	"lifebloom":{"name":"Lifebloom","two":"+12% HP","three":"On a successful attack, heal the most injured living party member by up to 2% of wearer max HP (4s cooldown). No revive or overheal."}
}

static func profile(id:String)->Dictionary:
	for value in PROFILES:
		if str(value.id)==id:
			var out:Dictionary=value.duplicate(true)
			out.display_name=str(value.name);out.unlock_frontier=int(value.frontier);out.special=str(value.mechanic)
			out.source_sets=value.sets.duplicate(true);out.home_biome=str(value.biome)
			return out
	return {}
static func all_profiles()->Array:
	var out:Array=[]
	for value in PROFILES:out.append(profile(str(value.id)))
	return out
static func sets_for_boss(id:String)->Array:return profile(id).get("sets",[]).duplicate(true)
static func hybrid_dna_amount(id:String)->int:
	var hybrid:=GeneticsCatalog.hybrid_for_boss(id)
	return int(hybrid.get("dna",0))
static func unlocked(id:String,state:ExpeditionState)->bool:
	var p:=profile(id)
	return not p.is_empty() and state.frontier>=int(p.frontier) and state.earned_tier()>=2
static func reward_for(id:String,tier:int,rng:RandomNumberGenerator)->Dictionary:
	var p:=profile(id)
	if p.is_empty() or tier<2 or tier>10:return {}
	var candidates:Array=p.sets
	var set_id:=str(candidates[rng.randi_range(0,candidates.size()-1)])
	var slots:=["fang","carapace","talisman"]
	var slot:=str(slots[rng.randi_range(0,slots.size()-1)])
	var piece_tier:=tier
	var bones:=floori(500.0*tier*float(p.reward_bonus))
	return {"bones":bones,"mutation_shards":4+tier,"ancient_fragments":1+floori(float(tier)/3.0),"prime_essence":1,"dna":hybrid_dna_amount(id),"set_id":set_id,"slot":slot,"tier":piece_tier}

