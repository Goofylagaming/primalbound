class_name FieldGuideCatalog
extends RefCounted
## M19 Explorer Field Guide. Stable species IDs mirror the existing Web registry.

const ORDER:Array[String]=[
 "tyrannosaurus","allosaurus","carnotaurus","ceratosaurus","deinosuchus","dilophosaurus","herrerasaurus",
 "omniraptor","troodon","pteranodon","diabloceratops","dryosaurus","tenontosaurus","maiasaura",
 "pachycephalosaurus","stegosaurus","triceratops","deinocheirus","gallimimus","hypsilophodon","beipiaosaurus"
]

const DATA:Dictionary={
 "tyrannosaurus":{"name":"Tyrannosaurus","diet":"Carnivore","role":"Apex","social":"Solo / Pack","abilities":["Apex Bite","Territory Roar"],"description":"A dominant apex hunter built around pressure, presence and decisive strikes.","hybrid":false},
 "allosaurus":{"name":"Allosaurus","diet":"Carnivore","role":"Hunter","social":"Solo / Pack","abilities":["Rending Bite","Pursuit"],"description":"A mobile hunter that excels at sustained pressure and coordinated attacks.","hybrid":false},
 "carnotaurus":{"name":"Carnotaurus","diet":"Carnivore","role":"Scout","social":"Solo / Pack","abilities":["Rush","Hooking Bite"],"description":"A fast predator that trades staying power for explosive movement.","hybrid":false},
 "ceratosaurus":{"name":"Ceratosaurus","diet":"Carnivore","role":"Scavenger","social":"Solo / Pack","abilities":["Carrion Sense","Septic Bite"],"description":"A resilient scavenger comfortable around contested kills and rough terrain.","hybrid":false},
 "deinosuchus":{"name":"Deinosuchus","diet":"Carnivore","role":"Aquatic Apex","social":"Solo / Group","abilities":["Ambush Lunge","Death Roll"],"description":"A patient waterline ambusher that punishes careless crossings.","hybrid":false},
 "dilophosaurus":{"name":"Dilophosaurus","diet":"Carnivore","role":"Pursuer","social":"Solo / Pack","abilities":["Venom Mark","Night Pursuit"],"description":"An adaptable pursuit hunter that wears prey down over time.","hybrid":false},
 "herrerasaurus":{"name":"Herrerasaurus","diet":"Carnivore","role":"Small Hunter","social":"Solo / Pack","abilities":["Quick Strike","Brush Stalk"],"description":"A nimble small hunter built around stealth and opportunistic attacks.","hybrid":false},
 "omniraptor":{"name":"Omniraptor","diet":"Carnivore","role":"Pack Hunter","social":"Pack","abilities":["Pounce","Pack Rally"],"description":"A flexible pack predator that controls space through mobility and teamwork.","hybrid":false},
 "troodon":{"name":"Troodon","diet":"Carnivore","role":"Small Pack Hunter","social":"Pack","abilities":["Venom Jab","Pack Chorus"],"description":"A small social predator that becomes increasingly dangerous in numbers.","hybrid":false},
 "pteranodon":{"name":"Pteranodon","diet":"Carnivore","role":"Flying Scout","social":"Solo / Group","abilities":["Soar","Dive Snatch"],"description":"A long-range aerial scout suited to coastlines, rivers and rapid travel.","hybrid":false},
 "diabloceratops":{"name":"Diabloceratops","diet":"Herbivore","role":"Defender","social":"Herd","abilities":["Horn Rush","Herd Guard"],"description":"A horned defender that holds ground and protects nearby allies.","hybrid":false},
 "dryosaurus":{"name":"Dryosaurus","diet":"Herbivore","role":"Small Grazer","social":"Herd","abilities":["Burst Sprint","Warning Call"],"description":"A quick grazer that survives by detecting danger early and moving first.","hybrid":false},
 "tenontosaurus":{"name":"Tenontosaurus","diet":"Herbivore","role":"Grazer","social":"Herd","abilities":["Tail Sweep","Brace"],"description":"A dependable herd dinosaur with strong close-range defensive tools.","hybrid":false},
 "maiasaura":{"name":"Maiasaura","diet":"Herbivore","role":"Herd Support","social":"Herd","abilities":["Herd Rally","Nest Guard"],"description":"A social herd species built around cooperation, awareness and travel.","hybrid":false},
 "pachycephalosaurus":{"name":"Pachycephalosaurus","diet":"Herbivore","role":"Brawler","social":"Herd","abilities":["Headbutt","Brace Charge"],"description":"A compact brawler that turns momentum and a reinforced skull into defence.","hybrid":false},
 "stegosaurus":{"name":"Stegosaurus","diet":"Herbivore","role":"Heavy Defender","social":"Herd","abilities":["Thagomizer Sweep","Defensive Turn"],"description":"A heavily defended herbivore whose tail controls a wide area.","hybrid":false},
 "triceratops":{"name":"Triceratops","diet":"Herbivore","role":"Apex Defender","social":"Herd","abilities":["Horn Charge","Bulwark"],"description":"A massive herd defender able to meet the largest threats head-on.","hybrid":false},
 "deinocheirus":{"name":"Deinocheirus","diet":"Omnivore","role":"Wetland Giant","social":"Herd","abilities":["Heavy Swipe","Wetland Forage"],"description":"A huge wetland specialist combining reach, mass and flexible feeding.","hybrid":false},
 "gallimimus":{"name":"Gallimimus","diet":"Herbivore","role":"Scout","social":"Herd","abilities":["Fleet Step","Herd Scout"],"description":"A quick-footed scout built for distance and awareness.","hybrid":false},
 "hypsilophodon":{"name":"Hypsilophodon","diet":"Herbivore","role":"Small Forager","social":"Colony","abilities":["Dart","Distraction Call"],"description":"A small alert species that survives through awareness and rapid repositioning.","hybrid":false},
 "beipiaosaurus":{"name":"Beipiaosaurus","diet":"Omnivore","role":"Forager","social":"Solo / Group","abilities":["Forage Dive","Defensive Claw"],"description":"A curious omnivorous forager comfortable around water and mixed food sources.","hybrid":false}
}

