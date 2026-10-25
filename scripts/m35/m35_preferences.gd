extends Node
## M35 desktop preferences are independent from campaign saves.

signal preferences_changed(settings: Dictionary)

const SETTINGS_PATH := "user://m35_preferences.json"
const TEST_PATH := "user://m35_test_preferences.json"
const SCHEMA := 350
const DEFAULTS := {
	"graphics_preset": "balanced",
	"resolution": "1280x720",
	"window_mode": "windowed",
	"fps_cap": 60,
	"shadow_quality": "standard",
	"effect_quality": "standard",
	"model_quality": "standard",
	"hud_scale": 1.0,
	"font_scale": 1.0,
	"captions": true,
	"camera_shake": false,
	"hit_flash": "reduced",
	"screen_effect_intensity": 0.75
}
const RESOLUTIONS := ["960x540", "1280x720", "1600x900", "1920x1080"]
const WINDOW_MODES := ["windowed", "borderless", "fullscreen"]
const FPS_CAPS := [30, 60, 90, 120, 0]
const QUALITY := ["low", "standard", "high"]
const HIT_FLASH := ["off", "reduced", "full"]

var preferences_path := SETTINGS_PATH
var settings: Dictionary = DEFAULTS.duplicate(true)
var load_error := ""
var write_error := ""

func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if str(arg).begins_with("--m35-"):
			preferences_path = TEST_PATH
			break
	_load()
	apply_runtime()

static func normalize(raw: Variant) -> Dictionary:
	var out := DEFAULTS.duplicate(true)
	if not raw is Dictionary:
		return out
	var candidate: Variant = raw.get("settings", raw)
	if not candidate is Dictionary:
		return out
	var preset := str(candidate.get("graphics_preset", out.graphics_preset))
	if preset in ["low", "balanced", "high"]:
		out.graphics_preset = preset
	var resolution := str(candidate.get("resolution", out.resolution))
	if resolution in RESOLUTIONS:
		out.resolution = resolution
	var mode := str(candidate.get("window_mode", out.window_mode))
	if mode in WINDOW_MODES:
		out.window_mode = mode
	var cap: Variant = candidate.get("fps_cap", out.fps_cap)
	if cap is int or cap is float:
		var cap_value := roundi(float(cap))
		if is_equal_approx(float(cap), float(cap_value)) and cap_value in FPS_CAPS:
			out.fps_cap = cap_value
	for pair in [["shadow_quality", out.shadow_quality], ["effect_quality", out.effect_quality], ["model_quality", out.model_quality]]:
		var value := str(candidate.get(str(pair[0]), pair[1]))
		if value in QUALITY:
			out[str(pair[0])] = value
	for key in ["hud_scale", "font_scale"]:
		var value: Variant = candidate.get(key, out[key])
		if value is int or value is float:
			out[key] = snappedf(clampf(float(value), 0.8, 1.35), 0.05)
	out.captions = bool(candidate.get("captions", out.captions))
	out.camera_shake = bool(candidate.get("camera_shake", out.camera_shake))
	var flash := str(candidate.get("hit_flash", out.hit_flash))
	if flash in HIT_FLASH:
		out.hit_flash = flash
	var intensity: Variant = candidate.get("screen_effect_intensity", out.screen_effect_intensity)
	if intensity is int or intensity is float:
		out.screen_effect_intensity = snappedf(clampf(float(intensity), 0.0, 1.0), 0.05)
	return out

static func valid_envelope(raw: Variant) -> bool:
	if not raw is Dictionary or raw.size() != 2 or int(raw.get("schema", -1)) != SCHEMA:
		return false
	var values: Variant = raw.get("settings")
	if not values is Dictionary or values.size() != DEFAULTS.size():
		return false
	var normalized := normalize(values)
	for key in DEFAULTS:
		var actual: Variant = values.get(key)
		var expected: Variant = normalized[key]
		if (actual is int or actual is float) and (expected is int or expected is float):
			if not is_equal_approx(float(actual), float(expected)):
				return false
		elif actual != expected:
			return false
	return true

