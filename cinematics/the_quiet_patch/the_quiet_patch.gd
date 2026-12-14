extends "res://cinematics/shared/film_director.gd"
## Short film 2: The Quiet Patch (about 64 seconds).
## While mapping a meadow, the Explorer notices one animal has stopped calling
## to its herd, and draws the first quiet patch on their map.
## Shot list: docs "The Hollow Crown: 10 short films", clip 2.

const Hollowing := preload("res://cinematics/shared/hollowing.gd")
const MeadowSet := preload("res://cinematics/shared/meadow_set.gd")
const SurveyMap := preload("res://cinematics/shared/survey_map.gd")
const SFX := "res://assets/film/sfx/"

const CAMP := Vector3(-9.0, 0.0, 6.0)        # the Explorer's rock
const STRAY := Vector3(1.0, 0.0, 3.0)        # the animal that goes quiet
const APPROACH := Vector3(-0.9, 0.0, 5.7)    # where the Explorer stops at dawn
const HERD_EXIT := Vector3(0.8, 0.0, -0.6)   # direction the herd wanders off

var meadow: Node3D
var explorer: Node3D
var stray: Dictionary
var herd: Array[Dictionary] = []
var survey: Control
var _dawn_applied := false

# --- Set ----------------------------------------------------------------------

func build_set() -> void:
	duration = 64.0
	meadow = MeadowSet.new()
	add_child(meadow)
	meadow.build(41)
	meadow.seat_rock(CAMP + Vector3(0.0, 0.0, 0.05))
	_morning()
	# The herd: five grazers plus the stray at the herd's near edge.
	var spots := [Vector3(6, 0, -3), Vector3(9, 0, -0.5), Vector3(4, 0, -6.5), Vector3(10, 0, -7), Vector3(7.5, 0, 1.5)]
	for index in spots.size():
		herd.append(_grazer(spots[index], -PI * 0.5 + [0.2, -0.35, 0.5, -0.15, 0.3][index], index))
	stray = _grazer(STRAY, -PI * 0.5 + 0.15, 9)
	stray.still = true
	# Calls: which animal lifts its head and when (seconds).
	herd[0].calls = [1.4, 7.5, 13.4]
	herd[1].calls = [4.2, 8.9, 25.2]
	herd[4].calls = [10.3, 16.4]
	herd[2].calls = [19.8]
	explorer = _explorer()
	survey = SurveyMap.new()
	survey.vertical = vertical
	insert_layer().add_child(survey)
	_sound_design()
	_words()

func _grazer(pos: Vector3, yaw: float, index: int) -> Dictionary:
	var visual := ActorVisual.new()
	visual.name = "Grazer%d" % index
	add_child(visual)
	visual.configure("ceratopsian")
	visual.set_physics_process(false)
	Hollowing.add_eyes(visual)
	pos.y = meadow.height_at(pos.x, pos.z)
	visual.position = pos
	visual.rotation.y = yaw
	var head := visual.species_head as Node3D
	return {"visual": visual, "home": pos, "yaw": yaw, "phase": float(index) * 1.37,
		"calls": [], "still": false, "head_y": head.position.y, "head_z": head.position.z}

func _explorer() -> Node3D:
	var visual := ActorVisual.new()
	visual.name = "Explorer"
	add_child(visual)
	visual.configure("human")
	visual.set_physics_process(false)
	visual.set_equipped(false)
	visual.position = Vector3(CAMP.x, meadow.height_at(CAMP.x, CAMP.z), CAMP.z)
	visual.rotation.y = -PI * 0.5
	var animator := visual.animator as AnimationPlayer
	animator.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	var skeleton := visual.skeleton as Skeleton3D
	# A survey board in the left hand and a pencil in the right.
	var left := BoneAttachment3D.new()
	left.bone_name = "handslot.l"
	skeleton.add_child(left)
	VisualFactory.add_box(left, "SurveyBoard", Vector3(0.36, 0.02, 0.27), Vector3(0.0, 0.02, 0.1), Color("d9c9a0"), Vector3(0, 0, 90))
	var right := BoneAttachment3D.new()
	right.bone_name = "handslot.r"
	skeleton.add_child(right)
	VisualFactory.add_cylinder(right, "Pencil", 0.012, 0.17, Vector3(0, 0.04, 0), Color("c9a03c"))
	return visual

