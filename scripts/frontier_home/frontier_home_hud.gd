class_name FrontierHomesteadHUD
extends SettlementHUD

func setup(world: Node) -> void:
	super.setup(world)
	reset_confirm.title = "Start a new M12 expedition?"
	reset_confirm.dialog_text = "Reset M12 expedition and every map-local homestead? Previous valid M12 progress is backed up. M11 remains unchanged."
	import_confirm.title = "Import your M11 expedition?"
	import_confirm.dialog_text = "Replace M12 with a copy of M11? Your existing Mosswatch settlement becomes the Tier 1 Verdant homestead. Other maps begin with independent empty plots. Original M11 bytes remain unchanged; previous valid M12 progress is backed up."
	for connection in import_confirm.confirmed.get_connections(): import_confirm.confirmed.disconnect(connection.callable)
	import_confirm.confirmed.connect(func(): get_tree().paused = false; pause_panel.hide(); adventure.import_m11())
	for button in pause_panel.find_children("*", "Button", true, false):
		if button.text == "Import M10 progress...": button.text = "Import M11 progress..."
	for label in root_control.find_children("*", "Label", true, false):
		if label.text == "PRIMALBOUND / M11": label.text = "PRIMALBOUND / M12"
	if is_instance_valid(village_button): village_button.text = "Homestead [B]"
	set_status("M12 / Frontier Homesteads: every outdoor map has separate plots, housing, workers and stock. B manages the current map.")

func open_village() -> void:
	if not _may_open(): return
	var s := adventure.fstate as FrontierHomesteadState
	var body := _service_title("%s HOMESTEAD / TIER %d" % [ExpeditionCatalog.TOWNS[adventure.region], adventure.tier])
	village_active = true
	village_summary = _label(body, "", 15, PrimalPalette.AMBER_PALE)
	var row := HBoxContainer.new(); body.add_child(row)
	for page in ["build", "people", "stock", "network"]:
		_button(row, {"build":"Build plots", "people":"Recruit & jobs", "stock":"Stockpile", "network":"Homestead network"}[page], _change_page.bind(page))
	var near: bool = adventure.village_near()
	if not near:
		var note := _label(body, "Construction, recruitment and local stock transfers require this map's Homestead Board. Each map has its own house, plots, residents and stored materials.", 13)
		note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; note.custom_minimum_size.x = 620
		if adventure.in_dungeon:
			_button(body, "Return to %s town" % ExpeditionCatalog.TOWNS[adventure.region], _return_to_town)
		else:
			_button(body, "Walk to local Homestead Board", func(): modal.hide(); adventure.player.set_destination(HomesteadCatalog.BOARD + Vector3(0,0,-2)))
	match village_page:
		"build": _build_page(body, s, near)
		"people": _people_page(body, s, near)
		"stock": _stock_page(body, s, near)
		"network": _network_page(body, s)
	refresh()

func _return_to_town() -> void:
	if adventure.request_zone(adventure.region, false): modal.hide()

func _people_page(body: VBoxContainer, s: HomesteadState, near: bool) -> void:
	super._people_page(body, s, near)
	var frontier := s as FrontierHomesteadState
	var id := frontier.active_map_id()
	var bonus := FrontierHomesteadCatalog.regional_bonus_item(frontier.active_region())
	var note := "LOCAL YIELD / " + FrontierHomesteadCatalog.production_note(id)
	if bonus.is_empty(): note += ". Mosswatch keeps the baseline resource mix."
	else: note += ". The regional bonus is stored only in this map's stockpile."
	_label(body, note, 12, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART

func _network_page(body: VBoxContainer, s: FrontierHomesteadState) -> void:
	_label(body, "HOMESTEAD NETWORK", 18, PrimalPalette.AMBER)
	var summary := _label(body, "Developed maps %d / Recorded maps %d / Residents %d / Local stock %d" % [s.developed_homesteads(), s.homestead_ids().size(), s.total_residents(), s.total_local_stock()], 13)
	summary.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_label(body, "Workers continue producing during active play even while you adventure on another map. Each homestead keeps separate plots, housing, residents and storage.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	for map_id in s.homestead_ids():
		var info := s.map_summary(map_id)
		if info.is_empty(): continue
		var row := HBoxContainer.new(); row.add_theme_constant_override("separation", 8); body.add_child(row)
		var text := _label(row, "%s\nBuildings %d / Residents %d / Workers %d / Stock %d/%d\n%s" % [info.name, info.buildings, info.residents, info.workers, info.stock, info.capacity, info.yield], 12)
		text.custom_minimum_size.x = 500; text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		var target_tier := FrontierHomesteadCatalog.tier_for_id(map_id)
		var target_region := FrontierHomesteadCatalog.region_for_id(map_id)
		var travel := _button(row, "Here" if map_id == s.active_map_id() and not adventure.in_dungeon else "Travel", _travel_homestead.bind(target_tier, target_region))
		travel.disabled = adventure.transitioning or adventure.in_combat() or (map_id == s.active_map_id() and not adventure.in_dungeon)

func _travel_homestead(target_tier: int, target_region: int) -> void:
	if adventure.request_travel(target_tier, target_region): modal.hide()

func refresh() -> void:
	super.refresh()
	if not is_instance_valid(adventure) or not adventure.fstate is FrontierHomesteadState: return
	var s := adventure.fstate as FrontierHomesteadState
	if village_active and modal.visible and is_instance_valid(village_summary):
		village_summary.text = "%s / map %d of 200\nHomes %d / Residents %d/%d beds / Stock %d/%d / %s" % [
			ExpeditionCatalog.map_title(adventure.tier, adventure.region), s.active_map_id() + 1,
			s.building_count("home") + s.building_count("cottage"), s.villagers.size(), s.beds(), s.stock_used(), s.stock_capacity(), FrontierHomesteadCatalog.production_note(s.active_map_id())
		]
