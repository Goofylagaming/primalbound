class_name FrontierHUD
extends AdventureHUD
var atlas_panel: PanelContainer
var atlas: AtlasCanvas
var atlas_details: Label
var atlas_travel: Button
var pause_scroll: ScrollContainer
var region_label: Label
var purse: Label
var service_status: Label
var quantity: OptionButton
var selected_region := 0
var root_control: Control
var atlas_tier: OptionButton
var restore_pause_menu_after_modal := false

func setup(world: Node) -> void:
	adventure = world
	process_mode = Node.PROCESS_MODE_ALWAYS
	add_to_group("hud")
	root_control = Control.new()
	root_control.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root_control.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root_control)
	var theme := Theme.new()
	theme.default_font_size = 15
	for style in ["normal","hover","pressed","focus"]:
		theme.set_stylebox(style,"Button",_style(Color("294138") if style=="normal" else Color("586447")))
	theme.set_color("font_color","Button",Color("f0e5c7"))
	root_control.theme = theme
	var info := _column(_panel(root_control,Vector2(16,16),Vector2(310,180)))
	_label(info,"PRIMALBOUND WORLD",21,PrimalPalette.AMBER)
	_label(info,"M4 / THE WILDLANDS ATLAS",12,Color("b0c3a0"))
	region_label = _label(info,"",15)
	health_bar = ProgressBar.new()
	health_bar.custom_minimum_size=Vector2(284,12)
	health_bar.show_percentage=false
	health_bar.add_theme_stylebox_override("fill",_style(Color("7fa868")))
	health_bar.add_theme_stylebox_override("background",_style(Color("23352c")))
	info.add_child(health_bar)
	health_text=_label(info,"",13)
	purse=_label(info,"",15,PrimalPalette.AMBER_PALE)
	companion_text=_label(info,"",13,Color("abc68f"))
	var right := _column(_panel(root_control,Vector2(-303,16),Vector2(287,355),true))
	_label(right,"EXPEDITION JOURNAL",17,PrimalPalette.AMBER)
	tabs=TabContainer.new()
	tabs.custom_minimum_size=Vector2(263,293)
	right.add_child(tabs)
	for title in ["Route","Pack","Skills"]:
		var scroll := ScrollContainer.new()
		scroll.name=title
		scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
		tabs.add_child(scroll)
		var col := VBoxContainer.new()
		col.size_flags_horizontal=Control.SIZE_EXPAND_FILL
		scroll.add_child(col)
		var label := _label(col,"",14)
		label.custom_minimum_size=Vector2(238,270)
		label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		match title:
			"Route": objective=label
			"Pack": inventory_text=label
			"Skills": skills_text=label
	var bottom := _panel(root_control,Vector2(16,-111),Vector2(-32,95))
	bottom.anchor_top=1;bottom.anchor_bottom=1;bottom.anchor_right=1;bottom.offset_right=-16
	var footer := _column(bottom)
	status_text=_label(footer,"Welcome to the Wildlands. TAB opens your atlas; visit the town keeper for a survey contract.",15,Color("f0e4c8"))
	status_text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var row:=HBoxContainer.new()
	row.add_theme_constant_override("separation",9)
	footer.add_child(row)
	_button(row,"ATLAS [Tab]",toggle_atlas)
	_button(row,"ROUTES [R]",func(): toggle_atlas(true))
	_button(row,"HEAL [H]",func(): adventure.use_dressing())
	_button(row,"SAVE [F5]",func(): adventure.save_progress(true))
	_button(row,"LOAD [F9]",func(): adventure.load_progress(true))
	_button(row,"MENU [Esc]",toggle_pause)
	target_text=_label(row,"Click move / Right-drag rotate / Wheel zoom",12,Color("a6b5a4"))
	hover_text=_label(root_control,"",17,PrimalPalette.AMBER_PALE)
	hover_text.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	hover_text.offset_top=-144;hover_text.offset_bottom=-117;hover_text.offset_left=-400;hover_text.offset_right=400
	hover_text.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	hover_text.add_theme_constant_override("outline_size",5)
	hover_text.add_theme_color_override("font_outline_color",Color("182b22"))
	modal=_center_panel(Vector2(650,515))
	modal.hide()
	modal.visibility_changed.connect(_on_service_modal_visibility_changed)
	modal_content=_column(modal)
	pause_panel=_center_panel(Vector2(440,600))
	pause_panel.custom_minimum_size=Vector2.ZERO
	pause_panel.clip_contents=true
	_layout_pause_panel()
	get_viewport().size_changed.connect(_layout_pause_panel)
	pause_panel.hide()
	var pause_viewport:=Control.new()
	pause_viewport.name="PauseMenuViewport"
	pause_viewport.custom_minimum_size=Vector2.ONE
	pause_panel.add_child(pause_viewport)
	pause_scroll=ScrollContainer.new()
	pause_scroll.name="PauseMenuScroll"
	pause_scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	pause_scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	pause_scroll.vertical_scroll_mode=ScrollContainer.SCROLL_MODE_AUTO
	pause_scroll.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	pause_scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL
	pause_viewport.add_child(pause_scroll)
	pause_menu=_column(pause_scroll)
	pause_menu.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	pause_menu.size_flags_vertical=Control.SIZE_EXPAND_FILL
	var menu:=pause_menu
	_label(menu,"EXPEDITION PAUSED",21,PrimalPalette.AMBER)
	_button(menu,"Resume",toggle_pause)
	sound_button=_button(menu,"SFX: ON [M]",toggle_audio)
	_button(menu,"Save locally",func(): adventure.save_progress(true))
	_button(menu,"New expedition...",func(): reset_confirm.popup_centered())
	_button(menu,"Save and quit",func():
		if adventure.save_progress(true):
			M24Music.stop_for_exit()
			get_tree().quit()
	)
	_label(menu,"Offline only. No online economy or accounts.",12)
	reset_confirm=ConfirmationDialog.new()
	reset_confirm.title="Start a new M4 expedition?"
	reset_confirm.dialog_text="Resets M4 progress only. M3 and web-game saves are untouched.\nThe previous valid M4 save is retained as a backup."
	root_control.add_child(reset_confirm)
	reset_confirm.confirmed.connect(func():
		get_tree().paused=false
		adventure.new_expedition()
	)
	_build_atlas()
	adventure.player.status_changed.connect(set_status)
	refresh()

