class_name FrontierSiegeCatalog
extends RefCounted
## M14: settlement supply upgrades and active defence encounters.

const STORAGE_STEP := 500
const MAX_STORAGE_UPGRADES := 5
const STORAGE_PRICES := [0, 100, 250, 500, 900, 1500]
const RAID_MIN_SECONDS := 360.0
const RAID_MAX_SECONDS := 720.0
const RAID_MAX_ENEMIES := 10
const RAID_GUARD_BASE := 2
const RAID_GUARD_PER_DEFENSE := 2

static func storage_price(level: int) -> int:
	return STORAGE_PRICES[level] if level >= 1 and level <= MAX_STORAGE_UPGRADES else -1

static func raid_interval(map_id: int, reputation_level: int) -> float:
	var tier := FrontierHomesteadCatalog.tier_for_id(map_id)
	var pressure := float(maxi(0, tier - 1) * 16 + maxi(0, reputation_level - 1) * 18)
	return clampf(RAID_MAX_SECONDS - pressure, RAID_MIN_SECONDS, RAID_MAX_SECONDS)

static func raid_wave_size(map_id: int, threat: int) -> int:
	var tier := FrontierHomesteadCatalog.tier_for_id(map_id)
	return clampi(3 + int((tier - 1) / 2) + int(threat / 45), 3, RAID_MAX_ENEMIES)

static func raid_enemy_name(region: int, boss: bool) -> String:
	var style := FrontierTradeCatalog.style_for_region(region)
	if boss: return "%s Warleader" % style.name
	return {
		"Reedwater":"Marsh Raider", "Emberstone":"Ash Marauder", "Frostglass":"Rift Stalker",
		"Relicward":"Relic Reaver", "Sunwood":"Dust Hunter", "Greenward":"Wild Raider"
	}.get(str(style.name), "Frontier Raider")

static func guard_capacity(defense_level: int) -> int:
	return RAID_GUARD_BASE + RAID_GUARD_PER_DEFENSE * clampi(defense_level, 0, 3)
