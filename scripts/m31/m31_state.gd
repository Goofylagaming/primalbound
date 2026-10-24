class_name M31State
extends M301State
## M31 adds explorer identity and three equipment-ID-only human loadout presets.

const M31_META_KEYS := ["edition", "profile", "class_loadouts"]
const CLASS_IDS := ["melee", "ranged", "magic"]
const BODY_PRESETS := ["balanced", "lean", "broad"]
const FACE_PRESETS := ["classic", "soft", "angular"]
const HAIR_PRESETS := ["short", "swept", "tied"]
const SKIN_TONES := ["warm", "tan", "deep"]
const HAIR_COLORS := ["dark", "chestnut", "blond", "silver"]

var m31_meta: Dictionary = empty_m31_meta()

func _init() -> void:
	super()
	m31_meta = empty_m31_meta()

static func default_profile() -> Dictionary:
	return {
		"name": "Explorer",
		"body": "balanced",
		"face": "classic",
		"hair": "short",
		"skin": "warm",
		"hair_color": "chestnut"
	}

static func _starter_outfit(main_id: String, off_id: String) -> Dictionary:
	return {
		"main": main_id,
		"off": off_id,
		"head": "scout_head",
		"chest": "scout_chest",
		"hands": "scout_hands",
		"legs": "scout_legs",
		"boots": "scout_boots"
	}

static func empty_m31_meta() -> Dictionary:
	return {
		"edition": 1,
		"profile": default_profile(),
		"class_loadouts": {
			"melee": _starter_outfit("scout_sword", "scout_shield"),
			"ranged": _starter_outfit("r01_reed", ""),
			"magic": _starter_outfit("m01_wand", "m01_grimoire")
		}
	}

static func normalize_profile(raw: Variant) -> Dictionary:
	var profile := default_profile()
	if not raw is Dictionary:
		return profile
	var candidate := str(raw.get("name", profile.name)).strip_edges()
	if not candidate.is_empty() and candidate.length() <= 24 and not candidate.contains("\n") and not candidate.contains("\r"):
		profile.name = candidate
	for key in ["body", "face", "hair", "skin", "hair_color"]:
		var value := str(raw.get(key, profile[key]))
		var allowed: Array
		match key:
			"body": allowed = BODY_PRESETS
			"face": allowed = FACE_PRESETS
			"hair": allowed = HAIR_PRESETS
			"skin": allowed = SKIN_TONES
			_: allowed = HAIR_COLORS
		if value in allowed:
			profile[key] = value
	return profile

static func valid_profile(raw: Variant) -> bool:
	if not raw is Dictionary or raw.size() != 6:
		return false
	var name: Variant = raw.get("name")
	if not name is String or str(name).strip_edges().is_empty() or str(name).length() > 24 or str(name) != str(name).strip_edges():
		return false
	if str(name).contains("\n") or str(name).contains("\r"):
		return false
	for key in ["body", "face", "hair", "skin", "hair_color"]:
		var allowed: Array
		match key:
			"body": allowed = BODY_PRESETS
			"face": allowed = FACE_PRESETS
			"hair": allowed = HAIR_PRESETS
			"skin": allowed = SKIN_TONES
			_: allowed = HAIR_COLORS
		if raw.get(key) not in allowed:
			return false
	return true

static func normalize_loadout(raw: Variant) -> Dictionary:
	var out: Dictionary = {}
	for slot in GearCatalog.SLOTS:
		out[slot] = ""
	if not raw is Dictionary:
		return out
	for slot in GearCatalog.SLOTS:
		var id := str(raw.get(slot, ""))
		var item := GearCatalog.item(id)
		if id.is_empty() or (not item.is_empty() and str(item.slot) == slot):
			out[slot] = id
	return out

static func valid_loadout(raw: Variant, class_id: String) -> bool:
	if class_id not in CLASS_IDS or not raw is Dictionary or raw.size() != GearCatalog.SLOTS.size():
		return false
	for slot in GearCatalog.SLOTS:
		var id: Variant = raw.get(slot)
		if not id is String:
			return false
		if str(id).is_empty():
			continue
		var item := GearCatalog.item(str(id))
		if item.is_empty() or str(item.get("slot", "")) != slot:
			return false
		if slot == "main" and str(item.get("class", "melee")) != class_id:
			return false
	var main := GearCatalog.item(str(raw.get("main", "")))
	return main.is_empty() or not bool(main.get("two_handed", false)) or str(raw.get("off", "")).is_empty()