func _center_panel(dimensions: Vector2) -> PanelContainer:
	var panel:=_panel(root_control,-dimensions/2,dimensions)
	panel.add_theme_stylebox_override("panel",_style(Color("18251f")))
	panel.anchor_left=0.5;panel.anchor_right=0.5;panel.anchor_top=0.5;panel.anchor_bottom=0.5
	return panel

func _layout_pause_panel()->void:
	if not is_instance_valid(pause_panel):return
	var viewport_size:=get_viewport().get_visible_rect().size
	var panel_width:=maxf(1.0,minf(680.0,viewport_size.x-24.0))
	var panel_height:=maxf(1.0,minf(960.0,viewport_size.y-24.0))
	pause_panel.offset_left=-panel_width*0.5
	pause_panel.offset_right=panel_width*0.5
	pause_panel.offset_top=-panel_height*0.5
	pause_panel.offset_bottom=panel_height*0.5

func _build_atlas() -> void:
	atlas_panel=_center_panel(Vector2(1190,624))
	atlas_panel.hide()
	var col:=_column(atlas_panel)
	var top:=HBoxContainer.new()
	col.add_child(top)
	_label(top,"THE WILDLANDS ATLAS",22,PrimalPalette.AMBER).size_flags_horizontal=Control.SIZE_EXPAND_FILL
	_button(top,"World chart",func(): atlas.local_map=false;_atlas_selection(selected_region))
	_button(top,"Local routes",func(): atlas.local_map=true;_atlas_selection(adventure.region))
	_button(top,"Close [Tab]",func(): atlas_panel.hide())
	var row:=HBoxContainer.new()
	row.add_theme_constant_override("separation",16)
	col.add_child(row)
	atlas=AtlasCanvas.new()
	atlas.world=adventure
	atlas.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	row.add_child(atlas)
	var side:=VBoxContainer.new()
	side.custom_minimum_size=Vector2(300,500)
	side.add_theme_constant_override("separation",10)
	row.add_child(side)
	atlas_tier=OptionButton.new()
	for i in range(10): atlas_tier.add_item("Tier %d / %s" % [i+1,CampaignCatalog.TIER_NAMES[i]])
	atlas_tier.item_selected.connect(func(_i): _atlas_selection(selected_region))
	side.add_child(atlas_tier)
	atlas_details=_label(side,"",15)
	atlas_details.custom_minimum_size=Vector2(285,365)
	atlas_details.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	atlas_travel=_button(side,"Travel to town",func():
		if adventure.request_zone(selected_region,false): atlas_panel.hide()
	)
	_label(side,"Towns open for exploration.\nCampaign encounters unlock in sequence.\nNo instant travel during combat.",12,Color("abc0a7"))
	atlas.region_selected.connect(_atlas_selection)
	atlas.waypoint_selected.connect(func(point: Vector3,title: String):
		atlas_panel.hide()
		adventure.player.set_destination(point)
		adventure.player.emit_status("Walking to "+title)
	)

