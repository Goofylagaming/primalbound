extends Node
## M24 soundtrack and M34 layered audio, crossfades, and saved category controls.

signal shutdown_started

const SETTINGS_PATH:="user://audio_preferences.ini"
const FADE_SECONDS:=1.6
const TRACKS:={
	"sanctuary":"res://assets/music/m24_sanctuary.wav",
	"exploration":"res://assets/music/m24_exploration.wav",
	"combat":"res://assets/music/m24_combat.wav"
}
const AMBIENCE_TRACKS:={
	"forest":"res://assets/ambience/m34_forest.wav",
	"wetland":"res://assets/ambience/m34_wetland.wav",
	"coast":"res://assets/ambience/m34_coast.wav",
	"volcanic":"res://assets/ambience/m34_volcanic.wav",
	"ice_crystal":"res://assets/ambience/m34_ice_crystal.wav",
	"ruins_bones":"res://assets/ambience/m34_ruins_bones.wav",
	"rift":"res://assets/ambience/m34_rift.wav",
	"settlement":"res://assets/ambience/m34_settlement.wav"
}

var master_volume:=100
var music_volume:=72
var ambience_volume:=68
var effects_volume:=82
var ui_volume:=90
var master_muted:=false
var music_muted:=false
var ambience_muted:=false
var effects_muted:=false
var ui_muted:=false
# Keep the M24 property names readable for earlier UI and verification callers.
var sfx_volume:=82
var sfx_muted:=false
var current_context:=""
var current_ambience:=""
var switch_count:=0
var ambience_switch_count:=0
var players:Array[AudioStreamPlayer]=[]
var ambience_players:Array[AudioStreamPlayer]=[]
var active_player:=0
var active_ambience_player:=0
var shutting_down:=false

func _ready()->void:
	_ensure_bus("Music")
	_ensure_bus("Ambience")
	_ensure_bus("Effects")
	_ensure_bus("UI")
	_ensure_bus("SFX")
	var sfx_index:=AudioServer.get_bus_index("SFX")
	if sfx_index>=0:AudioServer.set_bus_send(sfx_index,"Effects")
	_load_preferences()
	for index in 2:
		var music_player:=AudioStreamPlayer.new();music_player.name="MusicPlayer%d"%index;music_player.bus="Music";music_player.volume_db=-60
		add_child(music_player);players.append(music_player)
		var ambience_player:=AudioStreamPlayer.new();ambience_player.name="AmbiencePlayer%d"%index;ambience_player.bus="Ambience";ambience_player.volume_db=-60
		add_child(ambience_player);ambience_players.append(ambience_player)
	_apply_volumes()

func _stop_players(target:Array[AudioStreamPlayer])->void:
	for player in target:
		if is_instance_valid(player):
			player.stop()
			player.stream=null

func _stop_playback()->void:
	_stop_players(players);_stop_players(ambience_players)
	current_context="";current_ambience=""

func stop_for_exit()->void:
	if shutting_down:return
	shutting_down=true
	shutdown_started.emit()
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
	var values:={
		"Master":[master_volume,master_muted],"Music":[music_volume,music_muted],
		"Ambience":[ambience_volume,ambience_muted],"Effects":[effects_volume,effects_muted],"UI":[ui_volume,ui_muted]
	}
	for bus_name in values:
		var index:=AudioServer.get_bus_index(str(bus_name))
		if index>=0:
			var settings:Array=values[bus_name]
			AudioServer.set_bus_volume_db(index,-80.0 if bool(settings[1]) else _volume_db(int(settings[0])))
	var sfx_index:=AudioServer.get_bus_index("SFX")
	if sfx_index>=0:AudioServer.set_bus_volume_db(sfx_index,0.0)

func set_master_volume(value:int)->void:master_volume=clampi(value,0,100);_apply_volumes();_save_preferences()
func set_music_volume(value:int)->void:music_volume=clampi(value,0,100);_apply_volumes();_save_preferences()
func set_ambience_volume(value:int)->void:ambience_volume=clampi(value,0,100);_apply_volumes();_save_preferences()
func set_effects_volume(value:int)->void:effects_volume=clampi(value,0,100);sfx_volume=effects_volume;_apply_volumes();_save_preferences()
func set_ui_volume(value:int)->void:ui_volume=clampi(value,0,100);_apply_volumes();_save_preferences()
func set_master_muted(value:bool)->void:master_muted=value;_apply_volumes();_save_preferences()
func set_music_muted(value:bool)->void:music_muted=value;_apply_volumes();_save_preferences()
func set_ambience_muted(value:bool)->void:ambience_muted=value;_apply_volumes();_save_preferences()
func set_effects_muted(value:bool)->void:effects_muted=value;sfx_muted=value;_apply_volumes();_save_preferences()
func set_ui_muted(value:bool)->void:ui_muted=value;_apply_volumes();_save_preferences()
func set_sfx_volume(value:int)->void:set_effects_volume(value)
func set_sfx_muted(value:bool)->void:set_effects_muted(value)

