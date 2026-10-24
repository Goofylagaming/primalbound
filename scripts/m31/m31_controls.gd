extends Node
## User control preferences are separate from campaign/gameplay state.

signal binding_changed(action: String, succeeded: bool, message: String)

const SETTINGS_PATH := "user://m31_controls.json"
const SETTINGS_VERSION := 1
const ACTIONS := [
	{"id": "move_forward", "label": "Move forward", "default": KEY_W},
	{"id": "move_back", "label": "Move back", "default": KEY_S},
	{"id": "move_left", "label": "Move left", "default": KEY_A},
	{"id": "move_right", "label": "Move right", "default": KEY_D},
	{"id": "interact", "label": "Interact / mount", "default": KEY_F},
	{"id": "gear", "label": "Gear screen", "default": KEY_E},
	{"id": "journal", "label": "Journal", "default": KEY_J},
	{"id": "companion_skill", "label": "Companion skill", "default": KEY_Q},
	{"id": "companion_stance", "label": "Companion stance", "default": KEY_V},
	{"id": "companion_recall", "label": "Recall companion", "default": KEY_X},
	{"id": "companion_summon", "label": "Summon / dismiss companion", "default": KEY_G},
	{"id": "guard", "label": "Hold shield guard", "default": KEY_SPACE}
]
const RESERVED_KEYS := [KEY_ESCAPE, KEY_TAB, KEY_R, KEY_F5, KEY_F9, KEY_H, KEY_I, KEY_K, KEY_M, KEY_1, KEY_2, KEY_3, KEY_4, KEY_ENTER, KEY_KP_ENTER, KEY_SHIFT, KEY_CTRL, KEY_ALT, KEY_META]

var bindings: Dictionary = {}
var capture_action := ""
var settings_path := SETTINGS_PATH

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	bindings = default_bindings()
	load_bindings(SETTINGS_PATH)
	_apply_bindings()

static func default_bindings() -> Dictionary:
	var result: Dictionary = {}
	for entry in ACTIONS:
		result[str(entry.id)] = int(entry.default)
	return result

static func action_ids() -> Array[String]:
	var result: Array[String] = []
	for entry in ACTIONS:
		result.append(str(entry.id))
	return result

static func action_label(action: String) -> String:
	for entry in ACTIONS:
		if str(entry.id) == action:
			return str(entry.label)
	return action.capitalize()

func key_label(action: String) -> String:
	var code := int(bindings.get(action, 0))
	if code == 0:
		return "Unbound"
	var label := OS.get_keycode_string(code)
	return label if not label.is_empty() else "Key %d" % code

func movement_hint() -> String:
	return "%s/%s/%s/%s" % [key_label("move_forward"), key_label("move_left"), key_label("move_back"), key_label("move_right")]

func matches_event(event: InputEvent, action: String) -> bool:
	return InputMap.has_action(action) and InputMap.event_is_action(event, action, false)

func _apply_bindings() -> void:
	for action in action_ids():
		if not InputMap.has_action(action):
			InputMap.add_action(action, 0.2)
		InputMap.action_erase_events(action)
		var key := InputEventKey.new()
		key.physical_keycode = int(bindings.get(action, default_bindings().get(action, KEY_NONE)))
		InputMap.action_add_event(action, key)

func _binding_reason(action: String, key_code: int) -> String:
	if action not in action_ids():
		return "That control cannot be remapped."
	if key_code <= KEY_NONE:
		return "Choose a keyboard key."
	if key_code in RESERVED_KEYS:
		return "That key is reserved for pause, menus, saves or spell slots."
	for other in bindings:
		if str(other) != action and int(bindings[other]) == key_code:
			return "%s already uses that key." % action_label(str(other))
	return ""

func set_binding(action: String, key_code: int) -> Dictionary:
	var reason := _binding_reason(action, key_code)
	if not reason.is_empty():
		binding_changed.emit(action, false, reason)
		return {"ok": false, "reason": reason}
	var previous := int(bindings.get(action, KEY_NONE))
	bindings[action] = key_code
	_apply_bindings()
	if not _write_bindings(settings_path):
		bindings[action] = previous
		_apply_bindings()
		var failure := "Could not save the control preference; the previous key is still active."
		binding_changed.emit(action, false, failure)
		return {"ok": false, "reason": failure}
	var message := "%s is now %s." % [action_label(action), key_label(action)]
	binding_changed.emit(action, true, message)
	return {"ok": true, "reason": message}