func _load() -> void:
	load_error = ""
	if not FileAccess.file_exists(preferences_path):
		settings = DEFAULTS.duplicate(true)
		return
	var parsed: Variant = _read_preferences(preferences_path)
	if not valid_envelope(parsed):
		var backup_path := preferences_path + ".bak"
		var backup: Variant = _read_preferences(backup_path) if FileAccess.file_exists(backup_path) else null
		if valid_envelope(backup):
			settings = normalize(backup)
			load_error = "The primary settings file was invalid; saved preferences were recovered from its backup."
		else:
			load_error = "Settings file was invalid; defaults are active and the file was preserved."
		return
	settings = normalize(parsed.settings)

func _read_preferences(path: String) -> Variant:
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return null
	var parser := JSON.new()
	var parse_error := parser.parse(file.get_as_text())
	file.close()
	return parser.data if parse_error == OK else null

func update_setting(key: String, value: Variant) -> bool:
	if not DEFAULTS.has(key):
		return false
	var previous := settings.duplicate(true)
	var candidate := settings.duplicate(true)
	candidate[key] = value
	settings = normalize(candidate)
	if not _save():
		settings = previous
		apply_runtime()
		return false
	apply_runtime()
	preferences_changed.emit(settings.duplicate(true))
	return true

func set_graphics_preset(value: String) -> bool:
	if value not in ["low", "balanced", "high"]:
		return false
	var previous := settings.duplicate(true)
	var candidate := settings.duplicate(true)
	candidate.graphics_preset = value
	match value:
		"low":
			candidate.fps_cap = 30
			candidate.shadow_quality = "low"
			candidate.effect_quality = "low"
			candidate.model_quality = "low"
		"balanced":
			candidate.fps_cap = 60
			candidate.shadow_quality = "standard"
			candidate.effect_quality = "standard"
			candidate.model_quality = "standard"
		"high":
			candidate.fps_cap = 120
			candidate.shadow_quality = "high"
			candidate.effect_quality = "high"
			candidate.model_quality = "high"
	settings = normalize(candidate)
	if not _save():
		settings = previous
		apply_runtime()
		return false
	apply_runtime()
	preferences_changed.emit(settings.duplicate(true))
	return true

func _save() -> bool:
	write_error = ""
	var temp := preferences_path + ".tmp"
	var backup := preferences_path + ".bak"
	var parent := ProjectSettings.globalize_path(preferences_path).get_base_dir()
	if DirAccess.make_dir_recursive_absolute(parent) != OK and not DirAccess.dir_exists_absolute(parent):
		write_error = "Settings folder could not be created."
		return false
	var file := FileAccess.open(temp, FileAccess.WRITE)
	if file == null:
		write_error = "Temporary preferences could not be written."
		return false
	file.store_string(JSON.stringify({"schema": SCHEMA, "settings": settings.duplicate(true)}))
	file.flush()
	file.close()
	var absolute := ProjectSettings.globalize_path(preferences_path)
	var temp_absolute := ProjectSettings.globalize_path(temp)
	var backup_absolute := ProjectSettings.globalize_path(backup)
	var backup_stage := backup_absolute + ".tmp"
	var restore_path := ""
	if FileAccess.file_exists(preferences_path):
		var primary_data: Variant = _read_preferences(preferences_path)
		var primary_valid := valid_envelope(primary_data)
		var backup_data: Variant = _read_preferences(backup) if FileAccess.file_exists(backup) else null
		var backup_valid := valid_envelope(backup_data)
		if primary_valid:
			if FileAccess.file_exists(backup_stage):
				DirAccess.remove_absolute(backup_stage)
			if DirAccess.copy_absolute(absolute, backup_stage) != OK:
				DirAccess.remove_absolute(temp_absolute)
				write_error = "Existing preferences could not be backed up; they were retained."
				return false
			if FileAccess.file_exists(backup_absolute) and DirAccess.remove_absolute(backup_absolute) != OK:
				DirAccess.remove_absolute(backup_stage)
				DirAccess.remove_absolute(temp_absolute)
				write_error = "The previous preferences backup could not be replaced; current settings were retained."
				return false
			if DirAccess.rename_absolute(backup_stage, backup_absolute) != OK:
				DirAccess.remove_absolute(backup_stage)
				DirAccess.remove_absolute(temp_absolute)
				write_error = "The previous preferences could not be backed up; current settings were retained."
				return false
			restore_path = backup_absolute
		else:
			var rejected_absolute := ProjectSettings.globalize_path(preferences_path + ".rejected." + str(Time.get_unix_time_from_system()) + ".json")
			if DirAccess.copy_absolute(absolute, rejected_absolute) != OK:
				DirAccess.remove_absolute(temp_absolute)
				write_error = "Invalid preferences could not be preserved; the source file was retained."
				return false
			restore_path = backup_absolute if backup_valid else rejected_absolute
		if DirAccess.remove_absolute(absolute) != OK:
			DirAccess.remove_absolute(temp_absolute)
			write_error = "Existing preferences could not be replaced; the backup was retained."
			return false
	if DirAccess.rename_absolute(temp_absolute, absolute) != OK:
		if not restore_path.is_empty() and FileAccess.file_exists(restore_path):
			DirAccess.copy_absolute(restore_path, absolute)
		DirAccess.remove_absolute(temp_absolute)
		write_error = "Preferences could not be saved; the previous file was restored."
		return false
	return true

