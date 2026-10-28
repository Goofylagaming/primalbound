class_name SettlementHUD
extends HomesteadHUD
var journal_panel: PanelContainer
var journal_toggle: Button
var interaction_button: Button
var companion_close: Button
var upgrade_button: Button
var clear_plot_button: Button
var restore_plot_button: Button
var pending_plot_action := "demolish"
var pending_plot_building: Dictionary = {}
var storage_destination := ""
var storage_amount: LineEdit
var storage_summary: Label
var storage_rows: Dictionary = {}
var storage_buttons: Dictionary = {}
var store_all_button: Button
var withdraw_all_button: Button
var toast_left := 0.0
var compact_ready := false

func _button(parent: Node, text: String, action: Callable) -> Button:
	var button := super._button(parent, text, action)
	button.custom_minimum_size.y = 28
	button.add_theme_font_size_override("font_size", 13)
	return button

func _column(parent: Node) -> VBoxContainer:
	var col := super._column(parent)
	col.add_theme_constant_override("separation", 6)
	return col

func setup(world: Node) -> void:
	super.setup(world)
	reset_confirm.title = "Start a new M11 expedition?"
	reset_confirm.dialog_text = "Reset M11 adventure, village and loot? Previous valid M11 progress is backed up. M10 remains unchanged."
	import_confirm.title = "Import your M10 expedition?"
	import_confirm.dialog_text = "Replace M11 with a copy of M10? Your village, workers, stock, gear and mounts are preserved. Buildings start at level 1. Original M10 bytes remain unchanged; the previous valid M11 checkpoint is backed up."
	for connection in import_confirm.confirmed.get_connections(): import_confirm.confirmed.disconnect(connection.callable)
	import_confirm.confirmed.connect(func(): get_tree().paused=false;pause_panel.hide();adventure.import_m10())
	for button in pause_panel.find_children("*", "Button", true, false):
		if button.text == "Import M9 / M9.1 progress...": button.text = "Import M10 progress..."
	for connection in demolition.confirmed.get_connections(): demolition.confirmed.disconnect(connection.callable)
	demolition.confirmed.connect(_apply_plot_removal)
	_compact_layout()
	compact_ready = true
	set_status("Mosswatch: B village upgrades, %s journal, L loot. Click your companion for its controls." % M31Controls.key_label("journal"))
	refresh()