func reset_defaults() -> Dictionary:
	var previous := bindings.duplicate(true)
	bindings = default_bindings()
	_apply_bindings()
	if not _write_bindings(settings_path):
		bindings = previous
		_apply_bindings()
		return {"ok": false, "reason": "Could not save defaults; the previous keys are still active."}
	return {"ok": true, "reason": "Keyboard controls restored to defaults."}

func begin_rebind(action: String) -> bool:
	if action not in action_ids():
		return false
	capture_action = action
	return true

func cancel_rebind() -> void:
	capture_action = ""

func _input(event: InputEvent) -> void:
	if capture_action.is_empty() or not event is InputEventKey or not event.pressed or event.echo:
		return
	if event.keycode == KEY_ESCAPE:
		var action := capture_action
		capture_action = ""
		binding_changed.emit(action, false, "Key change cancelled. Escape remains the pause key.")
		get_viewport().set_input_as_handled()
		return
	if event.ctrl_pressed or event.alt_pressed or event.meta_pressed:
		return
	var code := int(event.physical_keycode if event.physical_keycode != KEY_NONE else event.keycode)
	var action := capture_action
	capture_action = ""
	set_binding(action, code)
	get_viewport().set_input_as_handled()

func load_bindings(path: String = SETTINGS_PATH) -> bool:
	settings_path = path
	if not FileAccess.file_exists(path):
		return false
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null or file.get_length() > 65536:
		return false
	var parser := JSON.new()
	var error := parser.parse(file.get_as_text())
	file.close()
	if error != OK or not parser.data is Dictionary or parser.data.get("version") != SETTINGS_VERSION:
		return false
	var raw: Variant = parser.data.get("bindings")
	if not raw is Dictionary or raw.size() != ACTIONS.size():
		return false
	var candidate: Dictionary = {}
	for action in action_ids():
		var code: Variant = raw.get(action)
		if not code is int and not code is float:
			return false
		var numeric_code := float(code)
		if not is_finite(numeric_code) or numeric_code < 1.0 or numeric_code > 2147483647.0 or floor(numeric_code) != numeric_code:
			return false
		var key_code := int(numeric_code)
		if not _binding_reason_for(candidate, action, key_code).is_empty():
			return false
		candidate[action] = key_code
	bindings = candidate
	_apply_bindings()
	return true

func _binding_reason_for(source: Dictionary, action: String, key_code: int) -> String:
	if action not in action_ids() or key_code <= KEY_NONE or key_code in RESERVED_KEYS:
		return "Invalid or reserved key."
	for other in source:
		if str(other) != action and int(source[other]) == key_code:
			return "Duplicate key."
	return ""

func _write_bindings(path: String) -> bool:
	var temp := path + ".tmp"
	var file := FileAccess.open(temp, FileAccess.WRITE)
	if file == null:
		return false
	file.store_string(JSON.stringify({"version": SETTINGS_VERSION, "bindings": bindings}, "", true, true))
	file.flush()
	var error := file.get_error()
	file.close()
	if error != OK:
		return false
	var absolute_temp := ProjectSettings.globalize_path(temp)
	var absolute_path := ProjectSettings.globalize_path(path)
	var absolute_backup := ProjectSettings.globalize_path(path + ".bak")
	if FileAccess.file_exists(path):
		if FileAccess.file_exists(path + ".bak"):
			DirAccess.remove_absolute(absolute_backup)
		if DirAccess.rename_absolute(absolute_path, absolute_backup) != OK:
			return false
	if DirAccess.rename_absolute(absolute_temp, absolute_path) != OK:
		if FileAccess.file_exists(path + ".bak"):
			DirAccess.rename_absolute(absolute_backup, absolute_path)
		return false
	return true
