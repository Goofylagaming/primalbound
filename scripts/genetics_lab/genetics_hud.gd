class_name GeneticsHUD
extends NurseryHUD

var genetics_view:=false
var genetics_notice:=""
var selected_hybrid:="twin-rex"

func setup(world:Node)->void:
	super.setup(world)
	reset_confirm.title="Start a new M24 expedition?"
	reset_confirm.dialog_text="Reset M24 progress? Earlier milestone saves remain unchanged. The previous M24 save is backed up."
	import_confirm.title="Import M23 progress?"
	import_confirm.dialog_text="Copy M23 or earlier progress into a separate M24 Genetics save. The source save remains unchanged."
	for connection in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(connection.callable)
	import_confirm.confirmed.connect(_confirm_import_m23)
	for button in pause_panel.find_children("*","Button",true,false):
		if button.text.find("Import M22")>=0:button.text="Import M23 progress..."
	for label in root_control.find_children("*","Label",true,false):
		if label.text=="PRIMALBOUND / M23":label.text="PRIMALBOUND / M24"
	set_status("M24 / Genetics Lab. Research and forge at the physical Mosswatch Lab; mutant DNA arrives through the M25 Guardian fights.")
	_button(pause_menu,"MUSIC & SOUND SETTINGS",open_audio_settings)

func _confirm_import_m23()->void:
	get_tree().paused=false;pause_panel.hide();adventure.import_m23()

func _service_title(title:String)->VBoxContainer:
	genetics_view=false
	return super._service_title(title)

func refresh()->void:
	super.refresh()
	if not is_instance_valid(skill_button) or not is_instance_valid(adventure) or not adventure.fstate is GeneticsState:return
	var state:=adventure.fstate as GeneticsState
	if state.active_party.is_empty():return
	var record:=state.creature(str(state.active_party[0]))
	var hybrid:=GeneticsCatalog.hybrid(str(record.get("species_id","")))
	if hybrid.is_empty():return
	skill_button.text=str(hybrid.ability_name)
	skill_button.tooltip_text="%s\n%s\nCooldown: %ds. Q or this button uses the active hybrid ability."%[str(hybrid.ability_name),str(hybrid.ability),int(hybrid.cooldown)]

func open_genetics_lab()->void:
	var body:=_service_title("GENETICS LAB / MOSSWATCH")
	genetics_view=true
	var state:=adventure.fstate as GeneticsState
	_label(body,"Six hybrid blueprints · one owned creature per species · no incubation timer",14)
	_label(body,"DNA is earned from the corresponding Mutant Guardian's first clear. M24 migration grants no historical DNA.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	if not genetics_notice.is_empty():_label(body,genetics_notice,13,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var columns:=HBoxContainer.new();columns.add_theme_constant_override("separation",16);body.add_child(columns)
	var list:=VBoxContainer.new();list.custom_minimum_size.x=240;columns.add_child(list)
	var detail:=VBoxContainer.new();detail.size_flags_horizontal=Control.SIZE_EXPAND_FILL;columns.add_child(detail)
	_label(list,"HYBRID BLUEPRINTS",14)
	for item in GeneticsCatalog.all_hybrids():
		var id:=str(item.id);var button:=_button(list,"%s · %d DNA"%[str(item.name),state.dna_count(id)],func():selected_hybrid=id;open_genetics_lab())
		button.disabled=state.owns_hybrid_species(str(item.species_id));button.add_theme_font_size_override("font_size",12)
	var hybrid:=GeneticsCatalog.hybrid(selected_hybrid)
	if hybrid.is_empty():selected_hybrid="twin-rex";hybrid=GeneticsCatalog.hybrid(selected_hybrid)
	var quote:=state.forge_quote(selected_hybrid)
	_label(detail,str(hybrid.name)+" / "+str(hybrid.role),18,PrimalPalette.AMBER_PALE)
	_label(detail,"Source: %s\nUnlock: clear stage %d\nBase profile: %d HP / %.0f Attack\nAbility: %s / %ds cooldown\n%s"%[str(hybrid.source_name),int(hybrid.stage),int(hybrid.health),float(hybrid.attack),str(hybrid.ability_name),int(hybrid.cooldown),str(hybrid.ability)],13).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_label(detail,"DNA %d / %d · Mutation Shards %d / %d · Bones %d / %d"%[state.dna_count(selected_hybrid),int(hybrid.dna),state.wallet_count("mutation_shards"),int(hybrid.shards),state.wallet_count("bones"),int(hybrid.bones)],13)
	_label(detail,"Preview: %s · 25%% growth · full health · standard companion gear · cannot breed"%str(hybrid.name),12)
	if not quote.ok:_label(detail,str(quote.reason),12,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var forge:=_button(detail,"FORGE %s · %d DNA / %d SHARDS / %d BONES"%[str(hybrid.name),int(hybrid.dna),int(hybrid.shards),int(hybrid.bones)],Callable(self,"_forge_selected").bind(selected_hybrid,str(quote.get("token",""))))
	forge.disabled=not quote.ok or not adventure.genetics_available()
	if not adventure.genetics_available():_label(detail,"Forge requires the physical Mosswatch Genetics Lab, outside combat.",11)

func _forge_selected(id:String,token:String)->void:
	var result:Dictionary=adventure.genetics_action("forge",id,token)
	genetics_notice=str(result.reason)
	open_genetics_lab()

func open_audio_settings()->void:
	var body:=_service_title("AUDIO SETTINGS")
	var music:=M24Music
	_label(body,"Music and effects use separate controls. Settings are stored separately from game progress.",12)
	var music_row:=HBoxContainer.new();body.add_child(music_row)
	_label(music_row,"MUSIC",14)
	var music_slider:=HSlider.new();music_slider.min_value=0;music_slider.max_value=100;music_slider.step=1;music_slider.value=music.music_volume;music_slider.size_flags_horizontal=Control.SIZE_EXPAND_FILL;music_row.add_child(music_slider)
	var music_value:=_label(music_row,"%d%%"%music.music_volume,12)
	music_slider.value_changed.connect(func(value:float):music.set_music_volume(roundi(value));music_value.text="%d%%"%roundi(value))
	var music_mute:=CheckBox.new();music_mute.text="Mute music";music_mute.button_pressed=music.music_muted;body.add_child(music_mute);music_mute.toggled.connect(music.set_music_muted)
	var sfx_row:=HBoxContainer.new();body.add_child(sfx_row)
	_label(sfx_row,"SOUND EFFECTS",14)
	var sfx_slider:=HSlider.new();sfx_slider.min_value=0;sfx_slider.max_value=100;sfx_slider.step=1;sfx_slider.value=music.sfx_volume;sfx_slider.size_flags_horizontal=Control.SIZE_EXPAND_FILL;sfx_row.add_child(sfx_slider)
	var sfx_value:=_label(sfx_row,"%d%%"%music.sfx_volume,12)
	sfx_slider.value_changed.connect(func(value:float):music.set_sfx_volume(roundi(value));sfx_value.text="%d%%"%roundi(value))
	var sfx_mute:=CheckBox.new();sfx_mute.text="Mute sound effects";sfx_mute.button_pressed=music.sfx_muted;body.add_child(sfx_mute);sfx_mute.toggled.connect(music.set_sfx_muted)
	_button(body,"CLOSE",func():modal.hide())

