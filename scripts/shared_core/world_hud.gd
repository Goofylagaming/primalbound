extends M35HUD
## SC02/03 integrated into M36's existing services. No new save format or reward path.
const SharedWorldBridge = preload("res://scripts/shared_core/world_catalog_bridge.gd")
const CompanionGrowthPlan = preload("res://scripts/shared_core/growth_plan.gd")

var shared_body: VBoxContainer
var shared_catalogue_search: LineEdit
var shared_catalogue_filter: CheckBox
var shared_catalogue_results: VBoxContainer
var shared_catalogue_count: Label
var shared_catalogue_rows: Array = []
var shared_screen: String = ""

func _service_title(title: String) -> VBoxContainer:
	shared_screen = ""
	shared_body = super._service_title(title)
	return shared_body

func _shared_text(parent: Node, text: String, size: int = 12) -> Label:
	var label: Label = _label(parent, text, size, PrimalPalette.AMBER_PALE)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return label

func _shared_button_before_close(text: String, action: Callable, node_name: String) -> void:
	if not is_instance_valid(shared_body):
		return
	var before: int = maxi(0, shared_body.get_child_count() - 1)
	var button := Button.new()
	button.name = node_name
	button.text = text
	button.pressed.connect(action)
	shared_body.add_child(button)
	shared_body.move_child(button, before)

func open_field_guide() -> void:
	super.open_field_guide()
	if not is_instance_valid(shared_body):
		return
	for label in shared_body.find_children("*", "Label", true, false):
		if str(label.text).begins_with("Stable species IDs are shared with Web."):
			label.text = "World research stays local. The Web / World reference uses explicit ID mappings; browsing it never discovers, recruits or unlocks a creature."
	_shared_button_before_close("WEB / WORLD CREATURE REFERENCE", open_shared_catalogue, "SharedCatalogueEntry")
	_shared_button_before_close("COMPANION MILESTONE PLANNER", open_training_planner, "CompanionPlannerEntry")

func open_species(id: String) -> void:
	if not FieldGuideCatalog.valid_id(id):
		return
	super.open_species(id)
	if not is_instance_valid(shared_body):
		return
	var link: Dictionary = SharedWorldBridge.find_world(id)
	if link.is_empty():
		return
	var section := VBoxContainer.new()
	shared_body.add_child(section)
	shared_body.move_child(section, maxi(0, shared_body.get_child_count() - 2))
	_shared_text(section, "REVIEWED WEB ID / " + str(link.web.id), 14)
	_shared_text(section, "World guide ID: %s. Web role: %s. Web ability reference: %s." % [id, link.web.role, link.web.ability])
	_shared_text(section, "Web descriptions are not active World skills. This identity link changes no model, combat values, ownership or research evidence.", 11)
	if str(link.web.diet) != str(link.world.diet):
		_shared_text(section, "Catalogue difference retained: World guide diet %s; Web diet %s. Neither game's rules were overwritten." % [link.world.diet, link.web.diet], 11)

func open_shared_catalogue() -> void:
	var body: VBoxContainer = _service_title("WEB / WORLD CREATURE REFERENCE")
	shared_screen = "catalogue"
	var audit: Dictionary = SharedWorldBridge.audit()
	if not bool(audit.ok):
		_shared_text(body, str(audit.error))
		_button(body, "BACK TO FIELD GUIDE", open_field_guide)
		return
	shared_catalogue_rows = audit.rows
	_shared_text(body, "%d explicit Field Guide links / %d base Web entries. Content %s / source %s." % [audit.mapped_count, audit.total, audit.content_version, str(audit.source_commit).substr(0, 12)])
	_shared_text(body, "Reference only: Web abilities are not granted in World. Unmapped entries do not imply a playable World creature. Expanded Web species and hybrids are not in this snapshot.", 11)
	shared_catalogue_search = LineEdit.new()
	shared_catalogue_search.name = "SharedCatalogueSearch"
	shared_catalogue_search.placeholder_text = "Search species, either ID, diet, role or Web ability..."
	body.add_child(shared_catalogue_search)
	shared_catalogue_filter = CheckBox.new()
	shared_catalogue_filter.name = "SharedCatalogueMappedOnly"
	shared_catalogue_filter.text = "Only entries with an explicit World Field Guide mapping"
	body.add_child(shared_catalogue_filter)
	shared_catalogue_count = _shared_text(body, "")
	var scroll := ScrollContainer.new()
	scroll.name = "SharedCatalogueScroll"
	scroll.custom_minimum_size.y = 230
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	body.add_child(scroll)
	shared_catalogue_results = VBoxContainer.new()
	shared_catalogue_results.name = "SharedCatalogueResults"
	shared_catalogue_results.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	shared_catalogue_results.add_theme_constant_override("separation", 14)
	scroll.add_child(shared_catalogue_results)
	shared_catalogue_search.text_changed.connect(func(_text: String): _refresh_shared_catalogue())
	shared_catalogue_filter.toggled.connect(func(_value: bool): _refresh_shared_catalogue())
	_button(body, "BACK TO FIELD GUIDE", open_field_guide)
	_button(body, "CLOSE", _close_modal_to_pause)
	_refresh_shared_catalogue()
	shared_catalogue_search.grab_focus()

