class_name M34HUD
extends M33HUD
## M34 gives each audio layer its own saved volume and mute control.

func setup(world:Node)->void:
	super.setup(world)
	if not get_tree().node_added.is_connected(_on_node_added):get_tree().node_added.connect(_on_node_added)
	for button in root_control.find_children("*","Button",true,false):_wire_audio_button(button as Button)
	for label in root_control.find_children("*","Label",true,false):
		if label.text=="PRIMALBOUND / M33":label.text="PRIMALBOUND / M34"
	set_status("M34 / layered soundtrack, biome ambience and readable event cues. Audio preferences stay separate from campaign saves.")
	_sync_sound_button()

func _on_node_added(node:Node)->void:
	if node is Button:call_deferred("_wire_audio_button",node)

func _wire_audio_button(button:Button)->void:
	if is_instance_valid(button) and is_instance_valid(root_control) and root_control.is_ancestor_of(button) and not button.pressed.is_connected(_play_ui_click):
		button.pressed.connect(_play_ui_click)

func _play_ui_click()->void:
	if is_instance_valid(adventure) and is_instance_valid(adventure.audio):adventure.audio.play("click",-18.0)

func toggle_audio()->void:
	M24Music.set_effects_muted(not M24Music.effects_muted)
	_sync_sound_button()

func _sync_sound_button()->void:
	if is_instance_valid(sound_button):sound_button.text="SFX: %s [M]"%("OFF" if M24Music.effects_muted else "ON")

func _audio_row(body:VBoxContainer,title:String,volume:int,muted:bool,volume_action:Callable,mute_action:Callable)->void:
	var row:=HBoxContainer.new();row.add_theme_constant_override("separation",10);body.add_child(row)
	var name_label:=_label(row,title,13,PrimalPalette.AMBER_PALE);name_label.custom_minimum_size.x=104
	var slider:=HSlider.new();slider.min_value=0;slider.max_value=100;slider.step=1;slider.value=volume
	slider.size_flags_horizontal=Control.SIZE_EXPAND_FILL;slider.custom_minimum_size.x=200;row.add_child(slider)
	var value_label:=_label(row,"%d%%"%volume,12);value_label.custom_minimum_size.x=40
	slider.value_changed.connect(func(value:float):volume_action.call(roundi(value));value_label.text="%d%%"%roundi(value))
	var mute:=CheckBox.new();mute.text="Mute";mute.button_pressed=muted;row.add_child(mute);mute.toggled.connect(func(value:bool):mute_action.call(value);_sync_sound_button())

func open_audio_settings()->void:
	var body:=_service_title("MUSIC, AMBIENCE & SOUND")
	modal.offset_left=-390;modal.offset_top=-220;modal.offset_right=390;modal.offset_bottom=220
	body.size_flags_horizontal=Control.SIZE_EXPAND_FILL;body.size_flags_vertical=Control.SIZE_EXPAND_FILL
	_label(body,"Adjust each layer independently. Ambience changes with the region; warnings stay visible when sound is muted.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var audio:=M24Music
	_audio_row(body,"MASTER",audio.master_volume,audio.master_muted,audio.set_master_volume,audio.set_master_muted)
	_audio_row(body,"MUSIC",audio.music_volume,audio.music_muted,audio.set_music_volume,audio.set_music_muted)
	_audio_row(body,"AMBIENCE",audio.ambience_volume,audio.ambience_muted,audio.set_ambience_volume,audio.set_ambience_muted)
	_audio_row(body,"EFFECTS",audio.effects_volume,audio.effects_muted,audio.set_effects_volume,audio.set_effects_muted)
	_audio_row(body,"INTERFACE",audio.ui_volume,audio.ui_muted,audio.set_ui_volume,audio.set_ui_muted)
	_button(body,"CLOSE",func():modal.hide())
