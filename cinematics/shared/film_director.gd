extends Node3D
## Shared base for Primalbound's in-engine short films.
##
## Everything is driven by one clock, `t`, advanced in _process. Godot's Movie
## Maker mode feeds a fixed delta, so the same film renders the same frames on
## every run. A film script overrides build_set() and direct(t), and lists its
## subtitles, title cards and sound cues with the helpers below.
##
## Run options (after `--` on the Godot command line):
##   --vertical   9:16 framing for YouTube Shorts / TikTok / Reels
##   --no-quit    stay open at the end instead of closing (for previewing)
##   --start=SEC  begin partway through (preview only; skips earlier cues)

var t := 0.0
var duration := 60.0
var vertical := false
var quit_at_end := true

var camera: Camera3D
var environment: Environment
var sky_material: ProceduralSkyMaterial
var sun: DirectionalLight3D

var _ui: CanvasLayer
var _insert_layer: CanvasLayer
var _subtitle: Label
var _card: Label
var _fade: ColorRect
var _bars: Array[ColorRect] = []
var _subtitles: Array = []   # [start, end, text]
var _cards: Array = []       # [start, end, text, size_scale]
var _fades: Array = []       # [start, end, from_alpha, to_alpha]
var _cues: Array = []        # [time, player, fired]
var _loops: Dictionary = {}  # name -> AudioStreamPlayer
var _base_fov := 50.0

func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	vertical = args.has("--vertical")
	quit_at_end = not args.has("--no-quit")
	for arg in args:
		if str(arg).begins_with("--start="):
			t = float(str(arg).trim_prefix("--start="))
	# The game keeps a 16:9 canvas with black bars; films fill the whole frame.
	get_window().content_scale_aspect = Window.CONTENT_SCALE_ASPECT_EXPAND
	if vertical and not OS.has_feature("movie"):
		get_window().size = Vector2i(540, 960)
	_build_world()
	_build_ui()
	build_set()
	# Cues already behind a --start time are marked as played.
	for cue in _cues:
		if cue[0] < t - 0.05:
			cue[2] = true
	direct(t)
	_update_overlays()

func _process(delta: float) -> void:
	t += delta
	direct(t)
	_update_overlays()
	_fire_cues()
	if t >= duration and quit_at_end:
		set_process(false)
		get_tree().quit()

## Override: build the location, actors and props.
func build_set() -> void:
	pass

## Override: pose the camera and actors for time `time` (seconds).
func direct(_time: float) -> void:
	pass

# --- Camera -----------------------------------------------------------------

func smooth(a: float, b: float, time: float) -> float:
	## 0 before a, 1 after b, eased in between.
	if b <= a:
		return 1.0 if time >= b else 0.0
	return smoothstep(a, b, time)

func linear(a: float, b: float, time: float) -> float:
	if b <= a:
		return 1.0 if time >= b else 0.0
	return clampf((time - a) / (b - a), 0.0, 1.0)

func frame(from_pos: Vector3, to_pos: Vector3, from_look: Vector3, to_look: Vector3, k: float, fov := 50.0) -> void:
	## Place the camera between two positions and two look targets (k = 0..1).
	var pos := from_pos.lerp(to_pos, k)
	var look := from_look.lerp(to_look, k)
	camera.position = pos
	if not pos.is_equal_approx(look):
		camera.look_at(look, Vector3.UP)
	# A 9:16 frame keeps the same height, so widen a little to keep context.
	camera.fov = fov * (1.28 if vertical else 1.0)

# --- Overlays ---------------------------------------------------------------

func subtitle(start: float, end: float, text: String) -> void:
	_subtitles.append([start, end, text])

func title_card(start: float, end: float, text: String, size_scale := 1.0) -> void:
	_cards.append([start, end, text, size_scale])

func fade(start: float, end: float, from_alpha: float, to_alpha: float) -> void:
	_fades.append([start, end, from_alpha, to_alpha])

func insert_layer() -> CanvasLayer:
	## Full-screen 2D layer for insert shots (maps, journals). Sits under text.
	return _insert_layer

# --- Sound ------------------------------------------------------------------

func cue(time: float, path: String, volume_db := 0.0, pitch := 1.0) -> AudioStreamPlayer:
	var player := AudioStreamPlayer.new()
	player.stream = load(path)
	player.volume_db = volume_db
	player.pitch_scale = pitch
	add_child(player)
	_cues.append([time, player, false])
	return player

