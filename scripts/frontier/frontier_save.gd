class_name FrontierSave
extends RefCounted
const PATH := "user://m4_progress.json"
const VERSION := 4
var last_error := ""
var recovered_backup := false

static func integer(v: Variant, lo: int, hi: int) -> bool:
	return SaveStore._integer(v,lo,hi)

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version") != VERSION: return false
	var s: Variant = data.get("state")
	if not s is Dictionary: return false
	for key in ["pack_level","weapon_level","armour_level"]:
		if not integer(s.get(key),0,2): return false
	if not integer(s.get("coins"),0,FrontierState.MONEY_LIMIT) or not integer(s.get("frontier"),1,151): return false
	if not integer(s.get("bond_xp"),0,100000) or not s.get("contract_claimed") is bool: return false
	if s.get("spear") != true or s.get("quest") != 3 or s.get("defeated") != []: return false
	for bag in ["inventory","bank"]:
		var values: Variant = s.get(bag)
		if not values is Dictionary: return false
		var limit: int = [160,320,640][int(s.pack_level)] if bag == "inventory" else FrontierState.BANK_CAPACITY
		var total := 0
		for key in values:
			if not FrontierState.GOODS.has(key) or not integer(values[key],0,limit): return false
			total += int(values[key])
		if total > limit: return false
	if not s.get("xp") is Dictionary: return false
	for key in s.xp:
		if not AdventureState.SKILLS.has(key) or not integer(s.xp[key],0,100000): return false
	for key in ["visited","landmarks","dungeon_claims"]:
		if not s.get(key) is Array or s[key].size() > 3: return false
		var seen := []
		for index in s[key]:
			if not integer(index,0,2) or seen.has(int(index)): return false
			seen.append(int(index))
	if s.visited.is_empty(): return false
	if s.contract_claimed and (s.visited.size()!=3 or s.landmarks.size()!=3): return false
	if not integer(data.get("region"),0,2) or not data.get("dungeon") is bool: return false
	var region_seen := false
	for v in s.visited:
		if int(v)==int(data.region): region_seen=true
	if not region_seen: return false
	var pos: Variant = data.get("position")
	if not pos is Array or pos.size()!=3: return false
	for v in pos:
		if not (v is float or v is int) or not is_finite(float(v)) or absf(float(v))>90: return false
	if float(pos[1]) < -1 or float(pos[1])>4: return false
	var hp: Variant = data.get("health")
	if not (hp is float or hp is int) or not is_finite(float(hp)) or hp < 1 or hp > 100: return false
	return true

func _read(path: String) -> Dictionary:
	var file := FileAccess.open(path,FileAccess.READ)
	if file == null: return {}
	if file.get_length()>262144:
		file.close()
		return {}
	var json := JSON.new()
	var err := json.parse(file.get_as_text())
	file.close()
	if err != OK or not valid(json.data): return {}
	var normalized: Dictionary=json.data
	for key in ["coins","pack_level","weapon_level","armour_level","frontier","bond_xp","quest"]: normalized.state[key]=int(normalized.state[key])
	for key in ["inventory","bank","xp"]:
		for item in normalized.state[key]: normalized.state[key][item]=int(normalized.state[key][item])
	normalized.version=int(normalized.version);normalized.region=int(normalized.region)
	return normalized

func load_save(path: String = PATH) -> Dictionary:
	recovered_backup = false
	last_error = ""
	var data := _read(path)
	if data.is_empty():
		data = _read(path+".bak")
		recovered_backup = not data.is_empty()
	if data.is_empty(): last_error = "No valid M4 save found; no progress was overwritten."
	return data

func write_save(data: Dictionary, path: String = PATH) -> bool:
	last_error = ""
	if not valid(data):
		last_error = "Invalid M4 save rejected."
		return false
	var temp := path+".tmp"
	var file := FileAccess.open(temp,FileAccess.WRITE)
	if file == null:
		last_error = "Cannot write save. Check disk space and permissions."
		return false
	file.store_string(JSON.stringify(data,"",true,true))
	file.flush()
	var err := file.get_error()
	file.close()
	if err!=OK or _read(temp).is_empty():
		last_error = "Save verification failed; previous save retained."
		return false
	if not _read(path).is_empty():
		if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak")) != OK:
			last_error = "Cannot preserve save backup."
			return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp),ProjectSettings.globalize_path(path)) != OK:
		last_error = "Cannot replace save; previous save retained."
		return false
	return true
