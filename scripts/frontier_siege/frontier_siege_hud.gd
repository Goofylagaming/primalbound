class_name FrontierSiegeHUD
extends FrontierTradeHUD

func setup(world: Node) -> void:
	super.setup(world)
	reset_confirm.title="Start a new M14 expedition?"
	reset_confirm.dialog_text="Reset M14 expedition, settlement supply upgrades and raid history? Previous valid M14 progress is backed up. M13 remains unchanged."
	import_confirm.title="Import your M13 expedition?"
	import_confirm.dialog_text="Replace M14 with a copy of M13? Homesteads, caravans, specialists, reputation and defence all carry forward. Original M13 bytes remain unchanged."
	for connection in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(connection.callable)
	import_confirm.confirmed.connect(func():get_tree().paused=false;pause_panel.hide();adventure.import_m13())
	for button in pause_panel.find_children("*","Button",true,false):
		if button.text=="Import M12 progress...":button.text="Import M13 progress..."
	for label in root_control.find_children("*","Label",true,false):
		if label.text=="PRIMALBOUND / M13":label.text="PRIMALBOUND / M14"
	set_status("M14 / Siege & Supply: raids, guards, purchased village storage and stockpile crafting.")

func open_village() -> void:
	if not _may_open():return
	var s:=adventure.fstate as FrontierSiegeState
	var style:=FrontierTradeCatalog.style_for_map(s.active_map_id())
	var body:=_service_title("%s HOMESTEAD / %s" % [ExpeditionCatalog.TOWNS[adventure.region],style.name])
	village_active=true;village_summary=_label(body,"",15,PrimalPalette.AMBER_PALE)
	var row:=HBoxContainer.new();body.add_child(row)
	for page in ["build","people","stock","network","trade","industry","defense"]:
		_button(row,{"build":"Build","people":"Residents","stock":"Stock","network":"Network","trade":"Caravans","industry":"Specialists","defense":"Defence"}[page],_change_page.bind(page))
	var near:bool=adventure.village_near()
	if not near:
		var note:=_label(body,"Local construction, supply upgrades, guards and route changes require this map's Homestead Board.",12)
		note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;note.custom_minimum_size.x=620
		if adventure.in_dungeon:_button(body,"Return to %s town" % ExpeditionCatalog.TOWNS[adventure.region],_return_to_town)
		else:_button(body,"Walk to local Homestead Board",func():modal.hide();adventure.player.set_destination(HomesteadCatalog.BOARD+Vector3(0,0,-2)))
	match village_page:
		"build":_build_page(body,s,near)
		"people":_people_page(body,s,near)
		"stock":_stock_page(body,s,near)
		"network":_network_page_m13(body,s)
		"trade":_trade_page(body,s,near)
		"industry":_industry_page(body,s,near)
		"defense":_defense_page(body,s,near)
	refresh()

