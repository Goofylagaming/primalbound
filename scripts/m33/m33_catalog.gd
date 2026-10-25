class_name M33Catalog
extends RefCounted
## M33 palaeontology identity, collection and museum progression.

const EDITION := 1
const MAX_SPECIMENS := 100000
const MAX_MAPS := 200
const FOSSIL_SITES := ["fossil-quarry-0", "amber-bonebed-0", "titan-graveyard-0", "relic-excavation-0"]
const TROPHY_THRESHOLDS := [3, 7, 14, 21]
const TROPHY_NAMES := ["Curator", "Field Researcher", "Palaeontologist", "Keeper of Ages"]

const NOTES := {
	"tyrannosaurus":{"period":"Late Cretaceous","note":"A deep skull and robust teeth mark this large predator."},
	"allosaurus":{"period":"Late Jurassic","note":"A three-fingered hand and blade-like teeth distinguish this hunter."},
	"carnotaurus":{"period":"Late Cretaceous","note":"Paired brow horns sit above a short skull and unusually small forelimbs."},
	"ceratosaurus":{"period":"Late Jurassic","note":"A nasal horn and small bony scutes identify this predator."},
	"deinosuchus":{"period":"Late Cretaceous","note":"A broad crocodilian jaw and heavy body scutes fit a waterline ambusher."},
	"dilophosaurus":{"period":"Early Jurassic","note":"Two raised cranial crests give this slender hunter its distinctive profile."},
	"herrerasaurus":{"period":"Late Triassic","note":"The pelvis and hindlimbs show an early, agile two-legged predator."},
	"omniraptor":{"period":"Field Guide record","note":"Feather impressions and a curved hind claw point to a fast pack hunter."},
	"troodon":{"period":"Late Cretaceous","note":"Large eye sockets and a narrow tooth row distinguish this small hunter."},
	"pteranodon":{"period":"Late Cretaceous","note":"A long wing finger and cranial crest identify this flying reptile."},
	"diabloceratops":{"period":"Late Cretaceous","note":"A deep neck frill and prominent brow horns form a defensive display."},
	"dryosaurus":{"period":"Late Jurassic","note":"Light hindlimb bones and a long tail suit a quick-running grazer."},
	"tenontosaurus":{"period":"Early Cretaceous","note":"A strong shoulder and long tail support a sturdy, mobile herbivore."},
	"maiasaura":{"period":"Late Cretaceous","note":"Duck-billed remains and nesting grounds suggest a social herd animal."},
	"pachycephalosaurus":{"period":"Late Cretaceous","note":"A thickened domed skull is the clearest feature in this collection."},
	"stegosaurus":{"period":"Late Jurassic","note":"Paired back plates and a spiked tail make a distinctive defensive display."},
	"triceratops":{"period":"Late Cretaceous","note":"Three facial horns and a broad frill mark this heavy ceratopsian."},
	"deinocheirus":{"period":"Late Cretaceous","note":"Elongated forelimbs, large claws and a broad bill define this unusual giant."},
	"gallimimus":{"period":"Late Cretaceous","note":"Long hindlimbs and a lightweight pelvis belong to a swift runner."},
	"hypsilophodon":{"period":"Early Cretaceous","note":"Small, light bones and long hindlimbs suit an agile grazer."},
	"beipiaosaurus":{"period":"Early Cretaceous","note":"Long filament impressions and oversized claws identify this feathered plant-eater."}
}

static func valid_species(id:String)->bool:
	return id in FieldGuideCatalog.ORDER

static func specimen_for_excavation(site_id:String,map_id:int,node_id:String)->String:
	var site_index:=FOSSIL_SITES.find(site_id)
	if site_index<0 or map_id<0 or map_id>=MAX_MAPS:return ""
	var node_suffix:=node_id.get_slice("_",node_id.get_slice_count("_")-1)
	if not node_suffix.is_valid_int():return ""
	var node_index:=posmod(int(node_suffix),3)
	var species_index:=posmod(map_id*7+node_index*3+site_index*5,FieldGuideCatalog.ORDER.size())
	return FieldGuideCatalog.ORDER[species_index]

static func species_name(id:String)->String:
	return str(FieldGuideCatalog.profile(id).get("name",id.capitalize()))

static func note(id:String)->Dictionary:
	if not valid_species(id):return {}
	var out:Dictionary=NOTES.get(id,{}).duplicate(true)
	out["name"]=species_name(id)
	return out

static func trophy_count(researched_count:int)->int:
	var count:=0
	for threshold in TROPHY_THRESHOLDS:
		if researched_count>=int(threshold):count+=1
	return count

static func display_capacity(archive_level:int)->int:
	return 2+2*clampi(archive_level,0,3)
