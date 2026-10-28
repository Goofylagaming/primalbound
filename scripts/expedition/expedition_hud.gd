class_name ExpeditionHUD
extends SanctuaryHUD
var region_picker: OptionButton
var import_confirm: ConfirmationDialog

func setup(world: Node) -> void:
	super.setup(world)
	for node in root_control.find_children("*", "Label", true, false):
		if node.text in ["M4 / THE WILDLANDS ATLAS", "M5 / THE LIVING SANCTUARY"]:
			node.text = "M6 / THE TEN EXPEDITIONS"
	reset_confirm.title = "Start a new M6 expedition?"
	reset_confirm.dialog_text = "Reset M6 only? The previous valid M6 checkpoint is backed up.\nM3, M4, M5 and web-game saves are not changed."
	import_confirm = ConfirmationDialog.new()
	import_confirm.title = "Import your M5 expedition?"
	import_confirm.dialog_text = "Replace this M6 expedition with a copy of your M5 progress?\nThe M5 file stays untouched. Your previous valid M6 save is backed up."
	root_control.add_child(import_confirm)
	import_confirm.confirmed.connect(func():
		get_tree().paused = false
		pause_panel.hide()
		adventure.import_m5()
	)
	# The pause panel now has a scrolling viewport; legacy actions must be
	# children of pause_menu, never siblings of the ScrollContainer.
	_button(pause_menu, "Import M5 progress...", func(): import_confirm.popup_centered())
	target_text.text = "Click move / K companions / Right-drag rotate"
	set_status("All ten tiers are explorable. TAB: select tier + biome. Combat unlocks in campaign order.")
	refresh()

func _build_atlas() -> void:
	atlas_panel = _center_panel(Vector2(1190,624))
	atlas_panel.hide()
	var col := _column(atlas_panel)
	var top := HBoxContainer.new()
	col.add_child(top)
	_label(top,"THE TEN EXPEDITIONS",21,PrimalPalette.AMBER).size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_button(top,"World chart",func(): atlas.local_map=false;_atlas_selection(selected_region))
	_button(top,"Local routes",func(): atlas.local_map=true;_atlas_selection(adventure.region))
	_button(top,"Close [Tab]",func(): atlas_panel.hide())
	var selectors := HBoxContainer.new()
	col.add_child(selectors)
	atlas_tier = OptionButton.new()
	for i in range(10): atlas_tier.add_item("Tier %d / %s" % [i+1,ExpeditionCatalog.TIER_NAMES[i]])
	atlas_tier.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	selectors.add_child(atlas_tier)
	region_picker=OptionButton.new()
	for i in range(20): region_picker.add_item("%02d / %s" % [i+1,ExpeditionCatalog.NAMES[i]])
	region_picker.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	selectors.add_child(region_picker)
	atlas_tier.item_selected.connect(func(_i): atlas.local_map=false;_atlas_selection(selected_region))
	region_picker.item_selected.connect(func(i): atlas.local_map=false;_atlas_selection(i))
	var row:=HBoxContainer.new()
	row.add_theme_constant_override("separation",12)
	col.add_child(row)
	atlas=ExpeditionAtlasCanvas.new()
	atlas.world=adventure
	row.add_child(atlas)
	atlas.custom_minimum_size=Vector2(795,440)
	var side:=VBoxContainer.new()
	side.custom_minimum_size=Vector2(315,440)
	side.add_theme_constant_override("separation",10)
	row.add_child(side)
	atlas_details=_label(side,"",14)
	atlas_details.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	atlas_details.custom_minimum_size=Vector2(300,270)
	atlas_travel=_button(side,"Explore this map",func():
		if adventure.request_travel(atlas_tier.selected+1,selected_region): atlas_panel.hide()
	)
	_button(side,"Go to campaign town",go_to_campaign)
	_button(side,"Return to Sanctuary",func():
		if adventure.request_travel(1,0): atlas_panel.hide()
	)
	_label(side,"Exploration is open. No stage skips.\nTown storage and companions are shared.",12)
	atlas.region_selected.connect(_atlas_selection)
	atlas.waypoint_selected.connect(func(point: Vector3,title: String):
		if adventure.transitioning or adventure.in_combat(): return
		atlas_panel.hide()
		adventure.player.set_destination(point)
		adventure.player.emit_status("Walking to "+title)
	)

