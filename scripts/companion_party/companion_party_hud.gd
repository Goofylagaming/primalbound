class_name CompanionPartyHUD
extends MissionLodgeHUD

var party_view:=false
var selected_party:Array=[]
var selected_gear_creature:=""
var selected_gear_uid:=""
var selected_craft_tier:=1
var preset_name:="Trail Team"
var party_notice:=""

func setup(world:Node)->void:
	super.setup(world)
	reset_confirm.title="Start a new M22 expedition?"
	reset_confirm.dialog_text="Reset M22 progress? Your M21 and earlier saves remain unchanged. The previous M22 save is backed up."
	import_confirm.title="Import M21 progress?"
	import_confirm.dialog_text="Copy verified M21 progress into a separate M22 save. The M21 source remains unchanged."
	for button in pause_panel.find_children("*","Button",true,false):
		if button.text.find("Import M20.2")>=0:button.text="Import M21 progress..."
	for label in root_control.find_children("*","Label",true,false):
		if label.text=="PRIMALBOUND / M21":label.text="PRIMALBOUND / M22"
	set_status("M22 / Sanctuary party. Visit the Companion Armoury beside Mosswatch Sanctuary to form your team and craft gear.")

func _service_title(title:String)->VBoxContainer:
	party_view=false
	return super._service_title(title)

func mission_summary()->String:
	var s:=adventure.fstate as CompanionPartyState
	var text:="\nSANCTUARY PARTY / %d of 3 active\n"%s.active_party.size()
	for i in s.active_party.size():
		var record:=s.creature(str(s.active_party[i]))
		text+="%d. %s / %d%% growth / %d of %d HP\n"%[i+1,record.get("display_name","Unknown"),int(record.get("growth",0)),int(record.get("health",0)),int(record.get("max_health",0))]
	return text+super.mission_summary()

func open_sanctuary()->void:
	open_companion_party()

