class_name GearHUD
extends ExpeditionHUD
var gear_panel: PanelContainer
var preview: GearPreview
var equipment_buttons: Dictionary = {}
var item_list: ItemList
var displayed_ids: Array[String] = []
var item_details: Label
var gear_summary: Label
var preview_stats: Label
var guard_text: Label
var guard_bar: ProgressBar
var equip_button: Button
var sell_button: Button
var salvage_button: Button
var mail_button: Button
var salvage_confirm: ConfirmationDialog
var pending_salvage := ""
var last_gear_signature := ""
var slot_filter: OptionButton

func setup(world: Node) -> void:
	super.setup(world)
	for node in root_control.find_children("*","Label",true,false):
		if node.text=="M6 / THE TEN EXPEDITIONS": node.text="M7 / THE FIELD ARMOURY"
	reset_confirm.title="Start a new M7 expedition?"
	reset_confirm.dialog_text="Reset M7 only? Previous valid M7 progress is backed up. M6 and browser-game saves remain untouched."
	import_confirm.title="Import your M6 expedition?"
	import_confirm.dialog_text="Replace M7 with a copy of M6? The M6 file is not changed. The previous valid M7 checkpoint is backed up. Your paid spear and armour ranks become matching visible equipment."
	for connection in import_confirm.confirmed.get_connections(): import_confirm.confirmed.disconnect(connection.callable)
	import_confirm.confirmed.connect(func():
		get_tree().paused=false;pause_panel.hide();adventure.import_m6()
	)
	for button in pause_panel.find_children("*","Button",true,false):
		if button.text=="Import M5 progress...": button.text="Import M6 progress..."
	target_text.text="%s: gear / %s: guard" % [M31Controls.key_label("gear"),M31Controls.key_label("guard")]
	var footer: Node=target_text.get_parent()
	var open:=_button(footer,"GEAR [%s]" % M31Controls.key_label("gear"),toggle_gear)
	footer.move_child(open,0)
	guard_text=_label(health_text.get_parent(),"",12,PrimalPalette.AMBER_PALE)
	guard_bar=ProgressBar.new();guard_bar.custom_minimum_size=Vector2(284,8);guard_bar.show_percentage=false
	guard_bar.add_theme_stylebox_override("fill",_style(Color("c9a755")))
	health_text.get_parent().add_child(guard_bar)
	_build_equipment()
	salvage_confirm=ConfirmationDialog.new()
	salvage_confirm.title="Salvage one item?"
	root_control.add_child(salvage_confirm)
	salvage_confirm.confirmed.connect(func(): _act("salvage",pending_salvage);pending_salvage="")
	set_status("Press %s for visible equipment. Hold %s to guard with a shield. Outfitter: craft and buy gear." % [M31Controls.key_label("gear"),M31Controls.key_label("guard")])
	refresh()

func _build_equipment() -> void:
	gear_panel=_center_panel(Vector2(1180,650));gear_panel.hide()
	var col:=_column(gear_panel)
	var top:=HBoxContainer.new();col.add_child(top)
	_label(top,"THE FIELD ARMOURY",23,PrimalPalette.AMBER).size_flags_horizontal=Control.SIZE_EXPAND_FILL
	_button(top,"Close [%s / Esc]" % M31Controls.key_label("gear"),func(): gear_panel.hide())
	gear_summary=_label(col,"",13)
	var row:=HBoxContainer.new();row.add_theme_constant_override("separation",14);col.add_child(row)
	var left:=VBoxContainer.new();left.custom_minimum_size=Vector2(300,485);row.add_child(left)
	preview=GearPreview.new();left.add_child(preview)
	_label(left,"Drag the explorer to rotate",12,PrimalPalette.AMBER_PALE)
	preview_stats=_label(left,"",14);preview_stats.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	preview_stats.custom_minimum_size.x=295
	var slots:=VBoxContainer.new();slots.custom_minimum_size=Vector2(275,485);row.add_child(slots)
	_label(slots,"WORN EQUIPMENT",16,PrimalPalette.AMBER)
	_label(slots,"Click a slot to unequip.",12)
	for slot in GearCatalog.SLOTS:
		var button:=_button(slots,"",_act.bind("unequip",slot))
		button.custom_minimum_size=Vector2(275,52)
		button.add_theme_font_size_override("font_size",13)
		equipment_buttons[slot]=button
	var right:=VBoxContainer.new();right.custom_minimum_size=Vector2(520,485);row.add_child(right)
	var heading:=HBoxContainer.new();right.add_child(heading)
	_label(heading,"GEAR BAG",16,PrimalPalette.AMBER).size_flags_horizontal=Control.SIZE_EXPAND_FILL
	slot_filter=OptionButton.new();slot_filter.add_item("All equipment")
	for slot in GearCatalog.SLOTS: slot_filter.add_item(GearCatalog.slot_name(slot))
	slot_filter.item_selected.connect(func(_i): last_gear_signature="";_refresh_gear())
	heading.add_child(slot_filter)
	item_list=ItemList.new();item_list.custom_minimum_size=Vector2(510,210);item_list.allow_reselect=true
	item_list.item_selected.connect(func(_i): _item_selected())
	right.add_child(item_list)
	item_details=_label(right,"",14);item_details.custom_minimum_size=Vector2(510,150);item_details.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	var actions:=HBoxContainer.new();right.add_child(actions)
	equip_button=_button(actions,"Equip",func(): _act("equip",selected_id()))
	sell_button=_button(actions,"Sell",func(): _act("sell",selected_id()))
	salvage_button=_button(actions,"Salvage...",_confirm_salvage)
	mail_button=_button(right,"Collect stored rewards",func(): _act("mail",""))
	var note:=_label(col,"Spear: two hands, longer reach. Sword + shield: shorter reach, directional guard. Worn items cannot be destroyed. Sell at merchants; craft at outfitters.",12)
	note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART

