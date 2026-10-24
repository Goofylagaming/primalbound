class_name M30HUD
extends ContractHUD

var facility_view := false
var facility_id := ""
var facility_notice := ""

func setup(world:Node) -> void:
	super.setup(world)
	reset_confirm.title = "Start a new M30 expedition?"
	reset_confirm.dialog_text = "Start fresh campaign progress? Your M29 weekly/Journey record and M30 Sanctuary facilities remain recorded; the M29 source save stays unchanged."
	for label in root_control.find_children("*", "Label", true, false):
		if label.text == "PRIMALBOUND / M28" or label.text == "PRIMALBOUND / M29":
			label.text = "PRIMALBOUND / M30"
	set_status("M30 / Specialist Outpost. Use each physical Mosswatch facility station to upgrade it or use its services.")
	refresh()

func _service_title(title:String) -> VBoxContainer:
	facility_view = false
	return super._service_title(title)

func mission_summary() -> String:
	var text := super.mission_summary()
	if not is_instance_valid(adventure) or not adventure.fstate is M30State:
		return text
	var state := adventure.fstate as M30State
	text += "\nSPECIALIST OUTPOST / Mosswatch\n"
	for id in SpecialistFacilityCatalog.IDS:
		var definition := SpecialistFacilityCatalog.definition(id)
		var level := state.facility_level(id)
		text += "%s / %s\n" % [str(definition.name), "Unbuilt" if level == 0 else "Level %s" % ["I","II","III"][level-1]]
	text += "Archive fossil research: %d / 3 · Herbal Tonics: %d\n" % [int(state.facility_meta.archive_research), int(state.facility_meta.tonics)]
	return text