# --- Lighting -------------------------------------------------------------------

func _morning() -> void:
	sun.rotation_degrees = Vector3(-36, -145, 0)
	sun.light_color = Color("fff0d4")
	sun.light_energy = 1.15
	sky_material.sky_top_color = Color("3f78b5")
	sky_material.sky_horizon_color = Color("a9c4cf")
	sky_material.ground_horizon_color = Color("a9c4cf")
	sky_material.ground_bottom_color = Color("4a5a44")
	environment.fog_light_color = Color("b7c9c4")
	environment.fog_density = 0.004
	environment.ambient_light_energy = 0.65

func _dawn() -> void:
	sun.rotation_degrees = Vector3(-8, -105, 0)
	sun.light_color = Color("ffb184")
	sun.light_energy = 0.95
	sky_material.sky_top_color = Color("33466d")
	sky_material.sky_horizon_color = Color("eeac88")
	sky_material.ground_horizon_color = Color("eeac88")
	sky_material.ground_bottom_color = Color("3a3a40")
	environment.fog_light_color = Color("d7a993")
	environment.fog_density = 0.008
	environment.ambient_light_energy = 0.5
	for entry in herd:
		(entry.visual as Node3D).hide()
	Hollowing.set_bone(stray.visual, 0.9)
	meadow.bone_patch(stray.home, 3.4)
	meadow.bleach_ground(stray.home, 3.8, 1.0)

# --- Sound and words ----------------------------------------------------------

func _sound_design() -> void:
	loop("forest", "res://assets/ambience/m34_forest.wav", -6.0)
	loop("wind", SFX + "wind_loop.wav", -4.0)
	loop_level("wind", 0.0)
	for entry in herd:
		for when in entry.calls:
			var far: bool = (entry.home as Vector3).distance_to(CAMP) > 16.0 or when > 23.0
			cue(when, SFX + ("herd_call_far.wav" if far else ("herd_call_a.wav" if int(when) % 2 == 0 else "herd_call_b.wav")), -3.0 if not far else -6.0, 1.0 + 0.05 * float(entry.phase))
	for when in [7.7, 9.1, 10.5]:
		cue(when, SFX + "pencil_scratch.wav", -8.0)
	cue(46.6, SFX + "reveal_sting.wav", -2.0)
	cue(51.0, SFX + "pencil_circle.wav", -6.0)
	cue(53.3, SFX + "pencil_scratch.wav", -6.0)
	cue(55.0, SFX + "paper_slide.wav", -4.0)

func _words() -> void:
	subtitle(19.6, 22.7, "Come on. Answer them.")
	fade(0.0, 1.2, 1.0, 0.0)
	fade(32.6, 33.6, 0.0, 1.0)
	fade(34.0, 35.4, 1.0, 0.0)
	fade(59.8, 60.8, 0.0, 1.0)
	title_card(34.0, 36.4, "Next morning", 0.7)
	title_card(61.0, 64.0, "PRIMALBOUND WORLD\nThe Hollow Crown", 0.9)

# --- Direction ----------------------------------------------------------------

func direct(time: float) -> void:
	if time >= 33.6 and not _dawn_applied:
		_dawn_applied = true
		_dawn()
	_animate_herd(time)
	_animate_stray(time)
	_animate_explorer(time)
	_audio(time)
	_inserts(time)
	_camera(time)