func toggle_gear() -> void:
	if gear_panel.visible: gear_panel.hide();return
	if not adventure.can_change_gear(): set_status("Leave combat and close the pause menu before changing equipment.");return
	adventure.player.cancel_action();modal.hide();atlas_panel.hide()
	gear_panel.show();_refresh_gear()

func selected_id() -> String:
	var selected:=item_list.get_selected_items()
	return displayed_ids[selected[0]] if selected.size()>0 and selected[0]<displayed_ids.size() else ""

func _refresh_gear() -> void:
	if not is_instance_valid(gear_panel) or not gear_panel.visible: return
	var s:=adventure.fstate as GearState
	gear_summary.text="%d COINS   /   GEAR %d / %d (includes worn items)   /   STORED REWARDS %d" % [s.coins,s.gear_used(),GearCatalog.BAG_CAPACITY,s.mail_used()]
	var signature:=JSON.stringify([s.gear,s.loadout,slot_filter.selected])
	if signature!=last_gear_signature:
		last_gear_signature=signature
		var previous:=selected_id()
		item_list.clear();displayed_ids.clear()
		for id in GearCatalog.arsenal_ids():
			if s.owned(id)<1: continue
			var data:=GearCatalog.item(id)
			if slot_filter.selected>0 and data.slot!=GearCatalog.SLOTS[slot_filter.selected-1]: continue
			displayed_ids.append(id)
			item_list.add_item("%s  x%d%s" % [data.name,s.owned(id),"  [WORN]" if s.worn(id) else ""])
		if not displayed_ids.is_empty(): item_list.select(maxi(0,displayed_ids.find(previous)))
		preview.show_loadout(s.loadout)
	for slot in GearCatalog.SLOTS:
		var data:=GearCatalog.item(str(s.loadout[slot]))
		equipment_buttons[slot].text=GearCatalog.slot_name(slot).to_upper()+"\n"+(str(data.name) if not data.is_empty() else "Empty")
		equipment_buttons[slot].disabled=data.is_empty() or not adventure.can_change_gear()
	var main:=s.main_item()
	preview_stats.text="%.1f DAMAGE / %.2fs ATTACK\n%.2fm REACH / %.0f%% ARMOUR\n%.0f%% FRONTAL BLOCK\nEarned-tier power x%.2f (applied once)" % [s.attack_damage(),float(main.get("interval",0.8)),float(main.get("reach",1.9)),s.armour_reduction()*100,s.shield_block()*100,s.power_scale()]
	mail_button.text="Collect stored rewards (%d waiting)" % s.mail_used()
	mail_button.disabled=s.mail_used()==0 or s.gear_used()>=60 or not adventure.can_change_gear()
	_item_selected()