func open_specialist_facilities(id:String) -> void:
	if not is_instance_valid(adventure) or not adventure.specialist_facility_available(id):
		if is_instance_valid(adventure):
			adventure.player.emit_status("Walk to the physical %s station in Mosswatch to manage it." % SpecialistFacilityCatalog.definition(id).get("name", "facility"))
		return
	facility_id = id
	facility_view = true
	var state := adventure.fstate as M30State
	var definition := SpecialistFacilityCatalog.definition(id)
	var body := _service_title(str(definition.name).to_upper() + " / MOSSWATCH")
	facility_view = true
	var level := state.facility_level(id)
	_label(body, "LEVEL %s / 3" % ("0" if level == 0 else ["I","II","III"][level-1]), 18, PrimalPalette.AMBER_PALE)
	_label(body, str(definition.identity), 13).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_label(body, _facility_effect_text(id,state), 13).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if not facility_notice.is_empty():
		_label(body, facility_notice, 13, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var upgrade_quote := state.quote_facility_upgrade(id)
	if upgrade_quote.has("cost"):
		var next := int(upgrade_quote.next_level)
		_label(body, "NEXT UPGRADE / LEVEL %s\n%s" % [["I","II","III"][next-1], _cost_text(upgrade_quote.cost)], 13)
		var upgrade := _button(body, "UPGRADE %s" % str(definition.name).to_upper(), func(): _facility_action("upgrade", id, str(upgrade_quote.token)))
		upgrade.disabled = not bool(upgrade_quote.ok) or not adventure.specialist_facility_available(id)
		if not bool(upgrade_quote.ok):
			_label(body, str(upgrade_quote.reason), 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	else:
		_label(body, "This facility has reached Level III.", 13)

	match id:
		"archive": _archive_controls(body,state)
		"herbalist": _herbalist_controls(body,state)
		"training": _training_controls(body,state)
		"lodge":
			_label(body, "Need Bones? Dispatch Fernwood Foraging for 40 Bones in 15 minutes (frontier 1), or Fossil Recovery for 120 Bones in 30 minutes (frontier 51). Collect the ready mission at the dispatch board. Route durations, slot unlocks and dispatched reward snapshots stay unchanged.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		"nursery":
			_label(body, "Incubation speed and egg capacity apply to new breeding plans. Eggs already in the nest keep their recorded hatch times.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		"genetics":
			_label(body, "Displayed specimen slots: %d · Hybrids owned: %d · Mutant species researched: %d" % [state.dna_display_slots(), state.genetics.forged_species.size(), _researched_mutant_count(state)], 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_button(body, "CLOSE", func(): modal.hide())

func _facility_effect_text(id:String,state:M30State) -> String:
	match id:
		"lodge":
			return "%d active mission slots · %d routes mastered. Existing mission slot gates and timer snapshots stay unchanged." % [state.mission_slots(), state.mission_lodge.route_completions.size()]
		"nursery":
			return "%d / %d egg spaces · %d%% faster incubation for newly created eggs." % [state.nursery.eggs.size(),state.egg_capacity(),NurseryCatalog.facility_speed_percent(state.facility_level("nursery"))]
		"training":
			return "A paid Growth Drill awards %d Growth XP to each living active party member. Practice sessions and Prime awakening remain available here." % SpecialistFacilityCatalog.training_drill_xp(state.facility_level("training"))
		"archive":
			return "Fossil research %d / 3 · +%d%% Fossil Excavation yield. Submit recovered Ancient Fragments to improve research." % [int(state.facility_meta.archive_research),SpecialistFacilityCatalog.archive_yield_percent(int(state.facility_meta.archive_research))]
		"herbalist":
			return "%d Herbal Tonics stored. Each tonic restores 35 explorer HP and heals living active companions by 25%% max HP; it cannot revive a downed companion." % int(state.facility_meta.tonics)
		"genetics":
			return "%d display slots for hybrid and mutant specimens. Genetics Lab recipes, DNA costs and first-clear records stay unchanged." % state.dna_display_slots()
	return ""

func _cost_text(cost:Dictionary) -> String:
	var lines:Array[String] = ["%d Expedition Coins" % int(cost.get("coins",0))]
	var materials:Dictionary = cost.get("materials",{})
	for item in materials:
		lines.append("%s ×%d" % [str(item),int(materials[item])])
	return " · ".join(PackedStringArray(lines))

func _archive_controls(body:VBoxContainer,state:M30State) -> void:
	_label(body, "ARCHIVE RESEARCH", 15, PrimalPalette.AMBER)
	var quote := state.archive_research_quote()
	if quote.has("cost"):
		_label(body, "Next research: +%d%% fossil yield\nCost: %s" % [int(quote.yield_bonus),_cost_text(quote.cost)], 12)
		var button := _button(body, "RESEARCH FOSSIL SPECIMENS", func(): _facility_action("research","archive",str(quote.token)))
		button.disabled = not bool(quote.ok) or not adventure.specialist_facility_available("archive")
		if not bool(quote.ok): _label(body,str(quote.reason),12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	else:
		_label(body,str(quote.get("reason","Research is complete.")),12)

func _herbalist_controls(body:VBoxContainer,state:M30State) -> void:
	_label(body, "TONIC WORK ORDERS / 20 COINS + 2 RIVER REED + 1 MOSSWOOD FIBRE EACH", 13, PrimalPalette.AMBER)
	var row := HBoxContainer.new()
	body.add_child(row)
	for count in [1,5,10]:
		var quote := state.tonic_batch_quote(count)
		var button := _button(row, "CRAFT %dx" % count, func(): _facility_action("craft","herbalist",str(quote.get("token","")),count))
		button.disabled = not bool(quote.get("ok",false)) or not adventure.specialist_facility_available("herbalist")
		button.tooltip_text = str(quote.get("reason","")) if not bool(quote.get("ok",false)) else _cost_text(quote.cost)
	var tonic_button := _button(body,"USE ONE TONIC",func():_facility_action("use_tonic","herbalist"))
	tonic_button.disabled = int(state.facility_meta.tonics) <= 0 or not adventure.specialist_facility_available("herbalist")

func _training_controls(body:VBoxContainer,state:M30State) -> void:
	_label(body, "GROWTH DRILL", 15, PrimalPalette.AMBER)
	var quote := state.training_drill_quote()
	if quote.has("cost"):
		_label(body, "Your current active party earns %d Growth XP per companion.\nCost: %s" % [int(quote.xp),_cost_text(quote.cost)], 12)
		var button := _button(body,"RUN GROWTH DRILL",func():_facility_action("drill","training",str(quote.token)))
		button.disabled = not bool(quote.ok) or not adventure.specialist_facility_available("training")
		if not bool(quote.ok): _label(body,str(quote.reason),12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART

func _researched_mutant_count(state:M30State) -> int:
	var count := 0
	for entry in state.mutant_research.values():
		if entry is Dictionary and bool(entry.get("seen",false)): count += 1
	return count

func _facility_action(action:String,id:String,token:String="",batch:int=1) -> void:
	var result:Dictionary = adventure.specialist_facility_action(action,id,token,batch)
	facility_notice = str(result.get("reason",""))
	open_specialist_facilities(id)
