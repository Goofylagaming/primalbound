extends Control
## Hand-drawn survey sheets for insert shots: the Explorer's map of a meadow
## and, beside it, Wren Talloway's older sheet of the same ground.
## The film sets the progress values every frame; everything is drawn in _draw.

## Explorer's sheet
var sheet_alpha := 0.0
var waves := 0.0          # 0..3 sound marks drawn beside the herd
var circle := 0.0         # 0..1 the big QUIET circle being drawn
var quiet_alpha := 0.0
## Wren's sheet
var wren_slide := 0.0     # 0 off screen .. 1 in place beside the Explorer's
var wren_mark := 0.0      # 0..1 highlight pulse on Wren's tiny circle
## Shared
var vertical := false
var zoom := 1.0

const PAPER := Color("eadcb8")
const PAPER_OLD := Color("d9c79a")
const INK := Color("33281d")
const INK_OLD := Color("6b5a43")
const STRAY := Vector2(0.47, 0.56)
const HERD := Vector2(0.64, 0.44)

var _seed_features := []

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var rng := RandomNumberGenerator.new()
	rng.seed = 2026
	# Contour rings around three low hills, a stream and tree clumps.
	for hill in [[Vector2(0.18, 0.25), 0.16], [Vector2(0.85, 0.78), 0.2], [Vector2(0.15, 0.85), 0.12]]:
		for ring in 4:
			_seed_features.append(["contour", hill[0], hill[1] * (1.0 - ring * 0.22), rng.randi()])
	var stream := PackedVector2Array()
	for i in 14:
		var x := float(i) / 13.0
		stream.append(Vector2(x, 0.12 + x * 0.7 + sin(x * 9.0) * 0.04))
	_seed_features.append(["stream", stream])
	for i in 26:
		var p := Vector2(rng.randf(), rng.randf())
		if p.distance_to(STRAY) < 0.3 or p.distance_to(HERD) < 0.2:
			continue
		_seed_features.append(["tree", p, rng.randf_range(0.012, 0.02)])

func _process(_delta: float) -> void:
	queue_redraw()

func _draw() -> void:
	if sheet_alpha <= 0.001:
		return
	var view := size
	draw_rect(Rect2(Vector2.ZERO, view), Color(0.08, 0.07, 0.05, sheet_alpha))
	var explorer_rect := _sheet_rect(view, false)
	var wren_rect := _sheet_rect(view, true)
	_draw_sheet(explorer_rect, false, -0.6)
	if wren_slide > 0.001:
		_draw_sheet(wren_rect, true, 2.2)

func _sheet_rect(view: Vector2, is_wren: bool) -> Rect2:
	var aspect := 1.3
	var side := clampf(wren_slide, 0.0, 1.0)
	if not vertical:
		var height := view.y * 0.78 * zoom
		var width := height * aspect
		var single := Rect2((view - Vector2(width, height)) * 0.5, Vector2(width, height))
		if is_wren:
			var target := Rect2(Vector2(view.x * 0.25 - width * 0.42, view.y * 0.5 - height * 0.42), Vector2(width, height) * 0.84)
			var start := Rect2(target.position - Vector2(view.x, 0), target.size)
			return Rect2(start.position.lerp(target.position, _ease(side)), target.size)
		var right := Rect2(Vector2(view.x * 0.75 - width * 0.42, view.y * 0.5 - height * 0.42), Vector2(width, height) * 0.84)
		return Rect2(single.position.lerp(right.position, _ease(side)), single.size.lerp(right.size, _ease(side)))
	var w := view.x * 0.9 * zoom
	var h := w / aspect
	var single_v := Rect2((view - Vector2(w, h)) * 0.5, Vector2(w, h))
	if is_wren:
		var target_v := Rect2(Vector2(view.x * 0.5 - w * 0.5, view.y * 0.27 - h * 0.5), Vector2(w, h))
		var start_v := Rect2(target_v.position - Vector2(0, view.y), target_v.size)
		return Rect2(start_v.position.lerp(target_v.position, _ease(side)), target_v.size)
	var lower := Rect2(Vector2(view.x * 0.5 - w * 0.5, view.y * 0.7 - h * 0.5), Vector2(w, h))
	return Rect2(single_v.position.lerp(lower.position, _ease(side)), single_v.size)

func _ease(x: float) -> float:
	return 1.0 - pow(1.0 - clampf(x, 0.0, 1.0), 3.0)