# World companion IDs only map when a real shared Web species ID exists.
const COMPANION_SPECIES:Dictionary={"ember":"omniraptor","cinder":"tyrannosaurus"}
const UNMAPPED_COMPANIONS:Array[String]=["tide"]
const RESEARCH_EVENTS:Array[String]=["seen","tracks","nest","fought","defeated","recruited","hatched","mutant"]

static func valid_id(id:String)->bool:return DATA.has(id)

static func profile(id:String)->Dictionary:
 if not valid_id(id):return {}
 var d:Dictionary=(DATA[id] as Dictionary).duplicate(true)
 d["id"]=id
 return d

static func companion_species(companion_id:String)->String:
 return str(COMPANION_SPECIES.get(companion_id,""))

static func species_for_map(map_id:int,index:int)->String:
 if ORDER.is_empty():return ""
 return ORDER[wrapi(map_id*2+index,0,ORDER.size())]

static func clue_kind(index:int)->String:return "tracks" if index%2==0 else "nest"

static func ability_text(id:String)->String:
 var d:=profile(id)
 if d.is_empty():return "Unknown"
 return " / ".join(PackedStringArray(d.abilities))

static func status_label(entry:Dictionary)->String:
 if bool(entry.get("mastered",false)):return "MASTERED"
 if bool(entry.get("hatched",false)):return "HATCHED"
 if bool(entry.get("recruited",false)):return "RECRUITED"
 if bool(entry.get("defeated",false)):return "DEFEATED"
 if bool(entry.get("fought",false)):return "FOUGHT"
 if bool(entry.get("tracks",false)) or bool(entry.get("nest",false)):return "STUDIED"
 if bool(entry.get("seen",false)):return "SIGHTED"
 return "MISSING"