func _compact_layout() -> void:
	var info: VBoxContainer = health_text.get_parent()
	var info_panel: PanelContainer = info.get_parent()
	info.add_theme_constant_override("separation", 3)
	for label in info.get_children():
		if label is Label:
			if label.text == "PRIMALBOUND WORLD": label.text="PRIMALBOUND / M11";label.add_theme_font_size_override("font_size",16)
			elif label.text.begins_with("M10 /"): label.hide()
	companion_text.hide()
	for bar in [health_bar, guard_bar]:
		bar.custom_minimum_size = Vector2(230,8)
		var fill := StyleBoxFlat.new();fill.bg_color=Color("86a96a") if bar==health_bar else Color("c9a755")
		var background := StyleBoxFlat.new();background.bg_color=Color("283a30")
		bar.add_theme_stylebox_override("fill",fill);bar.add_theme_stylebox_override("background",background)
	for label in [region_label,health_text,purse,guard_text]:
		label.add_theme_font_size_override("font_size",12);label.clip_text=true
	info_panel.offset_left=16;info_panel.offset_top=16;info_panel.offset_right=272;info_panel.offset_bottom=128
	journal_panel=tabs.get_parent().get_parent()
	journal_panel.offset_left=-274;journal_panel.offset_top=54;journal_panel.offset_right=-16;journal_panel.offset_bottom=370
	tabs.custom_minimum_size=Vector2(234,268)
	for label in journal_panel.find_children("*","Label",true,false):
		label.add_theme_font_size_override("font_size",13)
		if label.text=="EXPEDITION JOURNAL": label.add_theme_font_size_override("font_size",15)
		else: label.custom_minimum_size=Vector2(218,240)
	journal_panel.hide()
	journal_toggle=_button(root_control,"Journal [%s]" % M31Controls.key_label("journal"),toggle_journal)
	journal_toggle.anchor_left=1;journal_toggle.anchor_right=1
	journal_toggle.offset_left=-150;journal_toggle.offset_right=-16;journal_toggle.offset_top=16;journal_toggle.offset_bottom=46
	journal_toggle.focus_mode=Control.FOCUS_NONE
	var row: HBoxContainer=target_text.get_parent()
	row.add_theme_constant_override("separation",6)
	for node in row.get_children():
		if node is Button:
			node.focus_mode=Control.FOCUS_NONE
			if node.text in ["SAVE [F5]","LOAD [F9]"]: node.hide()
			else: node.text={"GEAR [E]":"Gear [%s]" % M31Controls.key_label("gear"),"ATLAS [Tab]":"Atlas [Tab]","ROUTES [R]":"Routes [R]","HEAL [H]":"Heal [H]","MENU [Esc]":"Menu [Esc]","VILLAGE [B]":"Village [B]","LOOT [L]":"Loot [L]"}.get(node.text,node.text)
	target_text.hide()
	status_text.add_theme_font_size_override("font_size",12)
	status_text.autowrap_mode=TextServer.AUTOWRAP_OFF;status_text.clip_text=true
	var bottom: PanelContainer=status_text.get_parent().get_parent()
	bottom.offset_top=-80;bottom.offset_bottom=-12
	hover_text.add_theme_font_size_override("font_size",13)
	hover_text.offset_top=-104;hover_text.offset_bottom=-82
	command_panel.offset_left=-280;command_panel.offset_right=280
	command_panel.offset_top=-180;command_panel.offset_bottom=-110
	var buttons: HBoxContainer=skill_button.get_parent()
	buttons.add_theme_constant_override("separation",5)
	skill_button.custom_minimum_size.x=145;stance_button.custom_minimum_size.x=92;recall_button.custom_minimum_size.x=78
	skill_meter.custom_minimum_size=Vector2(45,8)
	interaction_button=_button(buttons,"Ride [%s]" % M31Controls.key_label("interact"),_interact_companion)
	interaction_button.tooltip_text="Open saddle and riding options. Approach your companion first."
	interaction_button.focus_mode=Control.FOCUS_NONE
	companion_close=_button(buttons,"×",func(): adventure.companion_selected=false;refresh())
	companion_close.tooltip_text="Hide companion controls";companion_close.focus_mode=Control.FOCUS_NONE
	command_hint.add_theme_font_size_override("font_size",12)
	command_panel.hide()
	mount_prompt.offset_left=-100;mount_prompt.offset_right=100
	mount_prompt.offset_top=-117;mount_prompt.offset_bottom=-87
	target_panel.offset_left=-200;target_panel.offset_right=200;target_panel.offset_top=16;target_panel.offset_bottom=102
	target_name.custom_minimum_size.x=368;target_name.add_theme_font_size_override("font_size",13)
	target_health.custom_minimum_size=Vector2(368,8);stomp_meter.custom_minimum_size=Vector2(368,6)
	target_state.add_theme_font_size_override("font_size",12);target_state.clip_text=true
	modal.offset_left=-360;modal.offset_right=360;modal.offset_top=-255;modal.offset_bottom=255
	# The pause panel now hosts a ScrollContainer. Adding controls directly
	# to its first child put them in a 1-pixel-wide overlay: the help text
	# wrapped into vertical letters and covered the entire screen.
	_button(pause_menu,"Load checkpoint [F9]",func():
		get_tree().paused=false;pause_panel.hide();adventure.load_progress(true))
	var help:=_label(pause_menu,"%s move / %s interact / %s stance / %s skill\n%s gear / B village / L loot / %s journal\nF5 save / F9 load / mouse wheel zoom" % [M31Controls.movement_hint(),M31Controls.key_label("interact"),M31Controls.key_label("companion_stance"),M31Controls.key_label("companion_skill"),M31Controls.key_label("gear"),M31Controls.key_label("journal")],12)
	help.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	help.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	for panel in [atlas_panel,gear_panel]:
		panel.scale=Vector2(0.86,0.86);panel.pivot_offset=panel.size/2
		panel.resized.connect(func(): panel.pivot_offset=panel.size/2)
	for panel in [modal,atlas_panel,gear_panel,pause_panel]: root_control.move_child(panel,root_control.get_child_count()-1)

