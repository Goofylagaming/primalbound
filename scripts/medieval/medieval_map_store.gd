class_name MedievalMapStore
extends RefCounted

const PATH := "user://medieval_world.json"
const BACKUP_PATH := "user://medieval_world.json.bak"
const VERSION := 1
const BUILDING_LIMIT := 384
const ECONOMY_KINDS := ["home", "cottage", "lumber", "garden", "quarry", "store"]
const WORLD_KINDS := ["blacksmith", "barracks", "stable", "wall", "gate", "road"]
const KINDS := ECONOMY_KINDS + WORLD_KINDS

var last_error := ""

func fresh() -> Dictionary:
	var rng := RandomNumberGenerator.new()
	rng.randomize()
	return {
		"version": VERSION,
		"seed": rng.randi_range(100000, 2147483000),
		"buildings": []
	}

static func _valid_record(value: Variant) -> bool:
	if not value is Dictionary:
		return false
	var record := value as Dictionary
	if str(record.get("kind", "")) not in KINDS:
		return false
	var kind := str(record.get("kind", ""))
	var plot := int(record.get("plot", -1))
	if kind in ECONOMY_KINDS:
		if plot < 0 or plot >= HomesteadCatalog.PLOTS:
			return false
	elif plot != -1:
		return false
	for key in ["x", "z", "rotation"]:
		var number := float(record.get(key, NAN))
		if not is_finite(number):
			return false
	if absf(float(record.x)) > 122.0 or absf(float(record.z)) > 122.0:
		return false
	return true

static func valid(data: Variant) -> bool:
	if not data is Dictionary:
		return false
	var record := data as Dictionary
	if int(record.get("version", -1)) != VERSION:
		return false
	var seed := int(record.get("seed", 0))
	if seed < 1:
		return false
	var buildings: Variant = record.get("buildings")
	if not buildings is Array or buildings.size() > BUILDING_LIMIT:
		return false
	var plots: Array[int] = []
	for building in buildings:
		if not _valid_record(building):
			return false
		var plot := int((building as Dictionary).plot)
		if plot >= 0:
			if plots.has(plot):
				return false
			plots.append(plot)
	return true

func load_or_create() -> Dictionary:
	last_error = ""
	var existing := _read(PATH)
	if not existing.is_empty():
		return existing
	var backup := _read(BACKUP_PATH)
	if not backup.is_empty():
		write(backup)
		return backup
	var created := fresh()
	if not write(created):
		last_error = "Could not create the medieval world file."
	return created

func _read(path: String) -> Dictionary:
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return {}
	if file.get_length() > 262144:
		file.close()
		return {}
	var json := JSON.new()
	var error := json.parse(file.get_as_text())
	file.close()
	if error != OK or not valid(json.data):
		return {}
	return (json.data as Dictionary).duplicate(true)

func write(data: Dictionary) -> bool:
	last_error = ""
	if not valid(data):
		last_error = "Invalid medieval map data rejected."
		return false
	var temp := PATH + ".tmp"
	var file := FileAccess.open(temp, FileAccess.WRITE)
	if file == null:
		last_error = "Cannot write the medieval world file."
		return false
	file.store_string(JSON.stringify(data, "", true, true))
	file.flush()
	var error := file.get_error()
	file.close()
	if error != OK or _read(temp).is_empty():
		last_error = "Medieval world verification failed."
		return false
	if not _read(PATH).is_empty():
		if DirAccess.copy_absolute(ProjectSettings.globalize_path(PATH), ProjectSettings.globalize_path(BACKUP_PATH)) != OK:
			last_error = "Could not preserve the previous medieval world file."
			return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp), ProjectSettings.globalize_path(PATH)) != OK:
		last_error = "Could not replace the medieval world file."
		return false
	return true
