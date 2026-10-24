class_name MissionLodgeCatalog
extends RefCounted
## Edition 1 World cargo, with the final Web parity gates and bonus rules.
const IDS := ["fernwood", "fossil", "supply", "guardian-recon", "amber-trail", "ancient-quarry", "riftwatch", "prime-frontier"]
const NAMES := ["Fernwood Foraging", "Fossil Recovery", "Outpost Supply Run", "Guardian Reconnaissance", "Amber Trail Survey", "Ancient Quarry", "Riftwatch Patrol", "Prime Frontier"]
const MINUTES := [15, 30, 60, 120, 240, 480, 240, 480]
const FRONTIERS := [1, 51, 251, 1001, 2001, 4001, 6001, 8001]
const COMPLETED := [0, 0, 0, 0, 10, 20, 35, 50]
const BONES := [40, 120, 240, 600, 1200, 2800, 3600, 8000]
const TAGS := [["Support", "Forager", "Scout"], ["Tank", "Brawler", "Guardian"], ["Defender", "Guardian", "Support"], ["Hunter", "Ambusher", "Scout"], ["Scout", "Support", "Hunter"], ["Guardian", "Tank", "Brawler"], ["Defender", "Ambusher", "Striker"], ["Apex", "Hunter", "Guardian"]]
const LEGACY_TAGS := {"ember":["Scout", "Support", "Striker"], "cinder":["Brawler", "Guardian", "Tank"], "tide":["Hunter", "Ambusher", "Scout"]}
const CARGO := [
 {"Mosswood Fibre":6, "River Reed":2}, {"Flint":4},
 {"Mosswood":4, "Mosswood Fibre":6, "Flint":4},
 {"Mosswood Fibre":6, "Flint":6, "Ash Ore":2},
 {"River Reed":8, "Ancient Fragment":1},
 {"Flint":24, "Ash Ore":12, "Ancient Fragment":2},
 {"Ash Ore":10, "River Reed":4, "Ancient Fragment":2},
 {"Ash Ore":16, "River Reed":10, "Ancient Fragment":4}]
const WALLET_CAPS := {"bones":100000000, "prime_essence":1000000, "mutation_shards":1000000}

static func valid_route(id:String)->bool:return id in IDS
static func route(id:String)->Dictionary:
 var i:=IDS.find(id)
 if i<0:return {}
 return {"id":id, "name":NAMES[i], "duration_seconds":MINUTES[i]*60, "frontier":FRONTIERS[i], "completed":COMPLETED[i], "tags":TAGS[i].duplicate(), "reward":base_reward(id)}
static func all_routes()->Array[Dictionary]:
 var out:Array[Dictionary]=[]
 for id in IDS:out.append(route(id))
 return out
static func route_unlocked(state, id:String)->bool:
 var r:=route(id)
 return not r.is_empty() and state.frontier>=r.frontier and state.mission_lodge.completed_total>=r.completed
static func preferred_tags(id:String)->Array[String]:
 var out:Array[String]=[]
 if valid_route(id):out.assign(TAGS[IDS.find(id)])
 return out
static func base_reward(id:String)->Dictionary:
 var i:=IDS.find(id)
 return {} if i<0 else {"bones":BONES[i], "cargo":CARGO[i].duplicate(true)}
static func reward(id:String, bonus:int)->Dictionary:
 var out:=base_reward(id)
 if out.is_empty():return out
 out.bones=int(out.bones*(100+bonus)/100)
 for item in out.cargo:out.cargo[item]=maxi(1,int(out.cargo[item]*(100+bonus)/100))
 return out