func _crossfade(stream:AudioStream,targets:Array[AudioStreamPlayer],active:int)->int:
	if targets.size()<2:return active
	var next_index:=1-active;var next:=targets[next_index];var old:=targets[active]
	next.stop();next.stream=stream;next.volume_db=-60.0;next.play()
	var fade:=create_tween();fade.tween_property(next,"volume_db",0.0,FADE_SECONDS)
	if old.playing:
		fade.parallel().tween_property(old,"volume_db",-60.0,FADE_SECONDS)
		fade.finished.connect(func():old.stop();old.stream=null)
	return next_index

func set_context(context:String)->void:
	if shutting_down:return
	if context=="guardian":context="combat"
	if context not in ["sanctuary","exploration","combat"] or context==current_context:return
	if DisplayServer.get_name()=="headless":
		current_context=context;switch_count+=1;return
	var stream:=load(str(TRACKS.get(context,""))) as AudioStreamWAV
	if stream==null:return
	stream.loop_mode=AudioStreamWAV.LOOP_FORWARD
	current_context=context;switch_count+=1
	active_player=_crossfade(stream,players,active_player)

func set_ambience(family:String)->void:
	if shutting_down or family==current_ambience:return
	if family.is_empty():
		if DisplayServer.get_name()=="headless":current_ambience="";ambience_switch_count+=1;return
		var old:=ambience_players[active_ambience_player]
		if old.playing:
			var fade:=create_tween();fade.tween_property(old,"volume_db",-60.0,FADE_SECONDS);fade.finished.connect(func():old.stop();old.stream=null)
		current_ambience="";ambience_switch_count+=1;return
	if not AMBIENCE_TRACKS.has(family):return
	if DisplayServer.get_name()=="headless":
		current_ambience=family;ambience_switch_count+=1;return
	var stream:=load(str(AMBIENCE_TRACKS[family])) as AudioStreamWAV
	if stream==null:return
	stream.loop_mode=AudioStreamWAV.LOOP_FORWARD
	current_ambience=family;ambience_switch_count+=1
	active_ambience_player=_crossfade(stream,ambience_players,active_ambience_player)

func _load_preferences()->void:
	var cfg:=ConfigFile.new();if cfg.load(SETTINGS_PATH)!=OK:return
	var old_sfx_volume=cfg.get_value("audio","sfx_volume",sfx_volume)
	var old_sfx_muted=cfg.get_value("audio","sfx_muted",false)
	var values:={
		"master_volume":["master_volume",master_volume],"music_volume":["music_volume",music_volume],
		"ambience_volume":["ambience_volume",ambience_volume],"effects_volume":["effects_volume",old_sfx_volume],
		"ui_volume":["ui_volume",ui_volume]
	}
	for key in values:
		var entry:Array=values[key];var value=cfg.get_value("audio",str(entry[0]),entry[1])
		if value is int or value is float:set(str(key),clampi(roundi(float(value)),0,100))
	var bool_values:={
		"master_muted":["master_muted",false],"music_muted":["music_muted",false],
		"ambience_muted":["ambience_muted",false],"effects_muted":["effects_muted",old_sfx_muted],"ui_muted":["ui_muted",false]
	}
	for key in bool_values:
		var entry:Array=bool_values[key]
		set(str(key),bool(cfg.get_value("audio",str(entry[0]),entry[1])))
	sfx_volume=effects_volume;sfx_muted=effects_muted

func _save_preferences()->void:
	var cfg:=ConfigFile.new()
	for key in ["master_volume","music_volume","ambience_volume","effects_volume","ui_volume","master_muted","music_muted","ambience_muted","effects_muted","ui_muted"]:cfg.set_value("audio",key,get(key))
	# Continue writing the M24 keys so rollback builds still retain their SFX settings.
	cfg.set_value("audio","sfx_volume",effects_volume);cfg.set_value("audio","sfx_muted",effects_muted)
	cfg.save(SETTINGS_PATH)