func apply_runtime() -> void:
	Engine.max_fps = int(settings.fps_cap)
	var root: Node = null
	if is_inside_tree():
		root = get_tree().root
	if is_instance_valid(root):
		_set_property_if_present(root, "content_scale_factor", float(settings.hud_scale))
		var render_scale: float = float({"low": 0.72, "standard": 0.88, "high": 1.0}.get(str(settings.model_quality), 0.88))
		_set_property_if_present(root, "scaling_3d_scale", render_scale)
		var msaa := Viewport.MSAA_2X if str(settings.model_quality) == "high" else Viewport.MSAA_DISABLED
		_set_property_if_present(root, "msaa_3d", msaa)
	if DisplayServer.get_name() == "headless":
		return
	var resolution := str(settings.resolution).split("x")
	if resolution.size() == 2:
		DisplayServer.window_set_size(Vector2i(int(resolution[0]), int(resolution[1])))
	match str(settings.window_mode):
		"fullscreen": DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN)
		"borderless":
			DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
			DisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_BORDERLESS, true)
		"windowed":
			DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
			DisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_BORDERLESS, false)

func apply_ui(root: Control) -> void:
	if not is_instance_valid(root):
		return
	var scale := float(settings.font_scale)
	for node in root.find_children("*", "Control", true, false):
		var control := node as Control
		if not is_instance_valid(control):
			continue
		var baseline := int(control.get_meta("m35_font_base", -1))
		if baseline < 0:
			baseline = maxi(8, control.get_theme_font_size("font_size"))
			control.set_meta("m35_font_base", baseline)
		control.add_theme_font_size_override("font_size", maxi(8, roundi(float(baseline) * scale)))

func apply_node(node: Node) -> void:
	if not is_instance_valid(node):
		return
	if node is Light3D:
		var light := node as Light3D
		if not light.has_meta("m35_shadow_original"):
			light.set_meta("m35_shadow_original", light.shadow_enabled)
		light.shadow_enabled = bool(light.get_meta("m35_shadow_original")) and str(settings.shadow_quality) != "low"
	if node.is_in_group("optional_fx"):
		if node is GPUParticles3D:
			if not node.has_meta("m35_fx_original"):
				node.set_meta("m35_fx_original", (node as GPUParticles3D).amount_ratio)
			(node as GPUParticles3D).amount_ratio = float(node.get_meta("m35_fx_original")) if str(settings.effect_quality) != "low" else minf(0.35, float(node.get_meta("m35_fx_original")))
		elif node is GeometryInstance3D:
			if not node.has_meta("m35_fx_original"):
				node.set_meta("m35_fx_original", (node as GeometryInstance3D).visible)
			(node as GeometryInstance3D).visible = bool(node.get_meta("m35_fx_original")) and str(settings.effect_quality) != "low"
		elif node is Light3D:
			var light := node as Light3D
			if not light.has_meta("m35_fx_original"):
				light.set_meta("m35_fx_original", light.visible)
			light.visible = bool(light.get_meta("m35_fx_original")) and str(settings.effect_quality) != "low"

func apply_scene(root: Node) -> void:
	if not is_instance_valid(root):
		return
	apply_node(root)
	for node in root.find_children("*", "Node", true, false):
		apply_node(node)

func _set_property_if_present(object: Object, property_name: String, value: Variant) -> void:
	for property in object.get_property_list():
		if str(property.get("name", "")) == property_name:
			object.set(property_name, value)
			return