func _refresh_shared_catalogue() -> void:
	if shared_screen != "catalogue" or not is_instance_valid(shared_catalogue_results):
		return
	for child in shared_catalogue_results.get_children():
		shared_catalogue_results.remove_child(child)
		child.queue_free()
	var matches: Array = SharedWorldBridge.search(shared_catalogue_rows, shared_catalogue_search.text, shared_catalogue_filter.button_pressed)
	shared_catalogue_count.text = "%d matching entries" % matches.size()
	if matches.is_empty():
		_shared_text(shared_catalogue_results, "No matching creatures. Clear the search or turn off the mapping filter.")
		return
	for link in matches:
		var card := VBoxContainer.new()
		card.set_meta("web_id", str(link.web.id))
		shared_catalogue_results.add_child(card)
		_shared_text(card, "%s / Web ID %s" % [link.web.species, link.web.id], 14)
		_shared_text(card, "Web: %s / %s / %s. Ability reference: %s." % [link.web.diet, link.web.role, link.web.rarity, link.web.ability])
		if bool(link.mapped):
			var state := adventure.fstate as FieldGuideState
			var status: String = FieldGuideCatalog.status_label(state.codex_entry(str(link.world_id)))
			_shared_text(card, "World guide: %s / %s. World reference: %s / %s." % [link.world_id, status, link.world.diet, link.world.role])
			_button(card, "VIEW WORLD RESEARCH", open_species.bind(str(link.world_id)))
		else:
			_shared_text(card, "No reviewed Field Guide link in this snapshot. Web reference only; no creature or ability is granted.", 11)

func open_growth_focus() -> void:
	super.open_growth_focus()
	_shared_button_before_close("PLAN / REVIEW NEXT COMPANION MILESTONE", open_training_planner, "GrowthMilestonePlanner")

func _shared_can_order_growth() -> bool:
	if not is_instance_valid(adventure) or not adventure.has_method("growth_focus_available"):
		return false
	if adventure.has_method("start_training_session") and bool(adventure.get("training_session_active")):
		return false
	return bool(adventure.growth_focus_available())

