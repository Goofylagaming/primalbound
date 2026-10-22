class_name CampaignCatalog
extends RefCounted
## Read-only design snapshot of the web campaign at 5cc9930.
## Stage numbers are campaign encounters, not explorer XP levels.
const STAGES_PER_BIOME := 50
const STAGES_PER_TIER := 1000
const TIERS := 10
const PLAYABLE_REGIONS := 3
const PLAYABLE_STAGES := 150
const NAMES := ["Verdant Expanse", "Ashen Badlands", "Drowned Delta", "Frostfang Reach", "Obsidian Crown", "Crystalline Caverns", "Sunfire Savanna", "Shattered Coast", "Thunderhead Highlands", "Twilight Mangroves", "Bonegrave Wastes", "Celestial Plateau", "Verdigris Abyss", "Stormscar Archipelago", "Eternal Prime Rift", "Amber Temple", "Ironroot Jungle", "Sulfur Maw", "Lunar Basin", "Primordial Throne"]
const IDS := ["verdant-expanse", "ashen-badlands", "drowned-delta", "frostfang-reach", "obsidian-crown", "crystalline-caverns", "sunfire-savanna", "shattered-coast", "thunderhead-highlands", "twilight-mangroves", "bonegrave-wastes", "celestial-plateau", "verdigris-abyss", "stormscar-archipelago", "eternal-prime-rift", "amber-temple", "ironroot-jungle", "sulfur-maw", "lunar-basin", "primordial-throne"]
const TIER_NAMES := ["The Wildlands", "Savage Reawakening", "Ancient Dominion", "Prime Ascension", "The Sovereigns", "Extinction Storm", "The First Ancients", "Oblivion Rift", "Apex Eternity", "Primalbound Zenith"]
const TOWNS := ["Mosswatch", "Cinderrest", "Reedhaven"]
const DUNGEONS := ["Rootbound Catacombs", "Embervault", "The Sunken Archive"]
const SPECIALS := ["Sanctuary Grove", "Fossil Observatory", "Tideglass Shrine"]
const MOB_NAMES := [
	["Wild Compys", "Raptor Pack", "Thicket Stalkers", "Armoured Stego"],
	["Scorched Ceratosaurus", "Searing Raptor", "Cinder Carnotaurus", "Ashen Diabloceratops"],
	["Marsh Troodon", "Beipiaosaurus Flock", "Baryonyx Hunter", "River Stalkers"]
]
const GUARDIANS := [
	["Alpha Carnotaurus", "Grove Guardian", "Ancient Triceratops", "Elder Allosaurus", "Prime Giganotosaurus"],
	["Infernal Allosaurus", "Firecrest Therizinosaurus", "Blazing Giganotosaurus", "Volcanic Ankylosaurus", "Ember Tyrant Rex"],
	["Sunken Suchomimus", "Deepwater Spinosaurus", "Ancient Deinosuchus", "Tidebreaker Giganotosaurus", "Abyssal Deinosuchus"]
]
const ROUTES := [
	["Fernway Trail", "Canopy Crossing", "Stoneback Rise", "Elderwood Hollow", "Primeheart Sanctum"],
	["Cinder Approach", "Basalt Crossing", "Redstone Ridge", "Ashfall Basin", "Tyrant's Caldera"],
	["Reedbank Trail", "Floodplain Crossing", "Mangrove Reach", "Drowned Ruins", "Abyssal Causeway"]
]
const CAMP_POINTS := [Vector3(-19,0,12), Vector3(32,0,26), Vector3(57,0,-14), Vector3(6,0,-50), Vector3(-42,0,-43)]
const TOWN_SPAWN := Vector3(-49,0.3,45)
const DUNGEON_POINT := Vector3(58,0,-58)
const SPECIAL_POINT := Vector3(-65,0,4)
# Original geography inspired by the supplied map's connected-landmass layout.
# Pixel-independent chart coordinates, 900 x 550; not copied RuneScape geography.
const ATLAS_POINTS := [Vector2(390,327),Vector2(230,238),Vector2(581,400),Vector2(465,105),Vector2(345,167),Vector2(520,206),Vector2(260,395),Vector2(678,438),Vector2(604,170),Vector2(676,313),Vector2(158,320),Vector2(535,61),Vector2(420,439),Vector2(783,397),Vector2(752,235),Vector2(365,245),Vector2(471,346),Vector2(202,158),Vector2(638,85),Vector2(713,150)]
const LINKS := [[0,1],[0,2],[0,6],[0,15],[0,16],[0,12],[1,4],[1,10],[1,17],[2,7],[2,9],[2,16],[3,4],[3,5],[3,11],[4,15],[5,8],[5,16],[6,10],[6,12],[7,13],[8,9],[8,18],[8,19],[9,14],[11,18],[13,14],[14,19],[17,4],[18,19]]

static func position(stage: int) -> Dictionary:
	if stage < 1 or stage > TIERS * STAGES_PER_TIER:
		return {}
	var local := (stage-1) % STAGES_PER_TIER
	return {"tier": (stage-1)/STAGES_PER_TIER+1, "biome":local/STAGES_PER_BIOME, "level":local%STAGES_PER_BIOME+1, "global":stage, "guardian":stage%10==0}

static func encounter(stage: int) -> Dictionary:
	var p := position(stage)
	if p.is_empty() or stage > PLAYABLE_STAGES:
		return {}
	var b := int(p.biome)
	var local := int(p.level)
	var guardian: bool = p.guardian
	var title: String = GUARDIANS[b][(local-1)/10] if guardian else MOB_NAMES[b][(local-1+b)%4]
	# Deliberately independent 3D balancing, not copied web stats or rewards.
	return {"stage":stage,"biome":b,"level":local,"group":(local-1)/10,"name":title,"boss":guardian,
		"hp":(85.0+local*0.8+b*18) if guardian else (30.0+local*0.35+b*9),
		"damage":(7.0+b*1.2) if guardian else (3.0+b*0.8),
		"coins":(35+local+b*20) if guardian else (8+b*4+local/5)}

static func town_open(index: int) -> bool:
	return index >= 0 and index < PLAYABLE_REGIONS