func _item_selected() -> void:
	var s:=adventure.fstate as GearState
	var id:=selected_id();var data:=GearCatalog.item(id)
	if data.is_empty():
		item_details.text="Choose an item to inspect its stats."
		equip_button.disabled=true;sell_button.disabled=true;salvage_button.disabled=true
		return
	var current:=GearCatalog.item(str(s.loadout[data.slot]))
	var text: String=data.name+"\n"
	if data.slot=="main":
		text+="Base %.0f damage (%+.0f) / %.2fs / %.2fm reach\n" % [data.damage,float(data.damage)-float(current.get("damage",4)),data.interval,data.reach]
	elif data.slot=="off": text+="Frontal guard %.0f%% (%+.0f percentage points)\n" % [float(data.block)*100,(float(data.block)-float(current.get("block",0)))*100]
	else: text+="Armour %.1f%% (%+.1f percentage points)\n" % [float(data.armour)*100,(float(data.armour)-float(current.get("armour",0)))*100]
	text+="Two-handed: removes shield from worn slot.\n" if data.two_handed else ""
	text+="Sell: %d coins at merchant.\nSalvage: %d %s.\n%s" % [data.sell,data.salvage_count,data.salvage_item,"Worn copy protected; spare copies may be sold or salvaged." if s.worn(id) else "Not equipped. Comparisons are against your worn slot."]
	item_details.text=text
	var mutable: bool=adventure.can_change_gear()
	equip_button.disabled=not mutable or s.worn(id) or (data.slot=="off" and bool(s.main_item().get("two_handed",false)))
	var protected:=s.worn(id) and s.owned(id)<=1
	sell_button.disabled=not mutable or protected or not adventure.service_near("merchant")
	salvage_button.disabled=not mutable or protected
	sell_button.text="Sell %dc" % int(data.sell)

func _act(action: String,id: String) -> void:
	var result: String=adventure.gear_action(action,id)
	set_status(result);_refresh_gear()

func _confirm_salvage() -> void:
	var id:=selected_id();var data:=GearCatalog.item(id)
	if data.is_empty(): return
	pending_salvage=id
	salvage_confirm.dialog_text="Break down one %s into %d %s? This removes the unworn item permanently." % [data.name,data.salvage_count,data.salvage_item]
	salvage_confirm.popup_centered()

func refresh() -> void:
	super.refresh()
	if not is_instance_valid(adventure) or not adventure.fstate is GearState or not is_instance_valid(adventure.player): return
	var s:=adventure.fstate as GearState
	inventory_text.text=inventory_text.text.get_slice("\n\nSpear:",0)+"\n\nEquipment [%s]\nGear %d/60 / %.1f damage\nArmour %.0f%% / Guard %.0f%%" % [M31Controls.key_label("gear"),s.gear_used(),s.attack_damage(),s.armour_reduction()*100,s.shield_block()*100]
	if is_instance_valid(guard_text):
		guard_text.text="GUARD %d / 100 %s" % [int(adventure.player.guard),"BROKEN" if adventure.player.guard_broken>0 else ("/ HOLD %s" % M31Controls.key_label("guard") if s.shield_block()>0 else "/ NO SHIELD")]
		guard_bar.value=adventure.player.guard
	_refresh_gear()

func open_upgrades() -> void:
	var body:=_service_title("OUTFITTER / FORGE & EQUIPMENT")
	var s:=adventure.fstate as GearState
	_label(body,"Scout: starter / Boneguard: stage 10 / Iron Warden: stage 50",13)
	_button(body,"Upgrade material pack",func(): adventure.upgrade("pack");open_upgrades())
	_button(body,"Craft Field Dressing / 2 fibre + 1 wood",func(): adventure.craft_at_bench("dressing"))
	for id in GearCatalog.arsenal_ids():
		var data:=GearCatalog.item(id)
		_label(body,data.name,16,PrimalPalette.AMBER_PALE)
		var cost:=_label(body,GearCatalog.cost_text(id),12)
		cost.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;cost.custom_minimum_size.x=565
		var row:=HBoxContainer.new();body.add_child(row)
		var craft:=_button(row,"Craft",func(): _act("craft",id);open_upgrades())
		var buy:=_button(row,"Buy %dc" % int(data.price),func(): _act("buy",id);open_upgrades())
		craft.disabled=s.frontier<=int(data.required)
		buy.disabled=craft.disabled
	_button(body,"Open equipment [%s]" % M31Controls.key_label("gear"),func(): modal.hide();toggle_gear())

func open_merchant() -> void:
	super.open_merchant()
	var button:=_button(modal_content,"Sell unworn equipment...",func(): modal.hide();toggle_gear())
	modal_content.move_child(button,1)

func toggle_pause() -> void:
	adventure.player.set_guard(false)
	if is_instance_valid(gear_panel) and gear_panel.visible: gear_panel.hide();return
	super.toggle_pause()

func toggle_atlas(local: bool=false) -> void:
	if is_instance_valid(gear_panel): gear_panel.hide()
	super.toggle_atlas(local)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and M31Controls.matches_event(event,"gear"):
		toggle_gear();get_viewport().set_input_as_handled();return
	super._unhandled_input(event)
