class_name FeedbackAudio
extends Node
## Original synthesized feedback: no downloaded recordings or runtime network calls.
signal cue_played(kind: String)
var muted := false
var shutting_down := false
var sounds: Dictionary = {}
var played_count := 0
var step_clock := 0.0
var world: Node

func _ready() -> void:
	M24Music.shutdown_started.connect(stop_for_exit)
	if M24Music.shutting_down: stop_for_exit()
	for kind in ["step","gather","craft","hit","heal","victory","click","hatch","expedition_return","prime_awaken","guardian_telegraph","mutant_phase","mutant_special","melee_hit","ranged_hit","magic_hit","melee_ability","ranged_ability","magic_ability"]:
		sounds[kind] = synthesize(kind)

func synthesize(kind: String) -> AudioStreamWAV:
	var duration: float = {"step":0.10,"gather":0.22,"craft":0.5,"hit":0.16,"heal":0.55,"victory":0.9,"click":0.07,"hatch":0.75,"expedition_return":0.8,"prime_awaken":1.0,"guardian_telegraph":0.34,"mutant_phase":0.62,"mutant_special":0.4,"melee_hit":0.13,"ranged_hit":0.16,"magic_hit":0.32,"melee_ability":0.3,"ranged_ability":0.24,"magic_ability":0.48}.get(kind,0.15)
	var rate := 22050
	var samples := int(duration*rate)
	var bytes := PackedByteArray()
	bytes.resize(samples*2)
	var random := RandomNumberGenerator.new()
	random.seed = kind.hash()
	var filtered := 0.0
	for i in range(samples):
		var t := float(i)/rate
		var fraction := t/duration
		var envelope := sin(minf(1.0,fraction*18.0)*PI/2)*exp(-fraction*5.0)
		filtered = lerpf(filtered,random.randf_range(-1,1),0.3)
		var value := filtered
		match kind:
			"step": value = filtered*0.8 + sin(t*TAU*110)*0.12
			"gather": value = filtered*(0.5 + 0.5*sin(t*TAU*24))
			"hit": value = filtered*0.65 + sin(t*TAU*(160-100*fraction))*0.3
			"craft": value = (sin(t*TAU*660)+sin(t*TAU*990)*0.45)*0.3
			"heal": value = sin(t*TAU*(450+fraction*180))*0.25
			"victory":
				var pitch: float = [440,550,660][mini(2,int(fraction*3))]
				value = sin(t*TAU*pitch)*0.28
			"click": value = sin(t*TAU*500)*0.18
			"hatch": value = (sin(t*TAU*720)+sin(t*TAU*1080))*0.17
			"expedition_return": value = (sin(t*TAU*520)+sin(t*TAU*780)+sin(t*TAU*1040))*0.12
			"prime_awaken": value = sin(t*TAU*(340+fraction*760))*0.2
			"guardian_telegraph": value = sin(t*TAU*(180-70*fraction))*0.26
			"mutant_phase": value = (sin(t*TAU*230)+sin(t*TAU*345))*0.17
			"mutant_special": value = sin(t*TAU*(280-110*fraction))*0.24
			"melee_hit": value = filtered*0.42 + sin(t*TAU*(210-115*fraction))*0.24
			"ranged_hit": value = filtered*0.32 + sin(t*TAU*(920-620*fraction))*0.25
			"magic_hit": value = (sin(t*TAU*(670+fraction*310))+sin(t*TAU*(1005+fraction*450))*0.4)*0.18
			"melee_ability": value = (sin(t*TAU*(145+fraction*95))+sin(t*TAU*(218+fraction*145))*0.48)*0.2
			"ranged_ability": value = filtered*0.38 + sin(t*TAU*(610-280*fraction))*0.25
			"magic_ability": value = (sin(t*TAU*(420+fraction*720))+sin(t*TAU*(630+fraction*1080))*0.42)*0.19
		bytes.encode_s16(i*2,int(clampf(value*envelope,-1,1)*20000))
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = rate
	stream.data = bytes
	return stream

func play(kind: String, volume := -14.0) -> void:
	if shutting_down or not sounds.has(kind):
		return
	cue_played.emit(kind)
	if muted or get_child_count() >= 8:
		return
	var sound := AudioStreamPlayer.new()
	sound.stream = sounds[kind]
	if AudioServer.get_bus_index("UI")>=0 and kind=="click":sound.bus="UI"
	elif AudioServer.get_bus_index("Effects")>=0:sound.bus="Effects"
	elif AudioServer.get_bus_index("SFX")>=0:sound.bus="SFX"
	sound.volume_db = volume
	add_child(sound)
	sound.finished.connect(sound.queue_free)
	sound.play()
	played_count += 1

func set_muted(value: bool) -> void:
	muted = value
	if muted:
		for sound in get_children():
			sound.stop()
			sound.queue_free()

func _physics_process(delta: float) -> void:
	step_clock -= delta
	if is_instance_valid(world) and is_instance_valid(world.player):
		if Vector2(world.player.velocity.x,world.player.velocity.z).length() > 0.6 and world.player.is_on_floor() and step_clock <= 0:
			play("step",-18)
			step_clock = 0.31

func stop_for_exit() -> void:
	shutting_down = true
	# Do not start or retain feedback while the engine is tearing down audio.
	for child in get_children():
		if child is AudioStreamPlayer:
			child.stop()
			child.stream = null

func _exit_tree() -> void:
	stop_for_exit()
	sounds.clear()