func _stock_page(body: VBoxContainer, s: HomesteadState, near: bool) -> void:
	var siege:=s as FrontierSiegeState
	var level:=siege.storage_upgrade_level();var price:=siege.storage_upgrade_price()
	_label(body,"PURCHASED STORAGE / %d of %d upgrades / +%d capacity" % [level,FrontierSiegeCatalog.MAX_STORAGE_UPGRADES,level*FrontierSiegeCatalog.STORAGE_STEP],14,PrimalPalette.AMBER_PALE)
	if level<FrontierSiegeCatalog.MAX_STORAGE_UPGRADES:
		var button:=_button(body,"Buy +%d stockpile capacity / %d coins" % [FrontierSiegeCatalog.STORAGE_STEP,price],_buy_storage)
		button.disabled=not near or siege.coins<price
	else:_label(body,"Purchased stockpile capacity is maxed. Storehouse levels still add their normal capacity.",12)
	_label(body,siege.storage_upgrade_scope_text(),12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	super._stock_page(body,s,near)

func _buy_storage()->void:
	adventure.storage_expand();open_village()

func open_upgrades() -> void:
	super.open_upgrades()
	var storage_name: String = (adventure.fstate as SettlementState).storage_display_name("village")
	var note:=_label(modal_content,"Crafting supply: recipes use " + storage_name.to_upper() + " first, then your carried pack.",12,PrimalPalette.AMBER_PALE)
	note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;note.custom_minimum_size.x=580
	modal_content.move_child(note,1)

func _defense_page(body: VBoxContainer,s: FrontierSiegeState,near: bool)->void:
	var style:=FrontierTradeCatalog.style_for_map(s.active_map_id());var defense:=int(s.meta().defense)
	_label(body,"%s SETTLEMENT DEFENCE" % str(style.name).to_upper(),18,style.banner)
	_label(body,"Defence Lv.%d / Score %d / Threat %d / Guards %d/%d / Raids %d won, %d lost" % [defense,s.defense_score(),s.threat_score(),s.guard_count(),s.guard_capacity(),s.raid_wins(),s.raid_losses()],13,PrimalPalette.AMBER_PALE)
	var remaining:=maxf(0,s.raid_interval()-s.raid_clock())
	_label(body,"Automatic raid pressure builds only while you are actively near this homestead. Next pressure threshold: about %ds. Closing or pausing the game does not advance it." % ceili(remaining),12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	if adventure.raid_active:
		_label(body,"RAID ACTIVE / Settlement integrity %d / attackers resolved %d/%d" % [adventure.raid_integrity,adventure.raid_resolved(),adventure.raid_total],15,Color("e9a36b"))
	else:
		var start:=_button(body,"Start a raid challenge now",_start_raid);start.disabled=not near or not s._has_home_and_store(s.active_map_id()) or adventure.in_combat()
		start.tooltip_text="Starts a real local raid without waiting for the pressure timer."
	_label(body,"GUARD DUTY",14,PrimalPalette.AMBER)
	_label(body,"Guards stop gathering/specialist work and add defence damage during raids. Reassigning them to another job removes guard duty automatically.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var guards:=s._ensure_siege(s.active_map_id()).guards as Array
	for id in SettlementCatalog.PEOPLE:
		if not s.villagers.has(id):continue
		var row:=HBoxContainer.new();body.add_child(row);_label(row,id,13).custom_minimum_size.x=110
		if guards.has(id):_button(row,"Release guard",_guard_toggle.bind(id,false)).disabled=not near or adventure.raid_active
		else:
			var btn:=_button(row,"Assign guard",_guard_toggle.bind(id,true));btn.disabled=not near or adventure.raid_active or s.guard_count()>=s.guard_capacity()
		var role:="Guard" if guards.has(id) else ("Specialist" if (s.meta().specialists as Dictionary).has(id) else str(HomesteadCatalog.JOBS[str(s.villagers[id].job)].name))
		_label(row,role,12)
	_label(body,"FORTIFICATIONS",14,PrimalPalette.AMBER)
	if defense<3:
		var cost:=FrontierTradeCatalog.defense_cost(defense+1)
		var up:=_button(body,"Upgrade defence to Lv.%d / %s + %d Trade Crates" % [defense+1,SettlementCatalog.cost_text(cost.materials),int(cost.crates)],_upgrade_defense)
		up.disabled=not near or adventure.raid_active
	else:_label(body,"Fortifications are level 3. Guards still increase the active defence volley.",12)
	_label(body,"If attackers breach the board, settlement integrity falls. A failed raid steals a limited amount of local materials; it never deletes buildings, plots, residents or caravans.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART

func _start_raid()->void:
	modal.hide();adventure.raid_start(true)

func _guard_toggle(id:String,enabled:bool)->void:
	adventure.guard_action(id,enabled);open_village()

func refresh()->void:
	super.refresh()
	if not is_instance_valid(adventure) or not adventure.fstate is FrontierSiegeState:return
	var s:=adventure.fstate as FrontierSiegeState
	if village_active and modal.visible and is_instance_valid(village_summary):
		var style:=FrontierTradeCatalog.style_for_map(s.active_map_id())
		village_summary.text="%s / %s / Rep Lv.%d / Defence %d / Guards %d\nResidents %d/%d / Stock %d/%d (+%d purchased) / Crates %d/%d" % [ExpeditionCatalog.map_title(adventure.tier,adventure.region),style.name,s.reputation_level(),s.defense_score(),s.guard_count(),s.villagers.size(),s.beds(),s.stock_used(),s.stock_capacity(),s.storage_upgrade_level()*FrontierSiegeCatalog.STORAGE_STEP,s.trade_crates(),s.crate_capacity()]
