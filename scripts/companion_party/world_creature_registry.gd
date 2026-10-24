class_name WorldCreatureRegistry
extends RefCounted
## World identities remain distinct from Web Field Guide species.

const LEGACY := {
	"ember": {"species_id":"world-velociraptor", "name":"Ember", "health":100, "attack":6.0, "attack_interval":1.0, "move_speed":9.5, "tags":["Scout","Support","Striker"], "abilities":["Pack Rally"],"diet":"Carnivore","body":"small","visual":"raptor"},
	"cinder": {"species_id":"tyrannosaurus", "name":"Cinder", "health":180, "attack":12.0, "attack_interval":1.45, "move_speed":8.2, "tags":["Brawler","Guardian","Tank"], "abilities":["Breaker Bite"],"diet":"Carnivore","body":"large","visual":"alpha"},
	"tide": {"species_id":"world-austroraptor", "name":"Tide", "health":90, "attack":4.5, "attack_interval":0.62, "move_speed":10.8, "tags":["Hunter","Ambusher","Scout"], "abilities":["Hamstring"],"diet":"Carnivore","body":"small","visual":"stalker"}
}

static func valid_species(id:String)->bool:
	if id in ["world-velociraptor", "tyrannosaurus", "world-austroraptor"]: return true
	if id in GeneticsCatalog.species_ids():return true
	return id in FieldGuideCatalog.ORDER

static func legacy_species(id:String)->String:
	return str(LEGACY.get(id,{}).get("species_id",""))

static func visual_role_for_species(id:String)->String:
	match id:
		"deinosuchus":return "crocodile"
		"triceratops","diabloceratops":return "ceratopsian"
		"stegosaurus":return "stegosaur"
		"pteranodon":return "pterosaur"
		"deinocheirus":return "deinocheirus"
		"tyrannosaurus","hybrid-twin-rex","hybrid-ironjaw","hybrid-frosthowl":return "alpha"
		"world-austroraptor":return "stalker"
		_:return "raptor"

static func profile(id:String)->Dictionary:
	var hybrid:=GeneticsCatalog.hybrid(id)
	if not hybrid.is_empty():
		hybrid.attack_interval=float(hybrid.interval);hybrid.move_speed=float(hybrid.speed)
		hybrid.abilities=[str(hybrid.ability_name)]
		hybrid.visual_role=str(hybrid.get("visual","raptor"))
		return hybrid
	for legacy_id in LEGACY:
		if str(LEGACY[legacy_id].species_id)!=id:continue
		var legacy:Dictionary=LEGACY[legacy_id].duplicate(true)
		if id in FieldGuideCatalog.ORDER:
			var shared:=FieldGuideCatalog.profile(id)
			legacy.name=str(shared.get("name",legacy.name));legacy.diet=str(shared.get("diet",legacy.diet))
			legacy.role=str(shared.get("role",legacy.tags[0]));legacy.abilities=shared.get("abilities",legacy.abilities).duplicate(true)
		else:
			legacy.name="Velociraptor" if id=="world-velociraptor" else "Austroraptor"
			legacy.role=str(legacy.tags[0])
		legacy.visual_role=visual_role_for_species(id)
		return legacy
	if id in FieldGuideCatalog.ORDER:
		var data:=FieldGuideCatalog.profile(id)
		var role:=str(data.get("role",""));var body:="small" if id in ["pteranodon","troodon","hypsilophodon","dryosaurus","herrerasaurus"] else "large" if id in ["tyrannosaurus","deinosuchus","stegosaurus","triceratops","deinocheirus"] else "medium"
		var visual_role:=visual_role_for_species(id)
		return {"species_id":id,"name":str(data.get("name",id.capitalize())),"health":100,"attack":12.0,"attack_interval":1.0,"move_speed":6.0,"tags":[role] if not role.is_empty() else [],"role":role,"abilities":data.get("abilities",[]).duplicate(true),"body":body,"diet":str(data.get("diet","Omnivore")),"visual":visual_role,"visual_role":visual_role}
	return {}

static func diet(id:String)->String:
	return str(profile(id).get("diet","omnivore"))

static func body_class(id:String)->String:
	return str(profile(id).get("body","medium"))

static func base_health(id:String)->float:
	return float(profile(id).get("health",100))

static func base_attack(id:String)->float:
	return float(profile(id).get("attack",10.0))

static func mission_tags(id:String)->Array:
	return profile(id).get("tags",[]).duplicate()