func open_route(group:int)->void:
	var stage:int=adventure.next_at_camp(group)
	var body:=_service_title(ExpeditionCatalog.route_name(adventure.region,group))
	if not lodge_notice.is_empty():_label(body,lodge_notice,13,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	if stage<1:
		_label(body,"Survey route. Complete earlier campaign encounters first.",15)
		_button(body,"Go to campaign town",func():modal.hide();go_to_campaign())
		return
	var info:=ExpeditionCatalog.encounter(stage)
	_label(body,"Tier %d / Stage %d / %s"%[info.tier,stage,info.name],17)
	_label(body,"%.0f HP / %d first-clear coins"%[info.hp,info.coins],16)
	_label(body,"Guardian: move out of its orange stomp ring." if info.boss else "Click to attack; your active party assists.",14)
	_button(body,"Begin encounter",func():adventure.begin_stage(group);modal.hide())
	var state:=adventure.fstate as CompanionPartyState
	var first:=ExpeditionCatalog.first_stage(adventure.tier,adventure.region)+group*10
	var repeat_stage:=mini(state.frontier-1,first+9)
	if repeat_stage>=first:
		_label(body,"REPEAT CLEARED STAGE %d / %d stamina ready / 1 stamina per run"%[repeat_stage,state.stamina_value()],13,PrimalPalette.AMBER_PALE)
		_label(body,"World repeats award the normal reduced replay coins. Stamina restores 1 every 5 minutes.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		for runs in CompanionPartyState.STAMINA_SWEEPS:
			var quote:=state.stage_sweep_quote(repeat_stage,int(runs))
			var label:="Begin encounter ×%d / %d stamina / %d coins"%[runs,runs,int(quote.get("coins_per_run",0))*runs]
			var button:=_button(body,label,Callable(self,"_run_stage_sweep").bind(group,repeat_stage,int(runs),str(quote.get("token",""))))
			button.disabled=not quote.ok or not adventure.stage_sweep_available(group)

func _run_stage_sweep(group:int,stage:int,runs:int,token:String)->void:
	var result:Dictionary=adventure.begin_stage_sweep(group,stage,runs,token)
	if result.ok:modal.hide()
	else:
		lodge_notice=str(result.reason);open_route(group)

func open_companion_party()->void:
	if not adventure.armoury_available():
		var unavailable:=_service_title("SANCTUARY / PARTY & ARMOURY")
		_label(unavailable,"Visit the Companion Armoury beside Mosswatch Sanctuary outside combat to manage your party and gear.",14).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		return
	var body:=_service_title("SANCTUARY / PARTY & ARMOURY")
	party_view=true
	var state:=adventure.fstate as CompanionPartyState
	if selected_party.is_empty():selected_party=state.active_party.duplicate()
	if selected_gear_creature.is_empty() and not state.active_party.is_empty():selected_gear_creature=str(state.active_party[0])
	_label(body,"ACTIVE PARTY / Lead, rear-left, rear-right",15)
	_label(body,"Growth scales attack and health. Downed companions recover at the Sanctuary or a Resting Fire. Need a reserve for Bones missions? Uncheck a companion and press APPLY TEAM; off-team companions can be sent from the Expedition Lodge.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	if not party_notice.is_empty():_label(body,party_notice,13,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var rest:=_button(body,"REST PARTY / BEGIN 60-SECOND RECOVERY",func():
		if adventure.start_party_recovery():party_notice="Party recovery began. Check again in 60 seconds."
		else:party_notice="The party has no recovery to start."
		open_companion_party())
	rest.disabled=not adventure.can_recover_party() or not adventure.party_needs_recovery()
	var columns:=HBoxContainer.new();columns.add_theme_constant_override("separation",16);body.add_child(columns)
	var roster:=VBoxContainer.new();roster.name="CompanionRoster";roster.custom_minimum_size.x=230;columns.add_child(roster)
	var loadout:=VBoxContainer.new();loadout.size_flags_horizontal=Control.SIZE_EXPAND_FILL;columns.add_child(loadout)
	_label(roster,"ROSTER / choose up to 3",14)
	for id in state.owned_creature_ids():
		var record:Dictionary=state.creature(str(id));var reason:=state.availability_reason(str(id),"party")
		var check:=CheckBox.new();check.set_meta("creature_id",str(id));check.text="%s · %d%% growth · %d/%d HP"%[record.display_name,int(record.growth),int(record.health),int(record.max_health)]
		check.button_pressed=id in selected_party;check.disabled=not reason.is_empty() and not check.button_pressed;roster.add_child(check)
		check.toggled.connect(func(on:bool):
			if on and selected_party.size()<3 and not id in selected_party:selected_party.append(id)
			elif not on:selected_party.erase(id)
			party_notice="Choose a team, then Apply Team to commit it.";open_companion_party())
		if not reason.is_empty():
			var reason_label:=_label(roster,reason,10);reason_label.set_meta("creature_id",str(id));reason_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var quote:=state.party_quote(selected_party)
	var apply:=_button(roster,"APPLY TEAM",func():
		if state.apply_party(selected_party,quote.get("token","")):
			adventure.apply_party_runtime();adventure.save_progress(false);party_notice="Party formation applied.";open_companion_party()
		else:party_notice=state.last_result;open_companion_party())
	apply.disabled=not quote.ok
	if not quote.ok:_label(roster,str(quote.reason),11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var preset_row:=HBoxContainer.new();roster.add_child(preset_row)
	var name_field:=LineEdit.new();name_field.placeholder_text="Preset name";name_field.text=preset_name;preset_row.add_child(name_field)
	for slot in CompanionPartyState.MAX_PRESETS:
		var save_preset:=_button(roster,"SAVE PRESET %d"%[slot+1],func():
			preset_name=name_field.text
			if state.save_preset(slot,preset_name,selected_party):party_notice=state.last_result
			else:party_notice=state.last_result
			adventure.save_progress(false);open_companion_party())
		save_preset.disabled=not quote.ok
	for i in state.party_presets.size():
		var preset:Variant=state.party_presets[i]
		if not preset is Dictionary or not preset.has("members"):continue
		var button:=_button(roster,"APPLY %s"%str(preset.name),func():
			var preset_quote:=state.party_quote(preset.members)
			if not preset_quote.ok:party_notice=str(preset_quote.reason)
			elif state.apply_preset(int(preset.slot),preset_quote.token):selected_party=state.active_party.duplicate();adventure.apply_party_runtime();adventure.save_progress(false);party_notice="Party preset applied."
			else:party_notice=state.last_result
			open_companion_party())
		button.set_meta("party_preset_slot",int(preset.slot))
		button.disabled=not state.party_quote(preset.members).ok
	_label(loadout,"COMPANION ARMOURY / 120-item capacity",14)
	_label(loadout,"Gear stays with its owner. Auto-equip only uses free items and never takes equipment from another companion.",11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var owner:=OptionButton.new();loadout.add_child(owner)
	var selected_index:=0
	for id in state.owned_creature_ids():
		owner.add_item(str(state.creature(str(id)).display_name),owner.item_count)
		if str(id)==selected_gear_creature:selected_index=owner.item_count-1
	owner.select(selected_index)
	owner.item_selected.connect(func(index:int):selected_gear_creature=str(state.owned_creature_ids()[index]);open_companion_party())
	var gear_owner:=selected_gear_creature if state.creatures.has(selected_gear_creature) else str(state.active_party[0])
	for slot in CompanionGearCatalog.SLOTS:
		var uid:=str(state.creatures[gear_owner].equipment.get(slot,""));var item:=state.gear_item(uid)
		_label(loadout,"%s: %s"%[CompanionGearCatalog.SLOT_LABELS[slot],str(CompanionGearCatalog.template(str(item.get("template_id",""))).get("name","Empty"))],12)
	var auto_button:=_button(loadout,"AUTO-EQUIP BEST",func():
		var result:=state.auto_equip_companion(gear_owner);party_notice=str(result.reason)
		if result.ok:adventure.apply_party_runtime();adventure.save_progress(false)
		open_companion_party())
	auto_button.disabled=state.best_companion_loadout(gear_owner).is_empty()
	_label(loadout,"CRAFT / choose a campaign tier",13)
	var tier_row:=HBoxContainer.new();loadout.add_child(tier_row)
	var tier_picker:=OptionButton.new();tier_picker.name="GearTierCategory";tier_picker.custom_minimum_size.x=250;tier_row.add_child(tier_picker)
	for tier in range(1,11):
		var tier_state:="UNLOCKED" if state.tier_unlocked(tier) else "LOCKED"
		tier_picker.add_item("TIER %d · %s · %s"%[tier,CompanionGearCatalog.TIERS[tier-1].to_upper(),tier_state])
	selected_craft_tier=clampi(selected_craft_tier,1,10)
	tier_picker.select(selected_craft_tier-1)
	tier_picker.item_selected.connect(_select_craft_tier)
	var tier:=selected_craft_tier
	if not state.tier_unlocked(tier):
		_label(loadout,"LOCKED / clear campaign Tier %d to unlock its companion gear."%tier,11,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	else:
		var row:=HBoxContainer.new();loadout.add_child(row)
		for slot in CompanionGearCatalog.SLOTS:
			var template:=CompanionGearCatalog.template(CompanionGearCatalog.template_id(slot,tier))
			var button:=_button(row,"%s · %dc"%[CompanionGearCatalog.SLOT_LABELS[slot],int(template.coins)],func():
				var result:=state.craft_companion_gear(str(template.id));party_notice=str(result.reason)
				if result.ok:adventure.save_progress(false)
				open_companion_party())
			button.disabled=state.gear_used()>=state.gear_capacity() or state.coins<int(template.coins)
	_label(loadout,"CRAFTED GEAR / click item to equip · lock protects equipped items",12)
	var items:=ItemList.new();items.custom_minimum_size=Vector2(400,100);items.allow_reselect=true;loadout.add_child(items)
	var gear_uids:Array=state.companion_gear.items.keys();gear_uids.sort()
	for uid in gear_uids:
		var item:Dictionary=state.gear_item(str(uid));var data:=CompanionGearCatalog.template(str(item.template_id))
		items.add_item("%s · %s%s"%[str(uid),str(data.name)," · LOCKED" if item.locked else ""])
		items.set_item_metadata(items.item_count-1,str(uid))
	items.item_selected.connect(func(index:int):selected_gear_uid=str(items.get_item_metadata(index)))
	var gear_actions:=HBoxContainer.new();loadout.add_child(gear_actions)
	_button(gear_actions,"EQUIP SELECTED",func():
		if selected_gear_uid.is_empty():party_notice="Select an item first."
		else:
			var result:=state.equip_companion(selected_gear_uid,gear_owner);party_notice=str(result.reason)
			if result.ok:adventure.apply_party_runtime();adventure.save_progress(false)
		open_companion_party())
	_button(gear_actions,"LOCK / UNLOCK",func():
		if selected_gear_uid.is_empty():party_notice="Select an item first."
		else:
			var item:=state.gear_item(selected_gear_uid);var ok:=state.set_gear_lock(selected_gear_uid,not bool(item.get("locked",false)))
			party_notice=state.last_result;if ok:adventure.save_progress(false)
		open_companion_party())
	_button(gear_actions,"UNEQUIP",func():
		if selected_gear_uid.is_empty():party_notice="Select an item first."
		else:
			var item:=state.gear_item(selected_gear_uid);var template:=CompanionGearCatalog.template(str(item.get("template_id","")))
			var result:=state.unequip_companion(str(template.get("slot","")),gear_owner);party_notice=str(result.reason)
			if result.ok:adventure.apply_party_runtime();adventure.save_progress(false)
		open_companion_party())

func _select_craft_tier(index:int)->void:
	selected_craft_tier=clampi(index+1,1,10)
	open_companion_party()

func _process(delta:float)->void:
	super._process(delta)
	if not party_view or not is_instance_valid(modal) or not modal.visible:return