func _atlas_selection(index: int) -> void:
	if index<0 or index>=20: return
	selected_region=index
	atlas.selected=index
	region_picker.select(index)
	var t:=atlas_tier.selected+1
	atlas.set("shown_tier",t)
	var first:=ExpeditionCatalog.first_stage(t,index)
	var id:=ExpeditionCatalog.map_id(t,index)
	var state: ExpeditionState=adventure.fstate
	var earned: bool=state.frontier>=first
	atlas_details.text="%s\nTier %d / stages %d-%d\n\nTown: %s\nDungeon: %s\nLandmark: %s\n\nFive wilderness routes / 50 encounters\n180 x 180 m explorable map\n\n%s\n%s" % [ExpeditionCatalog.NAMES[index],t,first,first+49,ExpeditionCatalog.TOWNS[index],ExpeditionCatalog.DUNGEONS[index],ExpeditionCatalog.SPECIALS[index],"CAMPAIGN AVAILABLE" if earned else "SURVEY OPEN / Clear earlier campaign stages to fight here.","Previously visited" if state.map_visits.has(id) else "Unvisited"]
	if atlas.local_map:
		atlas_details.text="LOCAL ROUTES\n%s\n\nClick a marker to WALK there.\nBrown: campaign routes\nPurple: dungeon / exit\nGold: town / landmark\nWhite: explorer\n\nUse World chart for tier and town travel." % ExpeditionCatalog.map_title(adventure.tier,adventure.region)
	atlas_travel.disabled=atlas.local_map

func toggle_atlas(local: bool=false) -> void:
	if atlas_panel.visible and atlas.local_map==local:
		atlas_panel.hide()
		return
	if adventure.in_combat() or adventure.pending_spawn:
		set_status("Retreat from combat before opening the atlas.")
		return
	if get_tree().paused or adventure.transitioning: return
	adventure.player.cancel_action()
	modal.hide()
	atlas.local_map=local
	atlas_tier.select(adventure.tier-1)
	_atlas_selection(adventure.region)
	atlas_panel.show()

func go_to_campaign() -> void:
	var info:=ExpeditionCatalog.encounter(mini(10000,adventure.fstate.frontier))
	if adventure.request_travel(int(info.tier),int(info.biome)): atlas_panel.hide()

func refresh() -> void:
	if not is_instance_valid(adventure) or not is_instance_valid(adventure.player) or not is_instance_valid(health_bar): return
	var s: ExpeditionState=adventure.fstate
	health_bar.value=adventure.player.health
	health_text.text="EXPLORER %d/100 HP / Combat Lv.%d" % [ceili(adventure.player.health),s.level("Combat")]
	region_label.text="TIER %d / %s" % [adventure.tier,ExpeditionCatalog.DUNGEONS[adventure.region] if adventure.in_dungeon else ExpeditionCatalog.TOWNS[adventure.region]]
	purse.text="%d COINS / PACK %d / %d" % [s.coins,s.used(),s.capacity()]
	var profile:=s.active_profile()
	companion_text.text="%s / Lv.%d / %.1f damage" % [profile.name,profile.level,profile.damage]
	objective.text=s.objective()+"\n\n"+adventure.direction_hint()+"\n\nMaps %d/200 / Landmarks %d/200\nDungeon seals %d/200\nEarned tier %d / Power x%.2f\n\n%s" % [s.map_visits.size(),s.map_landmarks.size(),s.map_dungeons.size(),s.earned_tier(),s.power_scale(),save_status]
	inventory_text.text="PACK %d / %d units\nSHARED STORAGE %d / 2000\n" % [s.used(),s.capacity(),s.bank_used()]
	for item in FrontierState.GOODS:
		if s.count(item)>0: inventory_text.text+="\n%s x%d" % [item,s.count(item)]
	inventory_text.text+="\n\nSpear: %.1f damage\nArmour reduction: %d%%" % [s.attack_damage(),s.armour_level*15]
	skills_text.text="EXPLORER SKILLS\n"
	for skill in AdventureState.SKILLS: skills_text.text+="\n%s Lv.%d / %d XP" % [skill,s.level(skill),int(s.xp.get(skill,0))]
	skills_text.text+="\n\nCompleting each 1,000-stage tier increases explorer and companion attack power. Touring maps does not."
	if is_instance_valid(companion_roster_text): companion_roster_text.text=_roster_summary(s)
	if is_instance_valid(service_status) and service_status.is_inside_tree(): service_status.text="Coins %d / Pack %d/%d / Storage %d/2000" % [s.coins,s.used(),s.capacity(),s.bank_used()]