func _atlas_selection(index: int) -> void:
	selected_region=index
	atlas.selected=index
	var tier:=atlas_tier.selected+1
	var lo: int=(tier-1)*1000+index*50+1
	var hi:=lo+49
	var text: String=CampaignCatalog.NAMES[index]+"\nSTAGES %d-%d / TIER %d\n\n" % [lo,hi,tier]
	if index<3 and tier==1:
		text+="PLAYABLE REGION\nTown: "+CampaignCatalog.TOWNS[index]+"\n\nFive wilderness routes\n50 encounters / five guardians\n\nDungeon: "+CampaignCatalog.DUNGEONS[index]+"\nSpecial area: "+CampaignCatalog.SPECIALS[index]+"\n\nMerchant / Smith / Shared storage\n180 x 180 m regional play area"
	else:
		text+="CHARTED / NOT BUILT IN M4\n\nThis region or higher expedition tier is a future expansion.\n\nThe atlas follows the web campaign's 20-biome, 1,000-stage-per-tier structure.\n\nM4 currently implements Tier 1 stages 1-150 in three regions."
	if atlas.local_map: text="LOCAL SURVEY\n"+(CampaignCatalog.DUNGEONS[adventure.region] if adventure.in_dungeon else CampaignCatalog.NAMES[adventure.region])+"\n\nClick a route, dungeon or town marker to walk there.\n\nBrown: campaign camps\nPurple: dungeon / exit\nGold: town or special area\nWhite: explorer\n\nUse the world chart to travel between towns."
	atlas_details.text=text
	atlas_travel.disabled=index>=3 or tier!=1 or atlas.local_map

func toggle_atlas(local: bool=false) -> void:
	if atlas_panel.visible and atlas.local_map==local:
		atlas_panel.hide()
		return
	if adventure.in_combat():
		set_status("Retreat from combat before consulting the atlas.")
		return
	if get_tree().paused or adventure.transitioning: return
	adventure.player.cancel_action()
	modal.hide()
	atlas.local_map=local
	atlas_tier.select(0)
	_atlas_selection(adventure.region)
	atlas_panel.show()

func refresh() -> void:
	if not is_instance_valid(adventure.player): return
	var s: FrontierState=adventure.fstate
	health_bar.value=adventure.player.health
	health_text.text="EXPLORER %d/100 HP  /  Combat Lv.%d" % [ceili(adventure.player.health),s.level("Combat")]
	region_label.text=CampaignCatalog.DUNGEONS[adventure.region] if adventure.in_dungeon else CampaignCatalog.NAMES[adventure.region]
	purse.text="%d COINS   /   PACK %d / %d" % [s.coins,s.used(),s.capacity()]
	companion_text.text="EMBER / Bond %d / %d XP" % [s.bond_level(),s.bond_xp]
	objective.text=s.objective()+"\n\n"+adventure.direction_hint()+"\n\nSurvey: %d/3 towns, %d/3 landmarks\nDungeons: %d/3\n\n%s" % [s.visited.size(),s.landmarks.size(),s.dungeon_claims.size(),save_status]
	inventory_text.text="PACK %d / %d material units\nSTORAGE %d / 2000 (shared)\n" % [s.used(),s.capacity(),s.bank_used()]
	for item in FrontierState.GOODS:
		if s.count(item)>0: inventory_text.text+="\n%s  x%d" % [item,s.count(item)]
	inventory_text.text+="\n\nSpear rank %d / %.0f damage\nArmour reduction %d%%" % [s.weapon_level,s.attack_damage(),s.armour_level*15]
	skills_text.text="EXPLORER SKILLS\n"
	for skill in AdventureState.SKILLS: skills_text.text+="\n%s Lv.%d (%d XP)" % [skill,s.level(skill),int(s.xp.get(skill,0))]
	skills_text.text+="\n\nCampaign stage is separate from skill level. Ember gains bond XP on first clears."
	if is_instance_valid(service_status) and service_status.is_inside_tree():
		service_status.text="Coins %d   /   Pack %d/%d   /   Storage %d/2000" % [s.coins,s.used(),s.capacity(),s.bank_used()]

