extends Node
## M24 original music playback, context crossfades and saved independent audio preferences.

const SETTINGS_PATH:="user://audio_preferences.ini"
const FADE_SECONDS:=1.6
const TRACKS:={
	"sanctuary":"res://assets/music/m24_sanctuary.wav",
	"exploration":"res://assets/music/m24_exploration.wav",
	"combat":"res://assets/music/m24_combat.wav"
}
var music_volume:=72
var sfx_volume:=82
var music_muted:=false
var sfx_muted:=false
var current_context:=""
var switch_count:=0
var players:Array[AudioStreamPlayer]=[]
var active_player:=0
var shutting_down:=false

func _ready()->void:
	_ensure_bus("Music")
	_ensure_bus("SFX")
	_load_preferences()
	for index in 2:
		var player:=AudioStreamPlayer.new();player.name="MusicPlayer%d"%index;player.bus="Music";player.volume_db=-60
		add_child(player);players.append(player)
	_apply_volumes()

func _stop_playback()->void:
	for player in players:
		if is_instance_valid(player):
			player.stop()
			player.stream=null
	current_context=""

func stop_for_exit()->void:
	shutting_down=true
	_stop_playback()

func _notification(what:int)->void:
	if what==NOTIFICATION_PREDELETE:stop_for_exit()

func _ensure_bus(bus_name:String)->void:
	var index:=AudioServer.get_bus_index(bus_name)
	if index<0:
		AudioServer.add_bus();index=AudioServer.bus_count-1;AudioServer.set_bus_name(index,bus_name)
	AudioServer.set_bus_send(index,"Master")

func _volume_db(percent:int)->float:
	return -80.0 if percent<=0 else linear_to_db(float(clampi(percent,0,100))/100.0)

func _apply_volumes()->void:
	var music_index:=AudioServer.get_bus_index("Music");var sfx_index:=AudioServer.get_bus_index("SFX")
	if music_index>=0:AudioServer.set_bus_volume_db(music_index,-80.0 if music_muted else _volume_db(music_volume))
	if sfx_index>=0:AudioServer.set_bus_volume_db(sfx_index,-80.0 if sfx_muted else _volume_db(sfx_volume))

func set_music_volume(value:int)->void:music_volume=clampi(value,0,100);_apply_volumes();_save_preferences()
func set_sfx_volume(value:int)->void:sfx_volume=clampi(value,0,100);_apply_volumes();_save_preferences()
func set_music_muted(value:bool)->void:music_muted=value;_apply_volumes();_save_preferences()
func set_sfx_muted(value:bool)->void:sfx_muted=value;_apply_volumes();_save_preferences()

func set_context(context:String)->void:
	if shutting_down:return
	if context=="guardian":context="combat" # M25 supplies a dedicated layer when the encounters arrive.
	if context not in ["sanctuary","exploration","combat"]:return
	if context==current_context:return
	# Headless verification tracks context without sending looped WAV streams
	# through Godot's unavailable audio device.
	if DisplayServer.get_name()=="headless":
		current_context=context;switch_count+=1
		return
	var path:=str(TRACKS.get(context,""));var stream:=load(path) as AudioStreamWAV
	if stream==null:return
	stream.loop_mode=AudioStreamWAV.LOOP_FORWARD
	current_context=context;switch_count+=1
	if players.size()<2:return
	var next_index:=1-active_player;var next:=players[next_index];var old:=players[active_player]
	next.stop();next.stream=stream;next.volume_db=-60.0;next.play()
	var fade:=create_tween();fade.tween_property(next,"volume_db",0.0,FADE_SECONDS)
	if old.playing:
		fade.parallel().tween_property(old,"volume_db",-60.0,FADE_SECONDS)
		fade.finished.connect(func():old.stop();old.stream=null)
	active_player=next_index

func _load_preferences()->void:
	var cfg:=ConfigFile.new();if cfg.load(SETTINGS_PATH)!=OK:return
	var mv=cfg.get_value("audio","music_volume",music_volume);var sv=cfg.get_value("audio","sfx_volume",sfx_volume)
	if mv is int or mv is float:music_volume=clampi(roundi(float(mv)),0,100)
	if sv is int or sv is float:sfx_volume=clampi(roundi(float(sv)),0,100)
	music_muted=bool(cfg.get_value("audio","music_muted",false));sfx_muted=bool(cfg.get_value("audio","sfx_muted",false))

func _save_preferences()->void:
	var cfg:=ConfigFile.new();cfg.set_value("audio","music_volume",music_volume);cfg.set_value("audio","sfx_volume",sfx_volume)
	cfg.set_value("audio","music_muted",music_muted);cfg.set_value("audio","sfx_muted",sfx_muted);cfg.save(SETTINGS_PATH)