func _camera(time: float) -> void:
	var stray_head := STRAY + Vector3(1.3, 1.3, 0.0)
	if time < 7.0:
		frame(Vector3(-15.5, 2.6, 11.5), Vector3(-14.2, 2.4, 10.3), Vector3(1, 1.2, -0.5), Vector3(1.5, 1.2, -0.5), smooth(0, 7, time), 45)
	elif time < 12.0:
		frame(Vector3(-14.2, 2.4, 10.3), Vector3(-14.2, 2.4, 10.3), Vector3(1.5, 1.2, -0.5), Vector3(1.5, 1.2, -0.5), 1.0, 45)
	elif time < 19.0:
		frame(Vector3(-1.6, 1.7, 10.2), Vector3(-0.9, 1.6, 9.0), STRAY + Vector3(0.6, 1.1, -0.6), STRAY + Vector3(0.6, 1.1, -0.6), smooth(12, 19, time), 38)
	elif time < 23.0:
		frame(Vector3(-6.4, 1.4, 5.1), Vector3(-6.7, 1.38, 5.3), CAMP + Vector3(0.0, 1.3, 0.05), CAMP + Vector3(0.0, 1.28, 0.05), smooth(19, 23, time), 34)
	elif time < 34.0:
		frame(Vector3(-13.0, 5.5, 15.0), Vector3(-10.5, 4.3, 12.2), STRAY + Vector3(0, 0.8, -0.5), STRAY + Vector3(0, 0.9, 0), smooth(23, 33, time), 42)
	elif time < 42.0:
		frame(Vector3(-10.5, 4.3, 12.2), Vector3(-9.6, 3.9, 11.2), STRAY + Vector3(0, 0.9, 0), STRAY + Vector3(0, 0.9, 0), smooth(34, 42, time), 42)
	elif time < 45.5:
		var walker := explorer.position
		frame(walker + Vector3(-3.4, 2.1, 3.0), walker + Vector3(-3.4, 2.1, 3.0), stray_head, stray_head, 0.0, 42)
	elif time < 48.5:
		# Sit where the head ends up looking, so the turn lands in the lens.
		var head := (stray.visual.species_head as Node3D).global_position
		var end_yaw: float = stray.yaw - 0.7 - 1.3
		var toward := Vector3(-sin(end_yaw), 0.0, -cos(end_yaw))
		var side := toward.cross(Vector3.UP).normalized()
		var spot := head + toward * 4.3 + side * 0.6 + Vector3(0, 0.2, 0)
		frame(spot, spot + toward * -0.6, head, head, smooth(45.5, 48.5, time), 34)
	elif time < 50.5:
		frame(Vector3(-5.2, 1.5, 1.6), Vector3(-5.4, 1.5, 1.4), APPROACH + Vector3(0.6, 1.0, -1.2), APPROACH + Vector3(0.2, 1.0, -1.0), smooth(48.5, 50.5, time), 42)
	else:
		frame(Vector3(-5.4, 1.5, 1.4), Vector3(-5.4, 1.5, 1.4), APPROACH + Vector3(0.2, 1.0, -1.0), APPROACH + Vector3(0.2, 1.0, -1.0), 1.0, 42)

func _inserts(time: float) -> void:
	survey.position = Vector2.ZERO
	survey.size = get_viewport().get_visible_rect().size
	var first := linear(7.0, 7.3, time) * (1.0 - linear(11.8, 12.0, time))
	var second := linear(50.5, 50.8, time)
	survey.sheet_alpha = maxf(first, second)
	survey.waves = linear(7.6, 8.4, time) + linear(9.0, 9.8, time) + linear(10.4, 11.2, time)
	survey.circle = linear(51.0, 53.2, time)
	survey.quiet_alpha = linear(53.3, 53.8, time)
	survey.wren_slide = linear(55.0, 56.2, time)
	survey.wren_mark = smooth(57.0, 58.0, time)
	survey.zoom = 1.0 + 0.04 * linear(7.0, 12.0, time) * (1.0 - second) + 0.05 * linear(50.5, 60.0, time)

func _audio(time: float) -> void:
	# The meadow goes quiet as the herd leaves; only wind is left by dawn.
	var hush := linear(24.0, 31.0, time)
	loop_level("forest", lerpf(1.0, 0.06, hush) * (1.0 - linear(59.8, 61.0, time)))
	loop_level("wind", lerpf(0.0, 0.9, hush) * (1.0 - linear(60.0, 62.0, time)))

# --- Actors -------------------------------------------------------------------

func _call_lift(calls: Array, time: float) -> float:
	var lift := 0.0
	for when in calls:
		lift = maxf(lift, smooth(when - 0.35, when + 0.15, time) * (1.0 - smooth(when + 1.2, when + 1.9, time)))
	return lift

func _animate_herd(time: float) -> void:
	var leave := linear(23.5, 33.0, time)
	for entry in herd:
		var visual := entry.visual as ActorVisual
		var dir := HERD_EXIT.normalized()
		var walking: bool = time > 23.5 + entry.phase * 0.3 and time < 34.0
		var distance: float = maxf(0.0, time - (23.5 + entry.phase * 0.3)) * 1.7
		var pos: Vector3 = entry.home + dir * distance
		pos.y = meadow.height_at(pos.x, pos.z)
		visual.position = pos
		var walk_yaw := atan2(-dir.x, -dir.z)
		visual.rotation.y = lerp_angle(entry.yaw, walk_yaw, smooth(23.5, 25.0, time))
		var graze := -0.62 + 0.06 * sin(time * 5.5 + entry.phase)
		var pitch := lerpf(graze, 0.32, _call_lift(entry.calls, time))
		pitch = lerpf(pitch, -0.08, smooth(23.0, 24.5, time))
		_pose(entry, pitch, 0.0, 1.0 if walking else 0.0, time)
	if leave >= 1.0:
		return