func toggle_journal(tab: int = -1) -> void:
	if get_tree().paused or not is_instance_valid(journal_panel): return
	if tab>=0: tabs.current_tab=tab;journal_panel.show()
	else: journal_panel.visible=not journal_panel.visible
	journal_toggle.text="Hide journal [%s]" % M31Controls.key_label("journal") if journal_panel.visible else "Journal [%s]" % M31Controls.key_label("journal")

func _service_title(title: String) -> VBoxContainer:
	storage_destination="";storage_rows.clear();storage_buttons.clear()
	var body:=super._service_title(title)
	for child in modal_content.get_children():
		if child is Label: child.add_theme_font_size_override("font_size",17 if child!=service_status else 12)
		if child is ScrollContainer: child.custom_minimum_size=Vector2(670,350)
	body.add_theme_constant_override("separation",8)
	return body

func set_status(message: String) -> void:
	super.set_status(message)
	if is_instance_valid(status_text): status_text.tooltip_text=message
	toast_left=9.0

func _process(delta: float) -> void:
	super._process(delta)
	toast_left=maxf(0,toast_left-delta)
	if compact_ready and toast_left<=0: status_text.text="%s move  /  %s interact  /  %s companion skill  /  mouse wheel zoom" % [M31Controls.movement_hint(),M31Controls.key_label("interact"),M31Controls.key_label("companion_skill")]

func refresh() -> void:
	super.refresh()
	if not compact_ready or not is_instance_valid(adventure.player): return
	var s:=adventure.fstate as SettlementState
	var overlay:=modal.visible or atlas_panel.visible or gear_panel.visible or pause_panel.visible or get_tree().paused
	health_text.text="HP %d/100  /  Combat %d" % [ceili(adventure.player.health),s.level("Combat")]
	purse.text="%d coins  /  Pack %d/%d" % [s.coins,s.used(),s.capacity()]
	companion_text.hide()
	guard_text.visible=not adventure.is_riding() and (adventure.in_combat() or adventure.player.guard<99.9)
	guard_bar.visible=guard_text.visible
	health_text.get_parent().get_parent().offset_bottom=156 if guard_text.visible else 128
	command_panel.visible=adventure.companion_selected and not overlay and not adventure.is_riding()
	var info:=SquadCatalog.skill(s.active_companion)
	var cooldown:=float(s.skill_cooldowns[s.active_companion])
	skill_button.text="%s [%s]" % [info.name,str(ceili(cooldown))+"s" if cooldown>0 else M31Controls.key_label("companion_skill")]
	stance_button.text="%s [%s]" % ["Assist" if s.companion_mode=="assist" else "Passive",M31Controls.key_label("companion_stance")]
	recall_button.text="Recall [%s]" % M31Controls.key_label("companion_recall")
	command_hint.text="%s  /  Lv.%d  /  %s" % [s.active_profile().name,s.active_profile().level,"Skill ready" if cooldown<=0 else "Skill recharging"]
	interaction_button.disabled=adventure.in_combat() or not adventure._near_companion()
	mount_prompt.visible=adventure.is_riding() and not overlay
	mount_prompt.text="Dismount [%s]" % M31Controls.key_label("interact");mount_prompt.offset_top=-117;mount_prompt.offset_bottom=-87
	if is_instance_valid(adventure.companion.interaction_label): adventure.companion.interaction_label.visible=false
	journal_toggle.visible=not overlay
	if overlay: journal_panel.hide();journal_toggle.text="Journal [%s]" % M31Controls.key_label("journal")
	_update_storage()

