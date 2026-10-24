class_name M301HUD
extends M30HUD

func setup(world:Node) -> void:
	super.setup(world)
	for label in root_control.find_children("*","Label",true,false):
		if label.text == "PRIMALBOUND / M30":
			label.text = "PRIMALBOUND / M30.1"
	set_status("M30.1 / Specialist Outpost. Plant research and advanced tonic processing are available at the Herbalist Hut.")
	refresh()

func open_specialist_facilities(id:String) -> void:
	if not is_instance_valid(adventure) or not adventure.specialist_facility_available(id):
		if is_instance_valid(adventure):
			adventure.player.emit_status("Walk to the physical %s station in Mosswatch to manage it." % SpecialistFacilityCatalog.definition(id).get("name","facility"))
		return
	facility_id = id
	facility_view = true
	var state := adventure.fstate as M301State
	var definition := SpecialistFacilityCatalog.definition(id)
	var body := _service_title(str(definition.name).to_upper()+" / MOSSWATCH")
	facility_view = true
	var level := state.facility_level(id)
	_label(body,"LEVEL %s / 3"%("0" if level==0 else ["I","II","III"][level-1]),18,PrimalPalette.AMBER_PALE)
	_label(body,str(definition.identity),13).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_label(body,_facility_effect_text(id,state),13).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	if not facility_notice.is_empty():
		_label(body,facility_notice,13,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var upgrade_quote := state.quote_facility_upgrade(id)
	if upgrade_quote.has("cost"):
		var next := int(upgrade_quote.next_level)
		_label(body,"NEXT UPGRADE / LEVEL %s\n%s"%[["I","II","III"][next-1],_cost_text(upgrade_quote.cost)],13)
		var upgrade := _button(body,"UPGRADE %s"%str(definition.name).to_upper(),func():_facility_action("upgrade",id,str(upgrade_quote.token)))
		upgrade.disabled=not bool(upgrade_quote.ok) or not adventure.specialist_facility_available(id)
		if not bool(upgrade_quote.ok):
			_label(body,str(upgrade_quote.reason),12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	else:
		_label(body,"This facility has reached Level III.",13)
	match id:
		"archive":
			_archive_controls(body,state)
			_archive_specimen_summary(body,state)
		"herbalist":
			_herbalist_controls_m301(body,state)
		"training":
			_training_controls(body,state)
		"lodge":
			_label(body,"Need Bones? Dispatch Fernwood Foraging for 40 Bones in 15 minutes (frontier 1), or Fossil Recovery for 120 Bones in 30 minutes (frontier 51). Collect the ready mission at the dispatch board. Route durations and dispatched reward snapshots stay unchanged.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		"nursery":
			_label(body,"Incubation speed and egg capacity apply to new breeding plans. Eggs already in the nest keep their recorded hatch times.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		"genetics":
			_label(body,"Physical specimen displays: %d slots · Hybrids owned: %d · Mutant species researched: %d"%[state.dna_display_slots(),state.genetics.forged_species.size(),_researched_mutant_count(state)],12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_button(body,"CLOSE",func():modal.hide())

func _herbalist_controls_m301(body:VBoxContainer,state:M301State) -> void:
	_label(body,"PLANT RESEARCH / RANK %d OF 3"%int(state.herbal_meta.plant_research),15,PrimalPalette.AMBER)
	var research := state.plant_research_quote()
	if research.has("cost"):
		var next := int(research.next_level)
		_label(body,"Next rank unlocks %s tonic processing.\nCost: %s"%["Refined" if next==2 else "Prime" if next==3 else "plant",_cost_text(research.cost)],12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		var research_button := _button(body,"RESEARCH PLANTS · RANK %d"%next,func():_m301_action("research_plants",str(research.token),1,1))
		research_button.disabled=not bool(research.ok) or not adventure.specialist_facility_available("herbalist")
		if not bool(research.ok):
			_label(body,str(research.reason),11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	else:
		_label(body,str(research.get("reason","Plant research complete.")),12)

	_label(body,"TONIC WORK ORDERS",15,PrimalPalette.AMBER)
	var grade_picker := OptionButton.new()
	grade_picker.add_item("Herbal · %d stored"%int(state.facility_meta.tonics),1)
	grade_picker.add_item("Refined · %d stored"%int(state.herbal_meta.refined_tonics),2)
	grade_picker.add_item("Prime · %d stored"%int(state.herbal_meta.prime_tonics),3)
	for index in range(grade_picker.item_count):
		var tier := grade_picker.get_item_id(index)
		var quote := state.tonic_batch_quote(1) if tier==1 else state.processed_tonic_quote(tier,1)
		grade_picker.set_item_disabled(index,not bool(quote.get("ok",false)))
		grade_picker.set_item_tooltip(index,str(quote.get("reason","")) if not bool(quote.get("ok",false)) else _cost_text(quote.cost))
	grade_picker.select(0)
	var batch_picker := OptionButton.new()
	for count in [1,5,10]:
		batch_picker.add_item("%d×"%count,count)
	batch_picker.select(0)
	var selectors := HBoxContainer.new()
	selectors.add_child(grade_picker)
	selectors.add_child(batch_picker)
	body.add_child(selectors)
	var craft := _button(body,"CRAFT SELECTED TONICS",func():
		var tier := grade_picker.get_selected_id()
		var batch := batch_picker.get_selected_id()
		var quote := state.tonic_batch_quote(batch) if tier==1 else state.processed_tonic_quote(tier,batch)
		if not bool(quote.get("ok",false)):
			facility_notice=str(quote.get("reason","Tonic order unavailable."))
			open_specialist_facilities("herbalist")
			return
		_m301_action("craft" if tier==1 else "craft_processed",str(quote.token),batch,tier)
	)
	var refresh_craft := func(_index:int=0) -> void:
		var tier := grade_picker.get_selected_id()
		var batch := batch_picker.get_selected_id()
		var quote := state.tonic_batch_quote(batch) if tier==1 else state.processed_tonic_quote(tier,batch)
		craft.disabled=not bool(quote.get("ok",false)) or not adventure.specialist_facility_available("herbalist")
		craft.tooltip_text=str(quote.get("reason","")) if not bool(quote.get("ok",false)) else _cost_text(quote.cost)
	grade_picker.item_selected.connect(refresh_craft)
	batch_picker.item_selected.connect(refresh_craft)
	refresh_craft.call()
	_label(body,"Refined: 50 explorer HP / 35% companion health. Prime: 65 explorer HP / 50% companion health. No tonic revives a downed companion.",11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var use_row := HBoxContainer.new()
	body.add_child(use_row)
	for tier in [1,2,3]:
		var stocks := [int(state.facility_meta.tonics),int(state.herbal_meta.refined_tonics),int(state.herbal_meta.prime_tonics)]
		var names := ["USE HERBAL","USE REFINED","USE PRIME"]
		var selected_tier := int(tier)
		var use_button := _button(use_row,"%s · %d" % [names[selected_tier-1],stocks[selected_tier-1]],func():
			_m301_action("use_tonic" if selected_tier==1 else "use_processed","",1,selected_tier)
		)
		use_button.disabled=stocks[selected_tier-1]<=0 or not adventure.specialist_facility_available("herbalist")

func _archive_specimen_summary(body:VBoxContainer,state:M301State) -> void:
	var count := (state as FieldGuideState).discovered_species().size()
	_label(body,"Field Guide fossils on display: %d species discovered. Specimens update as the Guide fills."%count,11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART

func _m301_action(action:String,token:String,batch:int,tier:int) -> void:
	var result:Dictionary=adventure.specialist_facility_action(action,"herbalist",token,batch,tier)
	facility_notice=str(result.get("reason",""))
	open_specialist_facilities("herbalist")