static func normalize_m31_meta(raw: Variant) -> Dictionary:
	var out := empty_m31_meta()
	if not raw is Dictionary or int(raw.get("edition", -1)) != 1:
		return out
	out.profile = normalize_profile(raw.get("profile", {}))
	var raw_loadouts: Variant = raw.get("class_loadouts", {})
	if raw_loadouts is Dictionary:
		for class_id in CLASS_IDS:
			var candidate: Variant = raw_loadouts.get(class_id, null)
			if valid_loadout(candidate, class_id):
				out.class_loadouts[class_id] = candidate.duplicate(true)
	return out

static func valid_m31_meta(raw: Variant) -> bool:
	if not raw is Dictionary or raw.size() != M31_META_KEYS.size() or int(raw.get("edition", -1)) != 1:
		return false
	if not valid_profile(raw.get("profile")):
		return false
	var loadouts: Variant = raw.get("class_loadouts")
	if not loadouts is Dictionary or loadouts.size() != CLASS_IDS.size():
		return false
	for class_id in CLASS_IDS:
		if not valid_loadout(loadouts.get(class_id), class_id):
			return false
	return true

func profile() -> Dictionary:
	return normalize_profile(m31_meta.get("profile", {}))

func class_loadout(class_id: String) -> Dictionary:
	if class_id not in CLASS_IDS:
		return {}
	return normalize_loadout(m31_meta.get("class_loadouts", {}).get(class_id, {}))

func actual_class() -> String:
	return str(main_item().get("class", "melee"))

func loadout_issues(candidate: Dictionary, class_id: String, require_owned: bool = true) -> Array[String]:
	var issues: Array[String] = []
	if class_id not in CLASS_IDS or not valid_loadout(candidate, class_id):
		issues.append("This saved loadout is invalid or belongs to a different class.")
		return issues
	for slot in GearCatalog.SLOTS:
		var id := str(candidate.get(slot, ""))
		if id.is_empty():
			continue
		if require_owned and owned(id) < 1:
			issues.append("Missing %s. This preset cannot create equipment." % str(GearCatalog.item(id).get("name", id)))
	return issues

func class_loadout_quote(class_id: String) -> Dictionary:
	if class_id not in CLASS_IDS:
		return {"ok": false, "reason": "Choose Melee, Ranged or Magic."}
	var candidate := class_loadout(class_id)
	var issues := loadout_issues(candidate, class_id)
	var token := JSON.stringify([class_id, candidate, loadout, gear, m31_meta.class_loadouts[class_id]]).sha256_text()
	return {
		"ok": issues.is_empty(), "reason": issues[0] if not issues.is_empty() else "",
		"class_id": class_id, "loadout": candidate, "token": token
	}

func save_class_loadout(class_id: String, expected_token: String) -> Dictionary:
	if class_id not in CLASS_IDS:
		return {"ok": false, "reason": "Choose Melee, Ranged or Magic."}
	if actual_class() != class_id:
		return {"ok": false, "reason": "Equip a %s main-hand item before saving this preset." % class_id.capitalize()}
	var candidate := normalize_loadout(loadout)
	var issues := loadout_issues(candidate, class_id)
	if not issues.is_empty():
		return {"ok": false, "reason": issues[0]}
	var token := JSON.stringify(["save", class_id, candidate, gear, m31_meta.class_loadouts[class_id]]).sha256_text()
	if expected_token.is_empty() or expected_token != token:
		return {"ok": false, "reason": "Your gear changed. Review the current loadout again."}
	m31_meta.class_loadouts[class_id] = candidate
	changed.emit()
	return {"ok": true, "reason": "%s loadout saved." % class_id.capitalize()}

func save_class_loadout_token(class_id: String) -> String:
	if class_id not in CLASS_IDS:
		return ""
	var candidate := normalize_loadout(loadout)
	return JSON.stringify(["save", class_id, candidate, gear, m31_meta.class_loadouts[class_id]]).sha256_text()

func set_profile(raw: Dictionary) -> bool:
	if not valid_profile(raw):
		return false
	m31_meta.profile = raw.duplicate(true)
	changed.emit()
	return true

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.m31_meta = normalize_m31_meta(m31_meta)
	return data

func restore(data: Dictionary) -> void:
	super.restore(data)
	m31_meta = normalize_m31_meta(data.get("m31_meta", empty_m31_meta()))
