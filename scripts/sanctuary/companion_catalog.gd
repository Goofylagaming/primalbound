class_name CompanionCatalog
extends RefCounted
## M5 companion definitions. Mesh roles are explicit placeholders for the prototype.

const ORDER: Array[String] = ["ember", "cinder", "tide"]
const MAX_LEVEL := 20
const MAX_XP := 100000
const DATA := {
	"ember": {
		"name": "Ember",
		"species": "Velociraptor",
		"role": "Vanguard",
		"visual_role": "raptor",
		"description": "Balanced damage and dependable pursuit. Your first expedition companion.",
		"base_damage": 6.0,
		"damage_per_level": 1.0,
		"attack_interval": 1.0,
		"move_speed": 9.5
	},
	"cinder": {
		"name": "Cinder",
		"species": "Juvenile Tyrannosaurus",
		"role": "Breaker",
		"visual_role": "alpha",
		"description": "Heavy bites with a slower attack rhythm. Recruited after the first guardian.",
		"base_damage": 12.0,
		"damage_per_level": 1.6,
		"attack_interval": 1.45,
		"move_speed": 8.2
	},
	"tide": {
		"name": "Tide",
		"species": "Austroraptor",
		"role": "Skirmisher",
		"visual_role": "stalker",
		"description": "Rapid strikes and fast repositioning. Recruited through exploration and a dungeon clear.",
		"base_damage": 4.5,
		"damage_per_level": 0.8,
		"attack_interval": 0.62,
		"move_speed": 10.8
	}
}

static func valid_id(id: String) -> bool:
	return ORDER.has(id)

static func profile(id: String) -> Dictionary:
	if not valid_id(id):
		return {}
	return (DATA[id] as Dictionary).duplicate(true)

static func level_from_xp(value: int) -> int:
	return mini(MAX_LEVEL, 1 + floori(float(maxi(0, value)) / 80.0))

static func xp_floor(level: int) -> int:
	return clampi(level - 1, 0, MAX_LEVEL - 1) * 80

static func xp_to_next(value: int) -> int:
	var level := level_from_xp(value)
	if level >= MAX_LEVEL:
		return 0
	return level * 80 - value

static func attack_damage(id: String, xp: int) -> float:
	var data := profile(id)
	if data.is_empty():
		return 0.0
	var level := level_from_xp(xp)
	return float(data.base_damage) + float(level - 1) * float(data.damage_per_level)

static func requirement(id: String) -> String:
	match id:
		"ember":
			return "Starter companion"
		"cinder":
			return "Clear campaign stage 10"
		"tide":
			return "Survey all three landmarks and earn one dungeon seal"
	return "Unknown companion"
