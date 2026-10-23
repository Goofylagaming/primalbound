class_name FrontierTradeHUD
extends FrontierHomesteadHUD

var trade_destination: OptionButton
var trade_item: OptionButton
var trade_amount: LineEdit

func setup(world: Node) -> void:
	super.setup(world)
	reset_confirm.title="Start a new M13 expedition?"
	reset_confirm.dialog_text="Reset M13 expedition, homesteads, caravan routes and settlement reputation? Previous valid M13 progress is backed up. M12 remains unchanged."
	import_confirm.title="Import your M12 expedition?"
	import_confirm.dialog_text="Replace M13 with a copy of M12? All 200 map-local homesteads remain independent. Existing settlement investment becomes starting reputation. Original M12 bytes remain unchanged."
	for connection in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(connection.callable)
	import_confirm.confirmed.connect(func():get_tree().paused=false;pause_panel.hide();adventure.import_m12())
	for button in pause_panel.find_children("*","Button",true,false):
		if button.text=="Import M11 progress...":button.text="Import M12 progress..."
	for label in root_control.find_children("*","Label",true,false):
		if label.text=="PRIMALBOUND / M12":label.text="PRIMALBOUND / M13"
	set_status("M13 / Frontier Exchange: regional homesteads, caravans, specialists, reputation and defence groundwork.")

func open_village() -> void:
	if not _may_open():return
	var s:=adventure.fstate as FrontierTradeState
	var style:=FrontierTradeCatalog.style_for_map(s.active_map_id())
	var body:=_service_title("%s HOMESTEAD / %s" % [ExpeditionCatalog.TOWNS[adventure.region],style.name])
	village_active=true
	village_summary=_label(body,"",15,PrimalPalette.AMBER_PALE)
	var row:=HBoxContainer.new();body.add_child(row)
	for page in ["build","people","stock","network","trade","industry"]:
		_button(row,{"build":"Build","people":"Residents","stock":"Stock","network":"Network","trade":"Caravans","industry":"Specialists"}[page],_change_page.bind(page))
	var near:bool=adventure.village_near()
	if not near:
		var note:=_label(body,"Local construction, specialists and route changes require this map's Homestead Board. Caravans and workers continue during active play while you adventure elsewhere.",12)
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
	refresh()

func _record_levels(record: Dictionary,kind: String) -> int:
	var total:=0
	for b in record.buildings:
		if str(b.kind)==kind:total+=int(b.level)
	return total

func _network_page_m13(body: VBoxContainer,s: FrontierTradeState) -> void:
	super._network_page(body,s)
	_label(body,"M13 NETWORK / %d caravan routes / %d total trade crates" % [s.trade_routes.size(),_network_crates(s)],13,PrimalPalette.AMBER_PALE)

func _network_crates(s: FrontierTradeState) -> int:
	var total:=0
	for key in s.settlement_meta:total+=int((s.settlement_meta[key] as Dictionary).crates)
	return total