func _animate_stray(time: float) -> void:
	var visual := stray.visual as ActorVisual
	# Before it goes quiet it grazes like the others; from 12 s it stands still.
	var quiet := smooth(11.0, 12.0, time)
	var graze := -0.62 + 0.06 * sin(time * 5.5 + 2.0)
	var pitch := lerpf(graze, -0.22, quiet)
	var yaw := 0.0
	var body_turn := 0.0
	if time > 45.5:
		# The slow turn towards the Explorer.
		var k := smooth(46.0, 48.2, time)
		yaw = -1.3 * k
		body_turn = -0.7 * k
		pitch = lerpf(pitch, -0.05, k)
	visual.rotation.y = stray.yaw + body_turn
	_pose(stray, pitch, yaw, 0.0, time if quiet < 1.0 else 0.0)

func _pose(entry: Dictionary, pitch: float, yaw: float, gait: float, time: float) -> void:
	var visual := entry.visual as ActorVisual
	var head := visual.species_head as Node3D
	head.rotation = Vector3(pitch, yaw, 0.0)
	# Lower the whole head towards the grass as the nose drops.
	var drop := clampf(-pitch, 0.0, 0.7)
	head.position.y = float(entry.head_y) - drop * 0.75
	head.position.z = float(entry.head_z) - drop * 0.25
	for index in visual.species_limbs.size():
		var limb := visual.species_limbs[index] as Node3D
		limb.rotation.x = sin(time * 6.5 + float(index % 2) * PI + (PI * 0.5 if index >= 2 else 0.0)) * 0.42 * gait
	if is_instance_valid(visual.species_tail):
		(visual.species_tail as Node3D).rotation.y = sin(time * 1.6 + float(entry.phase)) * (0.1 if not entry.still else 0.015)
	if is_instance_valid(visual.species_body):
		var body := visual.species_body as MeshInstance3D
		body.scale = visual.species_body_base_scale * (1.0 + sin(time * 1.8 + float(entry.phase)) * 0.012)
	visual.model.position.y = absf(sin(time * 6.5)) * 0.05 * gait

func _animate_explorer(time: float) -> void:
	var clip := "Sit_Chair_Idle"
	var local := time
	var start := Vector3(CAMP.x, 0, CAMP.z)
	var pos := start
	var facing := -PI * 0.5
	if time >= 39.0 and time < 41.2:
		clip = "Sit_Chair_StandUp"
		local = time - 39.0
	elif time >= 41.2 and time < 42.0:
		clip = "Idle"
		local = time - 41.2
	elif time >= 42.0 and time < 45.5:
		clip = "Walking_A"
		local = time - 42.0
		pos = start.lerp(APPROACH, linear(42.0, 45.5, time))
		facing = atan2(-(APPROACH - start).x, -(APPROACH - start).z)
	elif time >= 45.5 and time < 48.4:
		clip = "Idle"
		local = time - 45.5
		pos = APPROACH
		facing = atan2(-(STRAY - APPROACH).x, -(STRAY - APPROACH).z)
	elif time >= 48.4:
		clip = "Walking_Backwards"
		local = time - 48.4
		var away := (APPROACH - STRAY).normalized()
		pos = APPROACH + away * 0.95 * minf(time - 48.4, 2.4)
		facing = atan2(-(STRAY - APPROACH).x, -(STRAY - APPROACH).z)
	pos.y = meadow.height_at(pos.x, pos.z)
	explorer.position = pos
	explorer.rotation.y = facing
	var animator := explorer.animator as AnimationPlayer
	if animator.current_animation != clip:
		animator.play(clip, 0.0)
	var length := animator.get_animation(clip).length
	if clip == "Sit_Chair_StandUp":
		local = minf(local * (length / 2.2), length - 0.001)
	else:
		local = fmod(local, length)
	animator.seek(local, true)
