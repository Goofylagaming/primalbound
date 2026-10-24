class_name ProfessionHUD
extends TrainingHUD

func setup(world:Node)->void:
	super.setup(world)
	for label in root_control.find_children("*","Label",true,false):
		if label.text=="PRIMALBOUND / M27":label.text="PRIMALBOUND / M28"
	reset_confirm.title="Begin a new M28 expedition?"
	reset_confirm.dialog_text="Start a fresh M28 profile? Your earlier saves remain unchanged; the previous M28 checkpoint is backed up."
	import_confirm.title="M27 progress is imported automatically"
	import_confirm.dialog_text="A valid M27 or earlier profile is copied into the separate schema-280 save. Source saves remain unchanged."
	set_status("M28 / World Professions. Build personal mastery through successful gathering and collected Workbench orders.")
	_button(pause_menu,"PROFESSIONS & MASTERY",open_professions)

func open_professions()->void:
	if not adventure.fstate is ProfessionState:return
	var state:=adventure.fstate as ProfessionState
	var body:=_service_title("WORLD PROFESSIONS / MASTERY")
	_label(body,"Profession levels keep their existing XP and curve, now capped at Lv.50. Combat remains an explorer skill; only field and crafting professions gain mastery.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	for skill in ProfessionCatalog.SKILLS:
		var row:=HBoxContainer.new();body.add_child(row)
		var level_text:="Lv.%d / %d XP"%[state.level(skill),int(state.xp.get(skill,0))]
		if ProfessionCatalog.PROFESSION_SKILLS.has(skill):
			var actions:=state.action_count(skill);var rank:=state.mastery_rank(skill)
			var threshold:int=ProfessionCatalog.MASTERY_THRESHOLDS[rank] if rank<ProfessionCatalog.MASTERY_THRESHOLDS.size() else -1
			var next_text:="MAX MASTERY" if threshold<0 else "%d / %d actions"%[actions,threshold]
			var bonus:=state.mastery_bonus_percent(skill)
			var effect:="production" if skill=="Crafting" else "gather yield"
			_label(row,"%s  %s · %s %d%% · %s"%[skill,level_text,ProfessionCatalog.mastery_name(rank),bonus,next_text],12,PrimalPalette.AMBER_PALE)
			row.tooltip_text="Mastery grants +%d%% %s at %s."%[bonus,effect,ProfessionCatalog.mastery_name(rank)]
		else:
			_label(row,"%s  %s · explorer combat"%[skill,level_text],12,PrimalPalette.AMBER_PALE)
	_label(body,"FIELD SITES / higher skill opens richer physical gathering sites",13,PrimalPalette.AMBER)
	for id in ProfessionCatalog.SITE_KEYS:
		var site:=ProfessionCatalog.site(id)
		_label(body,"%s · %s Lv.%d · %s"%[str(site.name),str(site.skill),int(site.required),str(WorldResourceCatalog.definition(str(site.resource)).inventory_item)],11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_label(body,"Only successful gathers and collected Workshop output count as personal mastery. Homestead workers add stock, never personal actions. Mastery uses fractional carry so small jobs retain their bonus over time.",11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	_button(body,"CLOSE",func():modal.hide())