func loop(name: String, path: String, volume_db := 0.0) -> AudioStreamPlayer:
	var stream := load(path) as AudioStreamWAV
	if stream != null:
		stream = stream.duplicate() as AudioStreamWAV
		stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
		stream.loop_begin = 0
		stream.loop_end = int(stream.get_length() * stream.mix_rate)
	var player := AudioStreamPlayer.new()
	player.stream = stream
	player.volume_db = volume_db
	player.set_meta("base_db", volume_db)
	add_child(player)
	player.play()
	_loops[name] = player
	return player

func loop_level(name: String, level: float) -> void:
	## Set a loop's loudness on a 0..1 scale.
	var player := _loops.get(name) as AudioStreamPlayer
	if player != null:
		player.volume_db = linear_to_db(maxf(level, 0.0001)) + float(player.get_meta("base_db", 0.0))

# --- Internals ----------------------------------------------------------------

func _build_world() -> void:
	sky_material = ProceduralSkyMaterial.new()
	var sky := Sky.new()
	sky.sky_material = sky_material
	environment = Environment.new()
	environment.background_mode = Environment.BG_SKY
	environment.sky = sky
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.ambient_light_energy = 0.9
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.fog_enabled = true
	environment.fog_density = 0.008
	var world_environment := WorldEnvironment.new()
	world_environment.environment = environment
	add_child(world_environment)
	sun = DirectionalLight3D.new()
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 70.0
	add_child(sun)
	camera = Camera3D.new()
	camera.near = 0.05
	camera.far = 400.0
	add_child(camera)
	camera.make_current()

func _build_ui() -> void:
	_insert_layer = CanvasLayer.new()
	_insert_layer.layer = 5
	add_child(_insert_layer)
	_ui = CanvasLayer.new()
	_ui.layer = 10
	add_child(_ui)
	if not vertical:
		# Thin cinema bars on the 16:9 cut only; the Shorts cut uses the full frame.
		for top in [true, false]:
			var bar := ColorRect.new()
			bar.color = Color.BLACK
			bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
			bar.anchor_left = 0.0
			bar.anchor_right = 1.0
			bar.anchor_top = 0.0 if top else 0.94
			bar.anchor_bottom = 0.06 if top else 1.0
			_ui.add_child(bar)
			_bars.append(bar)
	_subtitle = _make_label(0.82 if not vertical else 0.74)
	_card = _make_label(0.45)
	_fade = ColorRect.new()
	_fade.color = Color(0, 0, 0, 0)
	_fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fade.set_anchors_preset(Control.PRESET_FULL_RECT)
	_ui.add_child(_fade)
	_ui.move_child(_fade, 0)

func _make_label(anchor_y: float) -> Label:
	var label := Label.new()
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.anchor_left = 0.08
	label.anchor_right = 0.92
	label.anchor_top = anchor_y - 0.06
	label.anchor_bottom = anchor_y + 0.06
	label.add_theme_color_override("font_color", Color(0.97, 0.95, 0.9))
	label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	label.modulate.a = 0.0
	_ui.add_child(label)
	return label

func _update_overlays() -> void:
	var view := get_viewport().get_visible_rect().size
	var base := minf(view.x, view.y)
	_subtitle.add_theme_font_size_override("font_size", int(base * 0.052))
	_subtitle.add_theme_constant_override("outline_size", int(base * 0.012))
	var text := ""
	var alpha := 0.0
	for entry in _subtitles:
		if t >= entry[0] and t <= entry[1]:
			text = entry[2]
			alpha = minf(linear(entry[0], entry[0] + 0.25, t), 1.0 - linear(entry[1] - 0.25, entry[1], t))
	_subtitle.text = text
	_subtitle.modulate.a = alpha
	text = ""
	alpha = 0.0
	var scale_value := 1.0
	for entry in _cards:
		if t >= entry[0] and t <= entry[1]:
			text = entry[2]
			scale_value = entry[3]
			alpha = minf(linear(entry[0], entry[0] + 0.6, t), 1.0 - linear(entry[1] - 0.6, entry[1], t))
	_card.text = text
	_card.modulate.a = alpha
	_card.add_theme_font_size_override("font_size", int(base * 0.06 * scale_value))
	_card.add_theme_constant_override("outline_size", 0)
	var shade := 0.0
	for entry in _fades:
		if t >= entry[0]:
			shade = lerpf(entry[2], entry[3], linear(entry[0], entry[1], t))
	_fade.color.a = shade

func _fire_cues() -> void:
	for cue_entry in _cues:
		if not cue_entry[2] and t >= cue_entry[0]:
			cue_entry[2] = true
			(cue_entry[1] as AudioStreamPlayer).play()