func open_training_planner(selected_id: String = "") -> void:
	if not adventure.fstate is GrowthState:
		return
	var state := adventure.fstate as GrowthState
	var body: VBoxContainer = _service_title("COMPANION / NEXT MILESTONE PLAN")
	shared_screen = "planner"
	var owned: Array = state.owned_creature_ids()
	_shared_text(body, "Plan from this World profile's real growth and earned XP. Reading or switching companions never awards XP, changes your party or spends resources.", 11)
	if owned.is_empty():
		_shared_text(body, "Recruit a World companion before planning growth.")
		_button(body, "BACK TO FIELD GUIDE", open_field_guide)
		return
	if not owned.has(selected_id):
		selected_id = str(owned[0])
	var picker := OptionButton.new()
	picker.name = "GrowthPlanCompanion"
	picker.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for companion_id in owned:
		var record: Dictionary = state.creature(str(companion_id))
		picker.add_item(str(record.get("display_name", companion_id)))
		picker.set_item_metadata(picker.item_count - 1, str(companion_id))
		if str(companion_id) == selected_id:
			picker.select(picker.item_count - 1)
	body.add_child(picker)
	picker.item_selected.connect(func(index: int): open_training_planner(str(picker.get_item_metadata(index))))
	var creature: Dictionary = state.creature(selected_id)
	var plan: Dictionary = CompanionGrowthPlan.describe(creature, state.growth_xp(selected_id))
	if not bool(plan.ok):
		_shared_text(body, str(plan.reason))
		_button(body, "BACK TO FIELD GUIDE", open_field_guide)
		return
	_shared_text(body, "%s / %d%% growth / %s" % [creature.get("display_name", selected_id), plan.growth, "active World party" if state.active_party.has(selected_id) else "reserve companion"], 15)
	if bool(plan.complete):
		_shared_text(body, "Fully grown. Every growth milestone is already reached; no growth order is available.")
	else:
		_shared_text(body, "NEXT: %s (%d%%) / +%d percentage points of milestone ATK bonus / +%d of milestone HP bonus" % [plan.next.name, plan.target_growth, plan.attack_gain_pct, plan.health_gain_pct], 14)
		_shared_text(body, "%d XP remaining to this milestone. Current step: %d/%d XP." % [plan.xp_remaining, plan.earned_xp, plan.step_xp_required])
		_shared_text(body, "Earned routes: normal encounters %d XP; guardians %d; mutant guardians %d; returned Lodge crew %d." % [plan.event_rates.combat, plan.event_rates.guardian, plan.event_rates.mutant, plan.event_rates.lodge])
		_shared_text(body, "Using only one route: %d normal wins, %d guardian wins, %d mutant wins OR %d Lodge returns. Mixed activities reduce these counts. Combat trains the active party; Lodge returns train the assigned crew." % [plan.event_counts.combat, plan.event_counts.guardian, plan.event_counts.mutant, plan.event_counts.lodge], 11)
		var quote: Dictionary = state.quote_growth(selected_id, int(plan.steps))
		if bool(quote.get("ok", false)):
			_shared_text(body, "Optional Bones order: %d%% -> %d%% for %d Bones (stockpile %d). An order clears this companion's %d partial training XP; no automatic spending or XP discount." % [plan.growth, plan.target_growth, quote.cost, state.wallet_count("bones"), plan.earned_xp], 11)
			var review := Button.new()
			review.name = "ReviewMilestoneOrder"
			review.text = "REVIEW NEXT MILESTONE / %d BONES" % int(quote.cost)
			review.disabled = not _shared_can_order_growth()
			review.pressed.connect(_review_milestone_order.bind(selected_id))
			body.add_child(review)
		else:
			_shared_text(body, str(quote.get("reason", "No growth quote available.")))
	_shared_text(body, "Training Grounds are isolated practice: no retained XP or rewards. Visit the physical Growth & Prime Focus outside combat to review a Bones order.", 11)
	_shared_text(body, "Prime: %s. Awakening is a separate reviewed action costing %d Prime Essence; reaching 75%% never awakens it automatically." % ["awakened" if bool(plan.prime_awakened) else "eligible" if bool(plan.prime_eligible) else "available from 75% growth", plan.prime_cost], 11)
	_button(body, "BACK TO FIELD GUIDE", open_field_guide)
	_button(body, "CLOSE", _close_modal_to_pause)

func _review_milestone_order(id: String) -> void:
	if not _shared_can_order_growth():
		set_status("Review milestone orders at the physical Growth & Prime Focus outside combat and practice.")
		return
	var state := adventure.fstate as GrowthState
	var plan: Dictionary = CompanionGrowthPlan.describe(state.creature(id), state.growth_xp(id))
	if not bool(plan.get("ok", false)) or bool(plan.get("complete", true)):
		open_training_planner(id)
		return
	var amount: int = int(plan.steps)
	var quote: Dictionary = state.quote_growth(id, amount)
	if not bool(quote.get("ok", false)):
		set_status(str(quote.get("reason", "No valid growth quote.")))
		return
	var token: String = str(quote.token)
	var body: VBoxContainer = _service_title("REVIEW / REACH NEXT MILESTONE")
	_shared_text(body, "%s: %d%% -> %d%% / %s" % [state.creature(id).get("display_name", id), plan.growth, plan.target_growth, plan.next.name], 15)
	_shared_text(body, "Spend %d Bones from %d. Gain +%d ATK / +%d HP percentage points of milestone bonuses. Clear %d partial training XP. Prime is not awakened by this order." % [quote.cost, state.wallet_count("bones"), plan.attack_gain_pct, plan.health_gain_pct, plan.earned_xp])
	_shared_text(body, "This is the existing World growth transaction: one companion, one reviewed cost and one save. A changed wallet, growth, XP or frontier invalidates the review.", 11)
	var confirm := Button.new()
	confirm.name = "ConfirmMilestoneOrder"
	confirm.text = "CONFIRM / SPEND %d BONES" % int(quote.cost)
	confirm.disabled = state.wallet_count("bones") < int(quote.cost)
	confirm.pressed.connect(func(): _confirm_milestone_order(id, amount, token))
	body.add_child(confirm)
	if confirm.disabled:
		_shared_text(body, "Not enough Bones. Nothing has been spent.")
	_button(body, "CANCEL / BACK TO PLAN", open_training_planner.bind(id))

func _confirm_milestone_order(id: String, amount: int, token: String) -> Dictionary:
	if not _shared_can_order_growth():
		var refused: Dictionary = {"ok": false, "reason": "Use the physical Growth & Prime Focus outside combat and practice."}
		set_status(str(refused.reason))
		return refused
	var result: Dictionary = adventure.growth_action("growth", id, amount, token)
	open_training_planner(id)
	set_status(str(result.get("reason", "Growth order finished.")))
	return result
