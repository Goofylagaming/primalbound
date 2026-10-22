class_name ExpeditionCatalog
extends RefCounted
## 200 deterministic regional maps, generated on demand; 50 encounters per map.
const TIERS := 10
const REGIONS := 20
const STAGES_PER_REGION := 50
const TOTAL_STAGES := 10000
const NAMES := CampaignCatalog.NAMES
const TIER_NAMES := CampaignCatalog.TIER_NAMES
const TOWNS := ["Mosswatch", "Cinderrest", "Reedhaven", "Snowveil", "Blackspire", "Glimmerhold", "Dawncamp", "Saltwatch", "Stormperch", "Duskwater", "Bonegate", "Skyrest", "Deepgrove", "Windharbour", "Riftwatch", "Amberfall", "Ironbough", "Sulfurpost", "Moonwell", "Firstlight"]
const DUNGEONS := ["Rootbound Catacombs", "Embervault", "The Sunken Archive", "Icebound Grotto", "Obsidian Hall", "Prism Vault", "Sunken Sundial", "Tidal Crypt", "Thunder Cairn", "Twilight Hollow", "Ossuary", "Starfall Sanctum", "Verdigris Tomb", "Stormcellar", "Fractured Vault", "Amber Reliquary", "Rootforge", "Fumarole Chamber", "Moonlit Catacomb", "Primordial Hall"]
const SPECIALS := ["Sanctuary Grove", "Fossil Observatory", "Tideglass Shrine", "Frost Cairn", "Crown Monolith", "Prism Garden", "Sunstone Circle", "Shell Beacon", "Thunder Pillar", "Dusk Lantern", "Ancient Skeleton", "Sky Lens", "Mossbound Engine", "Storm Compass", "Prime Rift", "Amber Obelisk", "Ironroot Heart", "Sulfur Chimney", "Lunar Mirror", "First Egg Monument"]
const PALETTES := [["36513b", "657847", "33473e", "42644d", "forest"], ["463e39", "90735a", "5c4943", "55483e", "lava"], ["385b50", "7a9270", "465e63", "527c69", "marsh"], ["8faab0", "d4e2d5", "697f8c", "d8e4d8", "ice"], ["252c32", "4f505b", "4e495f", "3d3547", "stone"], ["3c485b", "677692", "536e7c", "8db9c8", "crystal"], ["8c7b40", "b8aa68", "93957b", "8a793c", "savanna"], ["697f75", "adb39a", "68828c", "7e8f89", "coast"], ["4e6357", "788a77", "63747e", "687d78", "stone"], ["32444a", "546e68", "4b4b66", "6d708f", "marsh"], ["756e57", "aaa18a", "7e796b", "c5bea1", "bones"], ["748a86", "b7c6ad", "728a9b", "a5c4bc", "crystal"], ["284a42", "477369", "3b645f", "508575", "forest"], ["526e66", "8ea097", "607e91", "8da7a9", "coast"], ["41374e", "74607f", "5c4c73", "b294ce", "rift"], ["756339", "b19b59", "8a7954", "d2ae51", "ruins"], ["2f4234", "526646", "3d5545", "436940", "forest"], ["5c5835", "9d9459", "797b51", "b9a952", "lava"], ["465169", "7e89a6", "596a86", "b4bfda", "ice"], ["635f43", "a59b69", "797e62", "dbc786", "ruins"]]
const LAYOUTS := [
	[Vector3(-19,0,12),Vector3(32,0,26),Vector3(57,0,-14),Vector3(6,0,-50),Vector3(-42,0,-43)],
	[Vector3(-30,0,8),Vector3(-41,0,-28),Vector3(1,0,-53),Vector3(43,0,-30),Vector3(51,0,22)],
	[Vector3(-12,0,29),Vector3(39,0,38),Vector3(49,0,-8),Vector3(5,0,-29),Vector3(-37,0,-50)],
	[Vector3(-28,0,9),Vector3(11,0,8),Vector3(48,0,25),Vector3(48,0,-27),Vector3(-9,0,-52)]
]
const ROUTE_SUFFIXES := ["Approach", "Crossing", "Rise", "Hollow", "Sanctum"]

static func valid_map(tier: int, region: int) -> bool:
	return tier >= 1 and tier <= TIERS and region >= 0 and region < REGIONS

static func map_id(tier: int, region: int) -> int:
	return (tier - 1) * REGIONS + region if valid_map(tier, region) else -1

static func first_stage(tier: int, region: int) -> int:
	return map_id(tier, region) * STAGES_PER_REGION + 1 if valid_map(tier, region) else -1

static func route_name(region: int, group: int) -> String:
	if region < 3: return CampaignCatalog.ROUTES[region][group]
	return TOWNS[region] + " " + ROUTE_SUFFIXES[group]

static func camps(tier: int, region: int) -> Array:
	# Keep the first three M5 maps' stage sites recognizable; vary later routes.
	if tier == 1 and region < 3: return CampaignCatalog.CAMP_POINTS.duplicate()
	var result: Array = []
	var rng := RandomNumberGenerator.new()
	rng.seed = 7001 + map_id(tier, region) * 7919
	var layout: Array = LAYOUTS[(region + tier - 1) % LAYOUTS.size()]
	for i in range(5):
		result.append(layout[i] + Vector3(rng.randi_range(-3,3), 0, rng.randi_range(-3,3)))
	return result

static func palette(region: int) -> Dictionary:
	var p: Array = PALETTES[region]
	return {"low":Color(p[0]),"high":Color(p[1]),"sky":Color(p[2]),"prop":Color(p[3]),"kind":p[4]}

static func encounter(stage: int) -> Dictionary:
	if stage < 1 or stage > TOTAL_STAGES: return {}
	var p := CampaignCatalog.position(stage)
	var b := int(p.biome)
	var t := int(p.tier)
	var local := int(p.level)
	var boss := bool(p.guardian)
	var prefix: String = ["Wild", "Ancient", "Prime", "Elder"][((local - 1) / 10) % 4]
	var names := ["Raptor", "Ceratosaurus", "Carnotaurus", "Allosaurus", "Tyrannosaurus"]
	var title: String = prefix + " " + names[(b + local) % names.size()]
	if b < 3:
		title = CampaignCatalog.GUARDIANS[b][(local - 1) / 10] if boss else CampaignCatalog.MOB_NAMES[b][(local - 1 + b) % 4]
	elif boss: title = TOWNS[b] + " Guardian"
	var scale := 1.0 + (t - 1) * 0.65
	return {"stage":stage,"tier":t,"biome":b,"level":local,"group":(local-1)/10,"name":title,"boss":boss,
		"hp":((85.0 + local * 0.8 + b * 3.5) if boss else (30.0 + local * 0.35 + b * 1.8)) * scale,
		"damage":((7.0 + b * 0.10) if boss else (3.0 + b * 0.07)) * (1 + (t-1)*0.12),
		"coins":((35 + local + b * 3) if boss else (8 + b + local / 5)) * t}

static func map_title(tier: int, region: int) -> String:
	return "Tier %d / %s" % [tier, NAMES[region]]

const LINKS := CampaignCatalog.LINKS
const ATLAS_POINTS := CampaignCatalog.ATLAS_POINTS

static func town_open(region: int) -> bool:
	return region >= 0 and region < REGIONS
