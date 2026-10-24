class_name HomesteadHUD
extends RidingHUD
var village_active := false
var loot_active := false
var village_page := "build"
var selected_plot := 0
var selected_building := "home"
var plot_picker: OptionButton
var building_picker: OptionButton
var build_button: Button
var cost_label: Label
var village_summary: Label
var demolition: ConfirmationDialog
var demolition_plot := -1
var resident_progress_labels: Dictionary = {}
var village_button: Button
var loot_button: Button

func setup(world: Node) -> void:
	super.setup(world)
	for label in root_control.find_children("*","Label",true,false):
		if label.text=="M9.1 / SADDLED TRAILS": label.text="M10 / HEARTH & HARVEST"
	reset_confirm.title="Start a new M10 expedition?"
	reset_confirm.dialog_text="Reset M10 adventure, village and loot? Previous valid M10 progress is backed up. M9 remains unchanged."
	import_confirm.title="Import your M9 / M9.1 expedition?"
	import_confirm.dialog_text="Replace this M10 expedition with a copy of M9? Your gear, mounts and campaign remain intact. A one-time village starter stockpile is added. The old M9 file stays unchanged; previous valid M10 progress is backed up."
	for connection in import_confirm.confirmed.get_connections(): import_confirm.confirmed.disconnect(connection.callable)
	import_confirm.confirmed.connect(func(): get_tree().paused=false;pause_panel.hide();adventure.import_m9())
	for button in pause_panel.find_children("*","Button",true,false):
		if button.text=="Import M8 progress...": button.text="Import M9 / M9.1 progress..."
	demolition=ConfirmationDialog.new();demolition.title="Demolish building?"
	demolition.dialog_text="Remove this building and return half of its materials to village stock? Occupied housing or workplaces cannot be removed."
	add_child(demolition)
	demolition.confirmed.connect(func():
		adventure.village_action("demolish","",demolition_plot)
		if not adventure.village_refresh_queued: open_village()
	)
	var toolbar: Node=target_text.get_parent()
	village_button=_button(toolbar,"VILLAGE [B]",open_village)
	village_button.focus_mode=Control.FOCUS_NONE
	loot_button=_button(toolbar,"LOOT [L]",open_loot)
	loot_button.focus_mode=Control.FOCUS_NONE
	target_text.text="%s / %s companion" % [M31Controls.movement_hint(),M31Controls.key_label("interact")]
	toolbar.move_child(target_text,toolbar.get_child_count()-1)
	for panel in [modal,atlas_panel,gear_panel,pause_panel]: root_control.move_child(panel,root_control.get_child_count()-1)
	set_status("Build a village south of Mosswatch with [B]. [L] opens loot. %s, mounts and companion skills still work." % M31Controls.movement_hint())

func _service_title(title: String) -> VBoxContainer:
	village_active=false;loot_active=false
	return super._service_title(title)

func _may_open() -> bool:
	if get_tree().paused or adventure.transitioning or adventure.pending_spawn or adventure.in_combat() or adventure.is_riding():
		set_status("Dismount and leave combat before opening village or loot management.")
		return false
	adventure.close_companion_menu()
	adventure.player.cancel_action()
	gear_panel.hide();atlas_panel.hide()
	return true

func open_village() -> void:
	if not _may_open(): return
	var s:=adventure.fstate as HomesteadState
	var body:=_service_title("MOSSWATCH / YOUR VILLAGE")
	village_active=true
	village_summary=_label(body,"",15,PrimalPalette.AMBER_PALE)
	var row:=HBoxContainer.new();body.add_child(row)
	for page in ["build","people","stock"]:
		_button(row,{"build":"Build plots","people":"Recruit & jobs","stock":"Stockpile"}[page],_change_page.bind(page))
	var near: bool=adventure.village_near()
	if not near:
		var note:=_label(body,"Manage construction and residents at the Village Board, south of Mosswatch. Workers keep gathering on all maps while you play.",14)
		note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;note.custom_minimum_size.x=570
		_button(body,"Travel to Mosswatch",func():
			if adventure.request_travel(1,0): modal.hide()
		)
		if adventure.tier==1 and adventure.region==0 and not adventure.in_dungeon:
			_button(body,"Walk to Village Board",func(): modal.hide();adventure.player.set_destination(HomesteadCatalog.BOARD+Vector3(0,0,-2)))
	match village_page:
		"build": _build_page(body,s,near)
		"people": _people_page(body,s,near)
		"stock": _stock_page(body,s,near)
	refresh()

