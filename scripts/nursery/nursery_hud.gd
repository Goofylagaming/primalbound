class_name NurseryHUD
extends CompanionPartyHUD

var nursery_view:=false
var parent_a_id:="ember"
var parent_b_id:="cinder"
var lineage_id:="ember"
var nursery_notice:=""
var egg_rows:Array=[]
var nursery_refresh:=0.0

func setup(world:Node)->void:
	super.setup(world)
	reset_confirm.title="Start a new M23 expedition?"
	reset_confirm.dialog_text="Reset M23 progress? Earlier milestone saves remain unchanged. The previous M23 save is backed up."
	import_confirm.title="Import M22 progress?"
	import_confirm.dialog_text="Copy M22 or earlier progress into a separate M23 Nursery save. The source save remains unchanged."
	for connection in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(connection.callable)
	import_confirm.confirmed.connect(_confirm_import_m22)
	for button in pause_panel.find_children("*","Button",true,false):
		if button.text.find("Import M21")>=0:button.text="Import M22 progress..."
	for label in root_control.find_children("*","Label",true,false):
		if label.text=="PRIMALBOUND / M22":label.text="PRIMALBOUND / M23"
	set_status("M23 / Nursery. Breed and hatch at the physical Nursery beside Mosswatch Sanctuary. J shows eggs and lineage anywhere.")

func _confirm_import_m22()->void:
	get_tree().paused=false;pause_panel.hide();adventure.import_m22()

func _service_title(title:String)->VBoxContainer:
	nursery_view=false;egg_rows.clear()
	return super._service_title(title)

func mission_summary()->String:
	var text:=super.mission_summary()
	if not adventure.fstate is NurseryState:return text
	var state:=adventure.fstate as NurseryState
	text+="\nNURSERY / LEVEL %d / %d%% faster for new eggs\n"%[state.nursery_level(),NurseryCatalog.facility_speed_percent(state.nursery_level())]
	text+="%d / %d eggs · %d / %d bred companions\n"%[state.nursery.eggs.size(),state.egg_capacity(),state.offspring_count(),NurseryCatalog.OFFSPRING_CAP]
	var first_bred:Dictionary={}
	for id in state.owned_creature_ids():
		var record:=state.creature(str(id))
		if str(record.get("origin",""))=="bred":first_bred=record;break
	if not first_bred.is_empty():
		var pedigree:=state.lineage_record(str(first_bred.id));var parent_names:Array[String]=[]
		for parent_id in pedigree.parents:parent_names.append(str(state.creature(str(parent_id)).get("display_name",parent_id)))
		text+="PEDIGREE / %s / Gen %d / Parents: %s\n"%[str(first_bred.display_name),int(pedigree.generation),", ".join(PackedStringArray(parent_names))]
	else:text+="PEDIGREE / no bred companions yet\n"
	for egg in state.nursery.eggs:
		var status:=state.egg_status(str(egg.egg_id))
		var parents:="%s + %s"%[str(state.creatures[egg.parent_a].display_name),str(state.creatures[egg.parent_b].display_name)]
		var timing:="READY TO HATCH" if status.ready else "%d min remaining"%ceili(float(status.remaining_ms)/60000.0)
		text+="%s / %s / %s\n"%[str(egg.egg_id),parents,timing]
	return text