func _draw_sheet(rect: Rect2, is_wren: bool, tilt_degrees: float) -> void:
	var ink := INK_OLD if is_wren else INK
	ink.a = sheet_alpha
	var paper := PAPER_OLD if is_wren else PAPER
	paper.a = sheet_alpha
	draw_set_transform(rect.get_center(), deg_to_rad(tilt_degrees), Vector2.ONE)
	var local := Rect2(-rect.size * 0.5, rect.size)
	draw_rect(Rect2(local.position + Vector2(8, 10), local.size), Color(0, 0, 0, 0.35 * sheet_alpha))
	draw_rect(local, paper)
	draw_rect(local.grow(-local.size.x * 0.03), Color(ink, 0.5 * sheet_alpha), false, 1.5)
	var font := ThemeDB.fallback_font
	var unit := local.size.y
	var line := maxf(1.0, unit * (0.0025 if is_wren else 0.0035))
	var to_px := func(p: Vector2) -> Vector2: return local.position + p * local.size
	for feature in _seed_features:
		match feature[0]:
			"contour":
				draw_polyline(_wobble_ring(to_px.call(feature[1]), feature[2] * unit, feature[3], 28), Color(ink, 0.55 * sheet_alpha), line, true)
			"stream":
				var pts := PackedVector2Array()
				for p in feature[1]:
					pts.append(to_px.call(p))
				draw_polyline(pts, Color(ink, 0.7 * sheet_alpha), line * 1.4, true)
			"tree":
				var c: Vector2 = to_px.call(feature[1])
				draw_arc(c, feature[2] * unit, 0, TAU, 9, Color(ink, 0.7 * sheet_alpha), line, true)
				draw_line(c + Vector2(0, feature[2] * unit), c + Vector2(0, feature[2] * unit * 1.8), Color(ink, 0.7 * sheet_alpha), line)
	# Herd marks: a loose scatter of dots.
	for i in 6:
		var offset := Vector2(cos(i * 1.7) * 0.035, sin(i * 2.3) * 0.03)
		draw_circle(to_px.call(HERD + offset), unit * 0.008, ink)
	draw_circle(to_px.call(STRAY), unit * 0.008, ink)
	var title := "FERNREACH  -  SURVEY 1  -  W. TALLOWAY" if is_wren else "FERNREACH MEADOW"
	draw_string(font, local.position + Vector2(local.size.x * 0.05, local.size.y * 0.09), title, HORIZONTAL_ALIGNMENT_LEFT, -1, int(unit * 0.045), ink)
	if is_wren:
		draw_string(font, local.position + Vector2(local.size.x * 0.05, local.size.y * 0.95), "two years ago", HORIZONTAL_ALIGNMENT_LEFT, -1, int(unit * 0.035), Color(ink, 0.8 * sheet_alpha))
		# Wren's thumbnail-sized circle and question.
		var spot: Vector2 = to_px.call(STRAY)
		var pulse := 1.0 + 0.15 * wren_mark
		draw_polyline(_wobble_ring(spot, unit * 0.03 * pulse, 5, 18), Color("7a1e14", sheet_alpha), line * 1.6, true)
		draw_string(font, spot + Vector2(unit * 0.04, -unit * 0.02), "quiet?", HORIZONTAL_ALIGNMENT_LEFT, -1, int(unit * 0.045), Color("7a1e14", sheet_alpha))
		if wren_mark > 0.0:
			draw_arc(spot, unit * 0.075, 0, TAU, 32, Color(1, 0.95, 0.6, 0.55 * wren_mark * sheet_alpha), unit * 0.012, true)
	else:
		draw_string(font, local.position + Vector2(local.size.x * 0.05, local.size.y * 0.95), "camp rock  x", HORIZONTAL_ALIGNMENT_LEFT, -1, int(unit * 0.035), Color(ink, 0.8 * sheet_alpha))
		_draw_waves(to_px, unit, ink, line)
		if circle > 0.0:
			var ring := _wobble_ring(to_px.call(STRAY), unit * 0.3, 11, 64)
			var count := maxi(2, int(ring.size() * clampf(circle, 0.0, 1.0)))
			draw_polyline(ring.slice(0, count), Color("7a1e14", sheet_alpha), line * 2.2, true)
		if quiet_alpha > 0.0:
			draw_string(font, to_px.call(STRAY) + Vector2(-unit * 0.12, unit * 0.13), "QUIET", HORIZONTAL_ALIGNMENT_LEFT, -1, int(unit * 0.09), Color("7a1e14", quiet_alpha * sheet_alpha))
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

func _draw_waves(to_px: Callable, unit: float, ink: Color, line: float) -> void:
	var spots := [HERD + Vector2(0.06, -0.06), HERD + Vector2(-0.07, -0.05), HERD + Vector2(0.08, 0.05)]
	for i in spots.size():
		var amount := clampf(waves - i, 0.0, 1.0)
		if amount <= 0.0:
			continue
		var c: Vector2 = to_px.call(spots[i])
		for arc_index in 3:
			var reveal := clampf(amount * 3.0 - arc_index, 0.0, 1.0)
			if reveal <= 0.0:
				continue
			var r := unit * (0.012 + arc_index * 0.012)
			draw_arc(c, r, -0.7, -0.7 + 1.4 * reveal, 10, ink, line * 1.2, true)

func _wobble_ring(center: Vector2, radius: float, seed_value: int, points: int) -> PackedVector2Array:
	var result := PackedVector2Array()
	for i in points + 1:
		var a := TAU * float(i) / points - PI * 0.5
		var wobble := 1.0 + 0.05 * sin(a * 3.0 + seed_value) + 0.03 * sin(a * 7.0 + seed_value * 2.0)
		# Hand-drawn rings overshoot their start a little.
		if i == points:
			wobble *= 1.04
		result.append(center + Vector2(cos(a), sin(a)) * radius * wobble)
	return result