func open_merchant() -> void:
	var body:=_service_title(ExpeditionCatalog.TOWNS[adventure.region].to_upper()+" / SUPPLIES")
	_quantity(body)
	_label(body,"Per-unit prices; quantity applies to buy and sell.",13)
	for item in FrontierState.SELL:
		var row:=HBoxContainer.new()
		body.add_child(row)
		_label(row,item,15).size_flags_horizontal=Control.SIZE_EXPAND_FILL
		if FrontierState.BUY.has(item): _button(row,"Buy: %dc" % int(FrontierState.BUY[item]),_trade.bind(item,true))
		_button(row,"Sell: %dc" % int(FrontierState.SELL[item]),_trade.bind(item,false))

func open_contract() -> void:
	var body:=_service_title("KEEPER / EXPEDITION COMMISSIONS")
	var text:=_label(body,"Original survey: visit Mosswatch, Cinderrest, Reedhaven and their three landmarks in Tier 1. Reward: 180 coins once.\n\nEach completed 1,000-stage tier also earns one completion cache. Touring maps never completes stages.",14)
	text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	text.custom_minimum_size.x=560
	_button(body,"Report original survey",func(): adventure.claim_contract())
	for t in range(1,11):
		var claimed: bool=adventure.fstate.tier_claims.has(t)
		var button:=_button(body,"Tier %d / %s" % [t,"CLAIMED" if claimed else "%d coins" % (1000*t)],func(): adventure.claim_tier(t);open_contract())
		button.disabled=claimed or adventure.fstate.frontier<=t*1000

func open_route(group: int) -> void:
	var stage: int=adventure.next_at_camp(group)
	var body:=_service_title(ExpeditionCatalog.route_name(adventure.region,group))
	if stage<1:
		_label(body,"Survey route. Complete earlier campaign encounters first.",15)
		_button(body,"Go to campaign town",func(): modal.hide();go_to_campaign())
		return
	var info:=ExpeditionCatalog.encounter(stage)
	_label(body,"Tier %d / Stage %d / %s" % [info.tier,stage,info.name],17)
	_label(body,"%.0f HP / %d first-clear coins" % [info.hp,info.coins],16)
	_label(body,"Guardian: move out of its orange stomp ring." if info.boss else "Click to attack; your active companion assists.",14)
	_label(body,"Replay: reduced coins, no repeated first-clear XP.",13)
	_button(body,"Begin encounter",func(): adventure.begin_stage(group);modal.hide())

func open_dungeon_gate() -> void:
	var body:=_service_title(ExpeditionCatalog.DUNGEONS[adventure.region])
	var touring: bool=adventure.tier>adventure.fstate.earned_tier()
	var text:=_label(body,"Survey access: walk through the dungeon now. Guardians and rewards unlock after completing earlier tiers." if touring else "Defeat both sentries and the guardian, then claim the reliquary. First clear: %d coins, 50 companion XP and a permanent map seal. Replay: %d coins. Unfinished runs reset on exit." % [150*adventure.tier,20*adventure.tier],16)
	text.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	text.custom_minimum_size.x=560
	_button(body,"Enter survey dungeon" if touring else "Enter dungeon",func():
		if adventure.request_zone(adventure.region,true): modal.hide()
	)