func _trade_page(body: VBoxContainer,s: FrontierTradeState,near: bool) -> void:
	_label(body,"CARAVAN ROUTES",18,PrimalPalette.AMBER)
	var rep:=s.reputation();var limit:=FrontierTradeCatalog.route_limit(rep)
	_label(body,"Local reputation %d / Lv.%d / outgoing routes %d/%d. Both endpoints need a house + storehouse." % [rep,s.reputation_level(),s.routes_from(),limit],13).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var create:=HBoxContainer.new();create.add_theme_constant_override("separation",6);body.add_child(create)
	trade_destination=OptionButton.new();trade_destination.custom_minimum_size.x=220;create.add_child(trade_destination)
	for map_id in s.homestead_ids():
		if map_id==s.active_map_id():continue
		var record:=s.homestead_record(map_id)
		if _record_levels(record,"home")<1 or _record_levels(record,"store")<1:continue
		trade_destination.add_item(FrontierHomesteadCatalog.map_name(map_id));trade_destination.set_item_metadata(trade_destination.item_count-1,map_id)
	trade_item=OptionButton.new();trade_item.custom_minimum_size.x=145;create.add_child(trade_item)
	for item in FrontierTradeCatalog.ROUTE_GOODS:trade_item.add_item(item)
	trade_amount=LineEdit.new();trade_amount.text="5";trade_amount.max_length=3;trade_amount.custom_minimum_size.x=55;create.add_child(trade_amount)
	var add:=_button(create,"Create route",_create_route)
	add.disabled=not near or trade_destination.item_count==0 or limit<=s.routes_from()
	_label(body,"Raw cargo is removed only when a caravan dispatches after 15 seconds. Travel time depends on tier/biome distance. Full destination storage holds the caravan at the destination instead of deleting cargo.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	if s.trade_routes.is_empty():_label(body,"No routes yet. Develop a second homestead with a Storehouse, then raise source reputation to Lv.2.",13)
	for i in range(s.trade_routes.size()):
		var route:=s.trade_routes[i] as Dictionary
		var row:=HBoxContainer.new();row.add_theme_constant_override("separation",6);body.add_child(row)
		var text:=_label(row,"%s -> %s\n%d %s / %s" % [FrontierHomesteadCatalog.map_name(int(route.source)),FrontierHomesteadCatalog.map_name(int(route.dest)),int(route.amount),str(route.item),s.route_status(i)],12)
		text.custom_minimum_size.x=455;text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		var local_source:=int(route.source)==s.active_map_id()
		var toggle:=_button(row,"Resume" if not bool(route.enabled) else "Pause",_toggle_route.bind(i));toggle.disabled=not near or not local_source
		var remove:=_button(row,"Remove",_remove_route.bind(i));remove.disabled=not near or not local_source or int(route.cargo)>0

func _create_route() -> void:
	if trade_destination.item_count==0:return
	var text:=trade_amount.text.strip_edges()
	if not text.is_valid_int() or text.to_int()<1 or text.to_int()>100:set_status("Route cargo must be a whole number from 1 to 100.");return
	var dest:=int(trade_destination.get_item_metadata(trade_destination.selected))
	var item:=trade_item.get_item_text(trade_item.selected)
	adventure.trade_create(dest,item,text.to_int());open_village()

func _toggle_route(index: int) -> void:
	adventure.trade_toggle(index);open_village()

func _remove_route(index: int) -> void:
	adventure.trade_remove(index);open_village()

func _industry_page(body: VBoxContainer,s: FrontierTradeState,near: bool) -> void:
	var m:=s.meta();var style:=FrontierTradeCatalog.style_for_map(s.active_map_id())
	_label(body,"%s SPECIALISTS & DEFENCE" % str(style.name).to_upper(),18,style.banner)
	var next:=FrontierTradeCatalog.reputation_next(s.reputation())
	_label(body,"Reputation %d / Level %d%s  /  Specialists %d/%d  /  Trade Crates %d/%d" % [s.reputation(),s.reputation_level()," / next %d"%next if next>=0 else " / MAX",s.specialist_count(),s.specialist_slots(),s.trade_crates(),s.crate_capacity()],13,PrimalPalette.AMBER_PALE)
	_label(body,"Specialists use LOCAL resources every 60 seconds of active play. Trade Crates are caravan goods and are also required for settlement defence upgrades.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	for role in ["carpenter","smith","herbalist"]:_label(body,"%s: %s" % [FrontierTradeCatalog.SPECIALISTS[role].name,FrontierTradeCatalog.recipe_text(role)],12)
	_label(body,"SPECIALIST ASSIGNMENTS",14,PrimalPalette.AMBER)
	for id in SettlementCatalog.PEOPLE:
		if not s.villagers.has(id):continue
		var row:=HBoxContainer.new();body.add_child(row);_label(row,id,13).custom_minimum_size.x=100
		var picker:=OptionButton.new();row.add_child(picker)
		for role in FrontierTradeCatalog.SPECIALIST_ROLES:picker.add_item("None" if role=="none" else str(FrontierTradeCatalog.SPECIALISTS[role].name))
		var current:="none"
		if (m.specialists as Dictionary).has(id):current=str(m.specialists[id].role)
		picker.select(FrontierTradeCatalog.SPECIALIST_ROLES.find(current));picker.disabled=not near
		picker.item_selected.connect(_specialist_pick.bind(id))
		var detail:="Gathering: %s" % HomesteadCatalog.JOBS[str(s.villagers[id].job)].name if current=="none" else "Cycle %d / %ds" % [floori(float(m.specialists[id].progress)),floori(FrontierTradeCatalog.SPECIALIST_SECONDS)]
		_label(row,detail,12)
	var defense:=int(m.defense)
	_label(body,"DEFENCE / Level %d / Score %d / Regional threat %d" % [defense,s.defense_score(),s.threat_score()],14,PrimalPalette.AMBER_PALE)
	if defense<3:
		var cost:=FrontierTradeCatalog.defense_cost(defense+1)
		var btn:=_button(body,"Upgrade defence to Lv.%d / %s + %d crates" % [defense+1,SettlementCatalog.cost_text(cost.materials),int(cost.crates)],_upgrade_defense)
		btn.disabled=not near
	else:_label(body,"Defence groundwork is fully upgraded. Active raids are deliberately reserved for a later milestone.",12)
	_label(body,"Defence currently affects settlement score and visible fortifications only. It does not fake raid damage or delete villagers while the full raid loop is unfinished.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART

func _specialist_pick(index: int,id: String) -> void:
	var role: String=FrontierTradeCatalog.SPECIALIST_ROLES[index]
	adventure.specialist_action(id,role);open_village()

func _upgrade_defense() -> void:
	adventure.defense_upgrade()
	if not adventure.village_refresh_queued:open_village()

func refresh() -> void:
	super.refresh()
	if not is_instance_valid(adventure) or not adventure.fstate is FrontierTradeState:return
	var s:=adventure.fstate as FrontierTradeState
	if village_active and modal.visible and is_instance_valid(village_summary):
		var style:=FrontierTradeCatalog.style_for_map(s.active_map_id())
		village_summary.text="%s / %s / Rep Lv.%d (%d) / Defence %d\nResidents %d/%d / Stock %d/%d / Crates %d/%d" % [ExpeditionCatalog.map_title(adventure.tier,adventure.region),style.name,s.reputation_level(),s.reputation(),s.defense_score(),s.villagers.size(),s.beds(),s.stock_used(),s.stock_capacity(),s.trade_crates(),s.crate_capacity()]