func open_mission_lodge()->void:
	var body:=_service_title("EXPEDITION LODGE / MOSSWATCH")
	lodge_view=true
	var state:=adventure.fstate as NurseryState
	_label(body,"%d / %d slots occupied · %d completed · %d Bones"%[state.mission_lodge.jobs.size(),state.mission_slots(),state.mission_lodge.completed_total,state.wallet_count("bones")],14)
	_label(body,"Need Bones? Fernwood Foraging gives 40 Bones after 15 minutes (frontier 1); Fossil Recovery gives 120 after 30 minutes (frontier 51). Lodge missions need reserve crew: at the Companion Armoury, uncheck one starter and press APPLY TEAM, then choose that companion here. Collect ready missions at this Board.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	if not lodge_notice.is_empty():_label(body,lodge_notice,13,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	for job in state.mission_lodge.jobs:
		var names:Array[String]=[]
		for id in job.members:names.append(str(state.creature(str(id)).get("display_name","Unknown")))
		_label(body,MissionLodgeCatalog.route(job.route_id).name+" / "+", ".join(names),15)
		var status:=_label(body,_job_status(job),13);_label(body,_reward_text(job.reward_snapshot),12)
		var ready:=state.effective_now()>=float(job.ready_at)
		var button:=_button(body,"COLLECT" if ready else "RECALL (no reward)",func():_lodge_act("collect" if ready else "recall",str(job.id),state.mission_job_token(job)))
		egg_rows.append({"label":status,"job":job,"ready":ready,"button":button})
	var columns:=HBoxContainer.new();columns.add_theme_constant_override("separation",12);body.add_child(columns)
	var routes:=VBoxContainer.new();routes.custom_minimum_size.x=190;columns.add_child(routes)
	var crew:=VBoxContainer.new();crew.custom_minimum_size.x=205;columns.add_child(crew)
	var details:=VBoxContainer.new();details.custom_minimum_size.x=205;details.size_flags_horizontal=Control.SIZE_EXPAND_FILL;columns.add_child(details)
	_label(routes,"ROUTES",15);_label(crew,"RESERVE CREW (1–2)",15);_label(details,"DISPATCH REVIEW",15)
	for route in MissionLodgeCatalog.all_routes():
		var button:=_button(routes,str(route.name),func():selected_route=str(route.id);lodge_notice="";open_mission_lodge())
		button.add_theme_font_size_override("font_size",12);button.disabled=not MissionLodgeCatalog.route_unlocked(state,str(route.id))
		button.tooltip_text="Frontier %d · %d completed missions"%[int(route.frontier),int(route.completed)]
	for id in state.owned_creature_ids():
		var record:=state.creature(str(id));var reason:=state.mission_crew_reason(str(id))
		var check:=CheckBox.new();check.text="%s · %d%% growth"%[str(record.display_name),int(record.growth)];check.button_pressed=id in selected_crew;check.disabled=not reason.is_empty();crew.add_child(check)
		check.toggled.connect(func(on:bool):
			if on and not id in selected_crew:selected_crew.append(id)
			elif not on:selected_crew.erase(id)
			open_mission_lodge())
		var tags:=WorldCreatureRegistry.mission_tags(str(record.species_id));_label(crew," / ".join(PackedStringArray(tags)),11)
		if not reason.is_empty():_label(crew,reason,11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var route:=MissionLodgeCatalog.route(selected_route)
	if route.is_empty():selected_route="fernwood";route=MissionLodgeCatalog.route(selected_route)
	_label(details,str(route.name),14).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_label(details,"%d minutes · frontier %d\n%d completed required"%[int(route.duration_seconds)/60,int(route.frontier),int(route.completed)],12)
	_label(details,"BASE REWARD\n"+_reward_text(route.reward),12)
	var quote:=state.quote_mission(selected_route,selected_crew)
	if quote.ok:
		_label(details,"Growth +%d%%\nRoles +%d%%\nTwo-member team +%d%%\nMastery +%d%%\nTOTAL +%d%%"%[quote.bonus.growth,quote.bonus.role,quote.bonus.team,quote.bonus.mastery,quote.bonus.total],12)
		_label(details,"FROZEN REWARD\n"+_reward_text(quote.reward),13,PrimalPalette.AMBER_PALE)
	else:_label(details,str(quote.reason),12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var dispatch:=_button(details,"DISPATCH",func():_lodge_act("dispatch",selected_route,str(quote.get("token",""))))
	dispatch.disabled=not quote.ok or not adventure.lodge_available()

func open_nursery()->void:
	var body:=_service_title("MOSSWATCH NURSERY / BREEDING & LINEAGE")
	nursery_view=true
	var state:=adventure.fstate as NurseryState
	_label(body,"Level %d · %d%% faster incubation for new eggs · %d / %d bred"%[state.nursery_level(),NurseryCatalog.facility_speed_percent(state.nursery_level()),state.offspring_count(),NurseryCatalog.OFFSPRING_CAP],14,PrimalPalette.AMBER_PALE)
	_label(body,"Breed two same-diet parents at 25% growth. Breed review freezes the child ID, species, two genes, any inherited mutation and hatch time. Parents rest for six hours.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	if not nursery_notice.is_empty():_label(body,nursery_notice,13,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	if not adventure.nursery_available():
		_label(body,"Walk to the physical Nursery beside Mosswatch Sanctuary to breed, hatch, mark favourites or upgrade this shelter. The Journal keeps status available elsewhere.",14).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		return
	var sections:=HBoxContainer.new();sections.add_theme_constant_override("separation",18);body.add_child(sections)
	var breeding:=VBoxContainer.new();breeding.custom_minimum_size.x=320;breeding.size_flags_horizontal=Control.SIZE_EXPAND_FILL;sections.add_child(breeding)
	var nursery_col:=VBoxContainer.new();nursery_col.custom_minimum_size.x=275;nursery_col.size_flags_horizontal=Control.SIZE_EXPAND_FILL;sections.add_child(nursery_col)
	_label(breeding,"BREEDING STOCK",15)
	var parent_a:=_parent_picker(breeding,"Parent A",state,parent_a_id)
	var parent_b:=_parent_picker(breeding,"Parent B",state,parent_b_id)
	var parent_ids:=state.owned_creature_ids()
	parent_a.item_selected.connect(_on_parent_selected.bind(parent_ids,true))
	parent_b.item_selected.connect(_on_parent_selected.bind(parent_ids,false))
	var favorite_row:=HBoxContainer.new();breeding.add_child(favorite_row)
	_button(favorite_row,"FAVOURITE A",Callable(self,"_favourite_parent").bind(true))
	_button(favorite_row,"FAVOURITE B",Callable(self,"_favourite_parent").bind(false))
	var plan:=state.breeding_plan(parent_a_id,parent_b_id)
	_label(breeding,"BREED REVIEW",14)
	if plan.ok:
		var gene_text:Array[String]=[]
		for outcome in plan.gene_outcomes:gene_text.append("%s + %s / %d%%"%[str(NurseryCatalog.gene(str(outcome.genes[0])).name),str(NurseryCatalog.gene(str(outcome.genes[1])).name),roundi(float(outcome.chance)*100.0)])
		var mutation_text:="No inheritable mutation pool."
		if not plan.mutation_outcomes.is_empty():mutation_text="%d%% total mutation chance: %s"%[roundi(NurseryCatalog.MUTATION_CHANCE*100.0),", ".join(_mutation_names(plan.mutation_outcomes))]
		_label(breeding,"Offspring species: either parent at 50%% each\nGenes: one from each parent\n%s\n%s\nIncubation: %s\nCost: %d Bones + %d River Reed\nParents rest: 6 hours"%[", ".join(gene_text),mutation_text,_duration_text(int(plan.duration_ms)),int(plan.cost.bones),int(plan.cost.river_reed)],12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	else:_label(breeding,str(plan.reason),12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var breed:=_button(breeding,"BREED / %d BONES + %d RIVER REED"%[NurseryCatalog.BREED_BONES,NurseryCatalog.BREED_REED],Callable(self,"_breed_selected").bind(parent_a_id,parent_b_id,str(plan.get("token",""))))
	breed.disabled=not plan.ok
	_label(breeding,"GENES",14)
	for gene in NurseryCatalog.GENES:_label(breeding,"%s · %s"%[str(gene.name),str(gene.description)],11)
	_label(nursery_col,"INCUBATION / %d of %d eggs"%[state.nursery.eggs.size(),state.egg_capacity()],15)
	if state.nursery.eggs.is_empty():_label(nursery_col,"No eggs are incubating.",12)
	for egg in state.nursery.eggs:
		var egg_id:=str(egg.egg_id);var status:=state.egg_status(egg_id);var names:="%s + %s"%[state.creatures[egg.parent_a].display_name,state.creatures[egg.parent_b].display_name]
		var row:=VBoxContainer.new();nursery_col.add_child(row)
		_label(row,"%s · %s"%[egg_id,str(WorldCreatureRegistry.profile(str(egg.species_id)).get("name",egg.species_id))],13,PrimalPalette.AMBER_PALE)
		_label(row,"Parents: %s\nGenes: %s\nMutation: %s"%[names,_gene_names(egg.genes),_mutation_name(egg.inherited_mutations)],11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		var timer:=_label(row,"READY TO HATCH" if status.ready else "%s remaining"%_duration_text(int(status.remaining_ms)),12)
		var hatch:=_button(row,"HATCH %s"%egg_id,Callable(self,"_hatch_selected").bind(egg_id))
		hatch.disabled=not status.ready or state.offspring_count()>=NurseryCatalog.OFFSPRING_CAP
		egg_rows.append({"timer":timer,"egg_id":egg_id,"ready":status.ready})
	_label(nursery_col,"NURSERY SHELTER",15)
	var upgrade_quote:=state.nursery_quote()
	if upgrade_quote.has("cost"):
		var cost:Dictionary=upgrade_quote.cost;var material_lines:Array[String]=[]
		for item in cost.materials:material_lines.append("%s ×%d"%[str(item),int(cost.materials[item])])
		_label(nursery_col,"Level %d → %d / %s\nClear stage %d · Foraging %d\nCost: %d Bones + %s\nNew eggs incubate %d%% faster."%[int(upgrade_quote.level),int(upgrade_quote.next_level),str(cost.name),int(cost.stage),int(cost.foraging),int(cost.bones),", ".join(material_lines),int(upgrade_quote.speed_percent)],12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		var upgrade:=_button(nursery_col,"BUILD LEVEL %d NURSERY · %d BONES"%[int(upgrade_quote.next_level),int(cost.bones)],Callable(self,"_upgrade_selected").bind(str(upgrade_quote.token)))
		upgrade.disabled=not upgrade_quote.ok
		if not upgrade_quote.ok:_label(nursery_col,str(upgrade_quote.reason),11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	else:_label(nursery_col,str(upgrade_quote.reason),12)
	var lineage_section:=VBoxContainer.new();body.add_child(lineage_section)
	_label(lineage_section,"PEDIGREE / IMMUTABLE FAMILY LINKS",15)
	var picker:=OptionButton.new();lineage_section.add_child(picker)
	var lineage_ids:=state.owned_creature_ids();var picked:=0
	for id in lineage_ids:
		var record:=state.creature(str(id));picker.add_item("%s · %s · Gen %d"%[str(record.display_name),str(record.species_id),int(record.generation)])
		picker.set_item_metadata(picker.item_count-1,str(id))
		if str(id)==lineage_id:picked=picker.item_count-1
	if picker.item_count>0:
		picker.select(picked);lineage_id=str(picker.get_item_metadata(picked))
		var pedigree:=_label(lineage_section,"",12);pedigree.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		picker.item_selected.connect(_on_lineage_selected.bind(lineage_ids,state,pedigree))
		pedigree.text=_lineage_text(state,lineage_id)

func _parent_picker(parent:Node,title:String,state:NurseryState,current_id:String)->OptionButton:
	var row:=HBoxContainer.new();parent.add_child(row);_label(row,title,13)
	var picker:=OptionButton.new();picker.size_flags_horizontal=Control.SIZE_EXPAND_FILL;row.add_child(picker)
	var ids:=state.owned_creature_ids();var picked:=0
	for id in ids:
		var record:=state.creature(str(id));var diet:=WorldCreatureRegistry.diet(str(record.species_id))
		picker.add_item("%s · %d%% · %s"%[str(record.display_name),int(record.growth),diet])
		picker.set_item_metadata(picker.item_count-1,str(id))
		if str(id)==current_id:picked=picker.item_count-1
	if picker.item_count>0:picker.select(picked)
	return picker

func _nursery_act(action:String,first_id:String,second_id:String="",token:String="")->void:
	var result:Dictionary=adventure.nursery_action(action,first_id,second_id,token)
	nursery_notice=str(result.get("reason",""))

func _on_parent_selected(index:int,ids:Array,first_parent:bool)->void:
	if index<0 or index>=ids.size():return
	if first_parent:parent_a_id=str(ids[index])
	else:parent_b_id=str(ids[index])
	open_nursery()

func _favourite_parent(first_parent:bool)->void:
	_nursery_act("favourite",parent_a_id if first_parent else parent_b_id);open_nursery()

func _breed_selected(first_id:String,second_id:String,token:String)->void:
	_nursery_act("breed",first_id,second_id,token);open_nursery()

func _hatch_selected(egg_id:String)->void:
	_nursery_act("hatch",egg_id);open_nursery()

func _upgrade_selected(token:String)->void:
	_nursery_act("upgrade","","",token);open_nursery()

func _on_lineage_selected(index:int,ids:Array,state:NurseryState,pedigree:Label)->void:
	if index<0 or index>=ids.size():return
	lineage_id=str(ids[index]);pedigree.text=_lineage_text(state,lineage_id)

func _duration_text(ms:int)->String:
	var minutes:=ceili(float(ms)/60000.0)
	return "%d h %02d m"%[int(minutes/60),minutes%60] if minutes>=60 else "%d min"%minutes

func _gene_names(genes:Array)->String:
	var names:Array[String]=[]
	for id in genes:names.append(str(NurseryCatalog.gene(str(id)).get("name",id)))
	return " + ".join(PackedStringArray(names))

func _mutation_name(mutations:Array)->String:
	if mutations.is_empty():return "None"
	return str(NurseryCatalog.mutation(str(mutations[0])).get("name",mutations[0]))

func _mutation_names(outcomes:Array)->Array[String]:
	var names:Array[String]=[]
	for outcome in outcomes:names.append("%s %d%%"%[str(NurseryCatalog.mutation(str(outcome.id)).get("name",outcome.id)),roundi(float(outcome.chance)*100.0)])
	return names

func _lineage_text(state:NurseryState,id:String)->String:
	var record:=state.lineage_record(id)
	if record.is_empty():return "No pedigree record."
	var parents:Array[String]=[];var grandparents:Array[String]=[];var siblings:Array[String]=[];var offspring:Array[String]=[]
	for parent_id in record.parents:parents.append(str(state.creature(str(parent_id)).get("display_name",parent_id)))
	for relative_id in record.grandparents:grandparents.append(str(state.creature(str(relative_id)).get("display_name",relative_id)))
	for relative_id in record.siblings:siblings.append(str(state.creature(str(relative_id)).get("display_name",relative_id)))
	for child_id in record.offspring:offspring.append(str(state.creature(str(child_id)).get("display_name",child_id)))
	return "ID %s · generation %d\nParents: %s\nGrandparents: %s\nSiblings: %s\nOffspring: %s"%[id,int(record.generation),_list_or_none(parents),_list_or_none(grandparents),_list_or_none(siblings),_list_or_none(offspring)]

func _list_or_none(values:Array[String])->String:return ", ".join(PackedStringArray(values)) if not values.is_empty() else "None recorded"

func _process(delta:float)->void:
	super._process(delta)
	if not nursery_view or not is_instance_valid(modal) or not modal.visible:return
	nursery_refresh-=delta
	if nursery_refresh>0:return
	nursery_refresh=0.5
	var state:=adventure.fstate as NurseryState
	for row in egg_rows:
		if not row.has("timer") or not is_instance_valid(row.timer):continue
		var status:=state.egg_status(str(row.egg_id))
		if bool(status.ready)!=bool(row.ready):open_nursery();return
		row.timer.text="READY TO HATCH" if status.ready else "%s remaining"%_duration_text(int(status.remaining_ms))