func _service_title(title: String) -> VBoxContainer:
	if is_instance_valid(pause_panel) and pause_panel.visible:
		restore_pause_menu_after_modal = get_tree().paused
		pause_panel.hide()
	_clear_modal()
	_label(modal_content,title,22,PrimalPalette.AMBER)
	service_status=_label(modal_content,"",13)
	var scroll:=ScrollContainer.new()
	scroll.custom_minimum_size=Vector2(605,335)
	scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	modal_content.add_child(scroll)
	var body:=VBoxContainer.new()
	body.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation",10)
	scroll.add_child(body)
	_button(modal_content,"Close",func(): modal.hide())
	modal.show()
	refresh()
	return body

func _on_service_modal_visibility_changed() -> void:
	if modal.visible or not restore_pause_menu_after_modal:
		return
	restore_pause_menu_after_modal = false
	if get_tree().paused and is_instance_valid(pause_panel):
		pause_panel.show()

func _quantity(body: Node) -> void:
	var row:=HBoxContainer.new()
	body.add_child(row)
	_label(row,"Transaction quantity:",15)
	quantity=OptionButton.new()
	for value in [1,5,10]: quantity.add_item(str(value),value)
	row.add_child(quantity)

func open_merchant() -> void:
	var body:=_service_title(CampaignCatalog.TOWNS[adventure.region].to_upper()+" / SUPPLIES")
	_quantity(body)
	_label(body,"Prices are per unit. Buy and sell use the selected quantity.",13)
	for item in FrontierState.SELL:
		var row:=HBoxContainer.new()
		body.add_child(row)
		_label(row,item,15).size_flags_horizontal=Control.SIZE_EXPAND_FILL
		if FrontierState.BUY.has(item): _button(row,"Buy: %dc" % int(FrontierState.BUY[item]),_trade.bind(item,true))
		_button(row,"Sell: %dc" % int(FrontierState.SELL[item]),_trade.bind(item,false))
	_label(body,"No live web currency. These expedition coins are offline only.",12)

func _trade(item: String,buying: bool) -> void:
	adventure.trade(item,quantity.get_selected_id(),buying)
	refresh()

func open_storage() -> void:
	var body:=_service_title("TOWN STORAGE / SHARED ACROSS ALL THREE TOWNS")
	_quantity(body)
	_label(body,"Stored items are not counted against your pack capacity.",13)
	for item in FrontierState.GOODS:
		var row:=HBoxContainer.new()
		body.add_child(row)
		_label(row,item,15).size_flags_horizontal=Control.SIZE_EXPAND_FILL
		_button(row,"Deposit",_transfer.bind(item,true))
		_button(row,"Withdraw",_transfer.bind(item,false))
	var contents:=_label(body,"",13,Color("b3c6a8"))
	contents.text="STORED\n"
	for item in FrontierState.GOODS: contents.text+="%s: %d    " % [item,int(adventure.fstate.bank.get(item,0))]
	contents.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	contents.custom_minimum_size.x=570

func _transfer(item: String,deposit: bool) -> void:
	var amount:=quantity.get_selected_id()
	adventure.transfer(item,amount,deposit)
	var previous:=quantity.selected
	open_storage()
	quantity.select(previous)