func _build_page(body: VBoxContainer, s: HomesteadState, near: bool) -> void:
	build_button=null;cost_label=null;upgrade_button=null;clear_plot_button=null;restore_plot_button=null
	var expanded:=s as SettlementState
	_label(body,"Build, upgrade or clear a plot. Cleared plots can be restored for free.",13)
	plot_picker=OptionButton.new();body.add_child(plot_picker)
	for i in range(HomesteadCatalog.PLOTS):
		var b:=s.building_at(i)
		var title: String="Cleared / no marker" if expanded.removed_plots.has(i) else ("Empty" if b.is_empty() else "%s / Lv.%d" % [HomesteadCatalog.BUILDINGS[b.kind].name,b.level])
		plot_picker.add_item("Plot %d / %s" % [i+1,title])
	plot_picker.select(selected_plot)
	plot_picker.item_selected.connect(func(i: int): selected_plot=i;open_village())
	var current:=s.building_at(selected_plot)
	if expanded.removed_plots.has(selected_plot):
		_label(body,"This plot and its marker have been removed. Restore it to build again.",13)
		restore_plot_button=_button(body,"Restore plot / free",func(): adventure.village_action("restore_plot","",selected_plot))
		restore_plot_button.disabled=not near
		return
	if current.is_empty():
		building_picker=OptionButton.new();body.add_child(building_picker)
		for kind in HomesteadCatalog.BUILD_ORDER: building_picker.add_item(HomesteadCatalog.BUILDINGS[kind].name)
		building_picker.select(HomesteadCatalog.BUILD_ORDER.find(selected_building))
		building_picker.item_selected.connect(func(i: int): selected_building=HomesteadCatalog.BUILD_ORDER[i];_update_build_cost())
		cost_label=_label(body,"",13);cost_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;cost_label.custom_minimum_size.x=620
		build_button=_button(body,"Build on selected plot",func(): adventure.village_action("build",selected_building,selected_plot);_update_build_cost())
		_update_build_cost()
	else:
		_label(body,"%s / Level %d" % [HomesteadCatalog.BUILDINGS[current.kind].name,current.level],18,PrimalPalette.AMBER)
		_label(body,"Current: "+SettlementCatalog.benefit(current.kind,int(current.level)),14)
		if int(current.level)<3:
			var cost:=SettlementCatalog.upgrade_cost(current.kind,int(current.level))
			_label(body,"Next: "+SettlementCatalog.benefit(current.kind,int(current.level)+1),14)
			var cost_text:=_label(body,"Upgrade costs: "+SettlementCatalog.cost_text(cost),13)
			cost_text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;cost_text.custom_minimum_size.x=620
			upgrade_button=_button(body,"Upgrade to level %d" % (int(current.level)+1),func(): adventure.village_action("upgrade","",selected_plot);open_village())
			upgrade_button.disabled=not near or not expanded.afford_cost(cost)
		else: _label(body,"Maximum upgrade reached.",13)
		var remove:=_button(body,"Demolish building only...",_confirm_plot_action.bind("demolish"))
		remove.disabled=not near
		var blocker:=expanded.demolition_blocker(selected_plot)
		remove.tooltip_text=blocker if not blocker.is_empty() else "Return half of all construction and upgrade materials. Keep the plot."
	clear_plot_button=_button(body,"Destroy / clear selected plot...",_confirm_plot_action.bind("remove_plot"))
	clear_plot_button.disabled=not near
	_label(body,"Upgrades: 2 / 4 / 6 beds or gathering jobs. Storehouses: +600 / 1,200 / 1,800 capacity. Village limit: 18 residents.",13).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART

