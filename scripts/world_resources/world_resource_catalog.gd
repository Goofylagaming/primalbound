class_name WorldResourceCatalog
extends RefCounted
## Edition 1 is immutable placement identity. Resource save map keys are 1-based;
## ExpeditionCatalog and settlement stock retain their existing 0-based IDs.
const EDITION := 1
const IDS := ["mosswood", "mosswood-fibre", "flint", "river-reed", "ash-ore", "ancient-fragment"]
const HOTSPOTS := ["reed-bed-0", "ash-vein-0", "old-growth-grove-0", "ancient-quarry-0", "fossil-bed-0",
	"fossil-quarry-0", "amber-bonebed-0", "titan-graveyard-0", "advanced-reedbed-0", "deep-ash-seam-0", "relic-excavation-0"]
const MINERAL := ["lava", "stone", "crystal", "ice", "rift", "bones", "ruins"]
const WET := ["marsh", "coast", "forest", "ruins"]
const RESPAWN := {"common":30.0, "regional":60.0, "rare":180.0}

static func definition(id:String)->Dictionary:
 var index:=IDS.find(id)
 if index<0:return {}
 return {"resource_id":id,"display_name":["Mosswood","Mosswood Fibre","Flint","River Reed","Ash Ore","Ancient Fragment"][index],
  "inventory_item":["Mosswood","Mosswood Fibre","Flint","River Reed","Ash Ore","Ancient Fragment"][index],
  "skill":["Woodcraft","Foraging","Quarrying","Foraging","Quarrying","Quarrying"][index],
  "biome_kinds":WET if index==3 else (MINERAL if index==4 else []),
  "visual_family":["timber","fern","stone","reed","ash","relic"][index],
  "respawn_class":"common" if index<3 else ("rare" if index==5 else "regional"),"base_yield":1,"hotspot_yield":2}

static func from_item(item:String)->String:
 for id in IDS:
  if definition(id).inventory_item==item:return id
 return ""

static func respawn(id:String)->float:
 return float(RESPAWN[definition(id).respawn_class])

static func key(tier:int,region:int)->String:
 return str(ExpeditionCatalog.map_id(tier,region)+1)

static func valid_map_key(value:Variant)->bool:
 return value is String and value.is_valid_int() and str(int(value))==value and int(value)>=1 and int(value)<=200

static func valid_node(id:String,map_key:String)->bool:
 if not valid_map_key(map_key):return false
 if id in ["town_fibre","town_wood","town_flint","relic_a","relic_b"]:return true
 for site in ["fossil_quarry", "amber_bonebed", "titan_graveyard", "advanced_reedbed", "deep_ash_seam", "relic_excavation"]:
  for index in range(3):
   if id=="m28_%s_%d"%[site,index]:return true
 for i in range(5):
  for j in range(2):
   if id=="r%d_%d"%[i,j]:return true
 var map_id:=int(map_key)-1
 var tier:=1+int(map_id/20);var region:=map_id%20
 for i in range(FrontierHomesteadCatalog.extra_resource_count(tier)):
  if id=="homestead_%d_%d_%d"%[tier,region,i]:return true
 for resource in IDS:
  for i in range(64):
   if id=="wr_e1_%s_%d"%[resource,i]:return true
 return false

static func pool(kind:String)->Array:
 match kind:
  "forest","savanna":return ["mosswood-fibre","mosswood","mosswood-fibre","flint"]
  "marsh":return ["river-reed","mosswood-fibre","river-reed","mosswood"]
  "coast":return ["river-reed","flint","river-reed","mosswood"]
  _:return ["ash-ore","flint","ash-ore","flint"]

static func hotspot(kind:String,map_id:int)->String:
 if kind in ["marsh","coast"]:return "reed-bed-0"
 if kind in ["forest","savanna"]:return "old-growth-grove-0"
 if kind=="bones":return "fossil-bed-0"
 if kind=="ruins" or (kind=="stone" and map_id%2==0):return "ancient-quarry-0"
 return "ash-vein-0"