func _change_page(page: String) -> void:
	village_page=page;open_village()

func _build_page(body: VBoxContainer,s: HomesteadState,near: bool) -> void:
	var hint:=_label(body,"Ten marked plots. Costs use village stock, then carried materials, then town storage. Your Hearth House must be built first.",13)
	hint.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;hint.custom_minimum_size.x=570
	var row:=HBoxContainer.new();body.add_child(row)
	plot_picker=OptionButton.new();row.add_child(plot_picker)
	for i in range(HomesteadCatalog.PLOTS):
		var built:=s.building_at(i)
		plot_picker.add_item("Plot %d / %s" % [i+1,"Empty" if built.is_empty() else HomesteadCatalog.BUILDINGS[built.kind].name])
	plot_picker.select(selected_plot)
	plot_picker.item_selected.connect(func(i: int): selected_plot=i;_update_build_cost())
	building_picker=OptionButton.new();row.add_child(building_picker)
	for kind in HomesteadCatalog.BUILD_ORDER: building_picker.add_item(HomesteadCatalog.BUILDINGS[kind].name)
	building_picker.select(HomesteadCatalog.BUILD_ORDER.find(selected_building))
	building_picker.item_selected.connect(func(i: int): selected_building=HomesteadCatalog.BUILD_ORDER[i];_update_build_cost())
	cost_label=_label(body,"",14);cost_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;cost_label.custom_minimum_size.x=570
	build_button=_button(body,"Build on selected plot",func():
		adventure.village_action("build",selected_building,selected_plot)
		if not adventure.village_refresh_queued: _update_build_cost()
	)
	_update_build_cost()
	for b in s.buildings:
		var line:=HBoxContainer.new();body.add_child(line)
		_label(line,"Plot %d: %s" % [int(b.plot)+1,HomesteadCatalog.BUILDINGS[b.kind].name],14).size_flags_horizontal=Control.SIZE_EXPAND_FILL
		var remove:=_button(line,"Demolish...",_confirm_demolish.bind(int(b.plot)))
		remove.disabled=not near

func _update_build_cost() -> void:
	if not is_instance_valid(cost_label) or not is_instance_valid(build_button): return
	var s:=adventure.fstate as HomesteadState
	cost_label.text=HomesteadCatalog.cost_text(selected_building)+"\n"+str(HomesteadCatalog.BUILDINGS[selected_building].note)
	build_button.disabled=not adventure.village_near() or not s.building_at(selected_plot).is_empty() or not s.can_afford(selected_building) or (selected_building!="home" and s.building_count("home")==0) or s.building_count(selected_building)>=int(HomesteadCatalog.BUILDINGS[selected_building].limit)

func _confirm_demolish(plot: int) -> void:
	demolition_plot=plot;demolition.popup_centered(Vector2i(540,180))

func _people_page(body: VBoxContainer,s: HomesteadState,near: bool) -> void:
	resident_progress_labels.clear()
	var note:=_label(body,"Recruitment is a one-time coin cost. No wages or food upkeep in this first version. Each gathering site has two jobs; a job change restarts its 30-second cycle.",13)
	note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;note.custom_minimum_size.x=570
	for id in HomesteadCatalog.PEOPLE:
		var row:=HBoxContainer.new();body.add_child(row)
		_label(row,id,16).custom_minimum_size.x=105
		if s.villagers.has(id):
			var picker:=OptionButton.new();row.add_child(picker)
			for job in HomesteadCatalog.JOB_ORDER: picker.add_item(str(HomesteadCatalog.JOBS[job].name))
			picker.select(HomesteadCatalog.JOB_ORDER.find(s.villagers[id].job));picker.disabled=not near
			picker.item_selected.connect(_assign.bind(id))
			resident_progress_labels[id]=_label(row,"",13)
		else:
			var recruit:=_button(row,"Recruit / %d coins" % s.recruit_price(),_recruit.bind(id))
			recruit.disabled=not near or s.villagers.size()>=s.beds() or s.coins<s.recruit_price()
	_label(body,"Logger: 2 wood / Forager: 3 fibre / Quarrier: 2 flint per 30 seconds.",13)

func _recruit(id: String) -> void:
	adventure.village_action("recruit",id)
	if not adventure.village_refresh_queued: open_village()

func _assign(index: int,id: String) -> void:
	adventure.village_action("assign",id+":"+HomesteadCatalog.JOB_ORDER[index]);open_village()