func _update_build_cost() -> void:
	if not is_instance_valid(cost_label) or not is_instance_valid(build_button): return
	var s:=adventure.fstate as SettlementState
	cost_label.text=HomesteadCatalog.cost_text(selected_building)+"\nLevel 1: "+SettlementCatalog.benefit(selected_building,1)+". Upgradable to level 3."
	build_button.disabled=not adventure.village_near() or s.removed_plots.has(selected_plot) or not s.building_at(selected_plot).is_empty() or not s.can_afford(selected_building) or (selected_building!="home" and s.building_count("home")==0) or s.building_count(selected_building)>=int(HomesteadCatalog.BUILDINGS[selected_building].limit)

func _confirm_plot_action(action: String) -> void:
	var s:=adventure.fstate as SettlementState
	demolition_plot=selected_plot;pending_plot_action=action
	pending_plot_building=s.building_at(selected_plot).duplicate(true)
	var refund:=s.demolition_refund(selected_plot)
	demolition.title="Destroy plot %d?" % (selected_plot+1) if action=="remove_plot" else "Demolish building?"
	demolition.dialog_text=("Remove this plot's building AND marker? You can restore the plot for free." if action=="remove_plot" else "Remove this building but keep its plot available?")+"\nRefund: "+("none (empty plot)" if refund.is_empty() else SettlementCatalog.cost_text(refund))+"\nRequired housing, jobs and stock capacity stay protected."
	demolition.popup_centered(Vector2i(580,220))

func _apply_plot_removal() -> void:
	if adventure.fstate.building_at(demolition_plot)!=pending_plot_building:
		set_status("This plot changed. Select it and review the action again.");return
	adventure.village_action(pending_plot_action,"",demolition_plot)
	if not adventure.village_refresh_queued: open_village()

func _people_page(body: VBoxContainer, s: HomesteadState, near: bool) -> void:
	resident_progress_labels.clear()
	_label(body,"Upgrade housing for beds and gathering sites for jobs. Up to 18 residents.",13)
	_label(body,"Jobs: loggers %d/%d / foragers %d/%d / quarriers %d/%d" % [s.workers_in("logging"),s.job_capacity("logging"),s.workers_in("foraging"),s.job_capacity("foraging"),s.workers_in("quarrying"),s.job_capacity("quarrying")],13,PrimalPalette.AMBER_PALE)
	for id in SettlementCatalog.PEOPLE:
		var row:=HBoxContainer.new();body.add_child(row)
		_label(row,id,14).custom_minimum_size.x=95
		if s.villagers.has(id):
			var picker:=OptionButton.new();row.add_child(picker)
			for job in HomesteadCatalog.JOB_ORDER: picker.add_item(str(HomesteadCatalog.JOBS[job].name))
			picker.select(HomesteadCatalog.JOB_ORDER.find(s.villagers[id].job));picker.disabled=not near
			picker.item_selected.connect(_assign.bind(id))
			resident_progress_labels[id]=_label(row,"",13)
		else:
			var recruit:=_button(row,"Recruit / %d coins" % s.recruit_price(),_recruit.bind(id))
			recruit.disabled=not near or s.villagers.size()>=s.beds() or s.coins<s.recruit_price()
	_label(body,"Each 30 seconds: logger +2 wood, forager +3 fibre, quarrier +2 flint. Active play only; no offline production.",13).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART

func _stock_page(body: VBoxContainer, _s: HomesteadState, _near: bool) -> void: _storage_page(body,"village")
func open_storage() -> void:
	var s:=adventure.fstate as SettlementState
	var body:=_service_title(s.storage_display_name("bank").to_upper())
	_storage_page(body,"bank")