func open_upgrades() -> void:
	var body:=_service_title("OUTFITTER / PACKS, EQUIPMENT & CRAFTING")
	var s: FrontierState=adventure.fstate
	_label(body,"Pack: 160 -> 320 -> 640 units. Storage: 2,000 units.",15)
	_button(body,"Upgrade pack / %s" % ("MAX" if s.pack_level==2 else "%d coins" % [60,180][s.pack_level]),_upgrade.bind("pack"))
	_label(body,"Spear ranks: 13 / 20 / 28 base damage. Final rank needs stage 10.",13)
	_button(body,"Upgrade spear / %s" % ("MAX" if s.weapon_level==2 else "%d coins" % [90,240][s.weapon_level]),_upgrade.bind("weapon"))
	_button(body,"Upgrade armour / %s" % ("MAX" if s.armour_level==2 else "%d coins" % [90,240][s.armour_level]),_upgrade.bind("armour"))
	_label(body,"Armour ranks reduce incoming damage by 15% / 30%.",13)
	_button(body,"Craft Field Dressing / 2 fibre + 1 wood",func(): adventure.craft_at_bench("dressing"))
	_label(body,"Find resources beside the trails, or purchase them at the merchant.",13)

func open_workbench() -> void:
	open_upgrades()

func _upgrade(kind: String) -> void:
	adventure.upgrade(kind)
	open_upgrades()

func open_contract() -> void:
	var body:=_service_title("KEEPER / THE CARTOGRAPHER'S COMMISSION")
	var text:=_label(body,"Chart the three frontier towns and visit their special areas.\n\nMosswatch / Sanctuary Grove\nCinderrest / Fossil Observatory\nReedhaven / Tideglass Shrine\n\nReward: 180 expedition coins, once per expedition.\n\nYour atlas allows travel between the three towns. The campaign's 150 encounters unlock in sequence; dungeons are optional side routes.",16)
	text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	text.custom_minimum_size.x=570
	_button(body,"Report discoveries",func(): adventure.claim_contract())
	_button(body,"Open the atlas",func(): modal.hide();toggle_atlas())

func open_route(group: int) -> void:
	var stage: int=adventure.next_at_camp(group)
	var body:=_service_title(CampaignCatalog.ROUTES[adventure.region][group])
	if stage<1:
		_label(body,"This route is locked. Clear earlier campaign stages first.",16)
		return
	var info:=CampaignCatalog.encounter(stage)
	_label(body,"Stage %d / %s" % [stage,info.name],18)
	_label(body,"%d HP / %d coins on first clear" % [int(info.hp),int(info.coins)],16)
	_label(body,"Guardian: dodge its orange stomp warning." if info.boss else "Click the creature to attack. Ember assists automatically.",14)
	_label(body,"Replays award fewer coins and no first-clear XP.",13)
	_button(body,"Begin encounter",func():
		adventure.begin_stage(group)
		modal.hide()
	)

func open_dungeon_gate() -> void:
	var body:=_service_title(CampaignCatalog.DUNGEONS[adventure.region])
	var text:=_label(body,"A separate underground route with two sentries and a guardian.\n\nExplore the side rooms and defeat all three before opening the reliquary.\n\nFirst clear: 150 coins, a permanent journal seal, and Ember bond XP. Later clears: 20 coins.\n\nEnemy health and unfinished dungeon fights reset on exit or reload. Your first-clear seal is permanent.\n\nBring dressings. You can retreat through the entrance outside combat.",16)
	text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	text.custom_minimum_size.x=570
	_button(body,"Enter dungeon",func():
		if adventure.request_zone(adventure.region,true): modal.hide()
	)

func show_dialogue(message: String) -> void:
	var body:=_service_title("FIELD NOTES")
	var text:=_label(body,message,17)
	text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	text.custom_minimum_size.x=570

func toggle_pause() -> void:
	if atlas_panel.visible:
		atlas_panel.hide()
	super.toggle_pause()
	if pause_panel.visible and is_instance_valid(pause_scroll):
		pause_scroll.scroll_vertical=0

func _unhandled_input(event: InputEvent) -> void:
	if not event is InputEventKey or not event.pressed or event.echo: return
	if M31Controls.matches_event(event, "journal"):
		tabs.current_tab=0
		get_viewport().set_input_as_handled()
		return
	match event.keycode:
		KEY_TAB: toggle_atlas()
		KEY_R: toggle_atlas(true)
		KEY_ESCAPE: toggle_pause()
		KEY_F5: adventure.save_progress(true)
		KEY_F9:
			if not get_tree().paused: adventure.load_progress(true)
		KEY_H:
			if not get_tree().paused: adventure.use_dressing()
		KEY_I: tabs.current_tab=1
		KEY_M: toggle_audio()
		_: return
	get_viewport().set_input_as_handled()