func _stock_page(body: VBoxContainer,s: HomesteadState,near: bool) -> void:
	var note:=_label(body,"Gathered materials go into village stock, not your backpack. Full stock pauses workers with no offline backlog. Construction can spend stock directly. Transfers below move 1 or 10 units.",13)
	note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;note.custom_minimum_size.x=570
	for item in HomesteadCatalog.GOODS:
		var row:=HBoxContainer.new();body.add_child(row)
		_label(row,"%s: %d / pack %d" % [item,int(s.village_stock.get(item,0)),s.count(item)],14).custom_minimum_size.x=270
		for amount in [1,10]:
			var button:=_button(row,"Take %d" % amount,_stock_action.bind("withdraw",item,amount));button.disabled=not near
		var deposit:=_button(row,"Store 10",_stock_action.bind("deposit",item,10));deposit.disabled=not near
	_label(body,"Workers run during active gameplay, including other maps. Pause, loading and closing the game stop production. No real-world timer or server is required.",13)

func _stock_action(action: String,item: String,amount: int) -> void:
	adventure.village_action(action,item,amount);open_village()

func open_loot() -> void:
	if not _may_open(): return
	var s:=adventure.fstate as HomesteadState
	var body:=_service_title("FIELD LOOT / RANDOM ENEMY DROPS")
	loot_active=true
	var note:=_label(body,"Each eligible kill rolls materials plus one bonus. Campaign replays also roll loot; first-clear rewards are retained separately. Equipment rolls use unlocked sets only. These are random item drops, not random stat affixes.",14)
	note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;note.custom_minimum_size.x=570
	for kind in ["wild","sentry","guardian"]:
		var weights: Array=HomesteadCatalog.TABLES[kind]
		_label(body,"%s: materials %d%% / coins %d%% / dressing %d%% / gear %d%% / relics %d%%" % [kind.capitalize(),weights[0],weights[1],weights[2],weights[3],weights[4]],13)
	var pending:=PackedStringArray()
	for item in s.loot_materials: pending.append("%d %s" % [s.loot_materials[item],item])
	if s.loot_coins>0: pending.append("%d coins" % s.loot_coins)
	for id in s.loot_equipment: pending.append("%d %s" % [s.loot_equipment[id],GearCatalog.item(id).name])
	_label(body,"Waiting for pack space: "+("none" if pending.is_empty() else ", ".join(pending)),14)
	_button(body,"Collect waiting loot",func(): adventure.village_action("loot");open_loot())
	_label(body,"Gear overflow: %d items in E > Collect stored rewards.\nTotal random kill rolls: %d" % [s.mail_used(),s.loot_rolls],13)
	_label(body,"RECENT DROPS\n"+"\n".join(s.loot_history),14)

func refresh() -> void:
	super.refresh()
	if not is_instance_valid(adventure) or not adventure.fstate is HomesteadState: return
	var s:=adventure.fstate as HomesteadState
	if village_active and modal.visible and is_instance_valid(village_summary):
		village_summary.text="Homes %d / Residents %d/%d beds / Stock %d/%d\nWood %d / Fibre %d / Flint %d / %s" % [s.building_count("home")+s.building_count("cottage"),s.villagers.size(),s.beds(),s.stock_used(),s.stock_capacity(),int(s.village_stock.get("Mosswood",0)),int(s.village_stock.get("Mosswood Fibre",0)),int(s.village_stock.get("Flint",0)),"STORAGE FULL" if s.stock_used()>=s.stock_capacity() else "ACTIVE-PLAY GATHERING"]
		if village_page=="build": _update_build_cost()
		elif village_page=="people":
			for id in resident_progress_labels:
				if is_instance_valid(resident_progress_labels[id]) and s.villagers.has(id):
					resident_progress_labels[id].text="%.0fs / 30s" % float(s.villagers[id].progress)
	if is_instance_valid(village_button):
		var overlay: bool=modal.visible or atlas_panel.visible or gear_panel.visible or pause_panel.visible
		village_button.visible=not overlay;loot_button.visible=not overlay

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		var code: int=event.physical_keycode if event.physical_keycode!=0 else event.keycode
		if code in [KEY_B,KEY_L]:
			if modal.visible and ((code==KEY_B and village_active) or (code==KEY_L and loot_active)): modal.hide()
			elif code==KEY_B: open_village()
			else: open_loot()
			get_viewport().set_input_as_handled();return
	super._unhandled_input(event)