func _storage_page(body: VBoxContainer, destination: String) -> void:
	storage_destination=destination
	var s:=adventure.fstate as SettlementState
	storage_summary=_label(body,"",14,PrimalPalette.AMBER_PALE)
	var row:=HBoxContainer.new();body.add_child(row)
	store_all_button=_button(row,"Store All Materials",_storage_move.bind("","all",true,true))
	withdraw_all_button=_button(row,"Withdraw All Materials",_storage_move.bind("","all",false,true))
	var input_row:=HBoxContainer.new();body.add_child(input_row)
	_label(input_row,"Custom quantity X:",13)
	storage_amount=LineEdit.new();storage_amount.text="10";storage_amount.max_length=7;storage_amount.custom_minimum_size.x=95
	storage_amount.placeholder_text="Whole number";input_row.add_child(storage_amount)
	_label(input_row,"All moves what fits. X moves exactly that amount or nothing.",12)
	_label(body,"MATERIAL / CARRIED / STORED",12,PrimalPalette.AMBER_PALE)
	for item in s.storage_goods(destination):
		var line:=HBoxContainer.new();line.add_theme_constant_override("separation",5);body.add_child(line)
		var label:=_label(line,"",13);label.custom_minimum_size.x=235
		storage_rows[item]=label
		var buttons: Array[Button]=[]
		buttons.append(_button(line,"Store All",_storage_move.bind(item,"all",true,false)))
		buttons.append(_button(line,"Withdraw All",_storage_move.bind(item,"all",false,false)))
		buttons.append(_button(line,"Store X",_storage_custom.bind(item,true)))
		buttons.append(_button(line,"Withdraw X",_storage_custom.bind(item,false)))
		storage_buttons[item]=buttons
	_label(body,"Only materials move here. Gear, saddles, currency and favourites are untouched.",12)
	_update_storage()

func _storage_custom(item: String, deposit: bool) -> void:
	var text:=storage_amount.text.strip_edges()
	if not text.is_valid_int() or text.to_int()<1 or text.to_int()>1000000:
		set_status("Enter a positive whole-number quantity (1 to 1,000,000). Nothing moved.")
		service_status.text="Invalid quantity. Use a positive whole number.";return
	_storage_move(item,text.to_int(),deposit,false)

func _storage_move(item: String, amount: Variant, deposit: bool, all_items: bool) -> void:
	adventure.storage_action(storage_destination,item,amount,deposit,all_items)
	_update_storage()

func _update_storage() -> void:
	if storage_destination.is_empty() or not modal.visible or not is_instance_valid(storage_summary): return
	var s:=adventure.fstate as SettlementState
	var bag: Dictionary=s.village_stock if storage_destination=="village" else s.bank
	var near: bool=adventure.village_near() if storage_destination=="village" else adventure.service_near("bank")
	var permitted: bool=near and adventure.can_change_gear() and not adventure.village_refresh_queued
	storage_summary.text="Pack %d/%d   /   %s %d/%d" % [s.used(),s.capacity(),s.storage_display_name(storage_destination),s.storage_used(storage_destination),s.storage_capacity(storage_destination)]
	store_all_button.disabled=not permitted;withdraw_all_button.disabled=not permitted
	for item in storage_rows:
		if not is_instance_valid(storage_rows[item]): continue
		storage_rows[item].text="%s  %d / %d" % [item,s.count(item),int(bag.get(item,0))]
		storage_rows[item].tooltip_text="%s: carried %d, stored %d" % [item,s.count(item),int(bag.get(item,0))]
		for button in storage_buttons[item]: button.disabled=not permitted

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		var code: int=event.physical_keycode if event.physical_keycode!=0 else event.keycode
		if M31Controls.matches_event(event,"journal") or code in [KEY_I,KEY_K]:
			if not (modal.visible or atlas_panel.visible or gear_panel.visible or get_tree().paused): toggle_journal(-1 if M31Controls.matches_event(event,"journal") else (1 if code==KEY_I else 3))
			get_viewport().set_input_as_handled();return
		if code==KEY_ESCAPE and is_instance_valid(journal_panel) and journal_panel.visible:
			journal_panel.hide();journal_toggle.text="Journal [%s]" % M31Controls.key_label("journal");get_viewport().set_input_as_handled();return
	super._unhandled_input(event)
