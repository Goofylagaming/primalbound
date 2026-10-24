class_name MagicHUD
extends RangedHUD

func setup(world:Node)->void:
 super.setup(world)
 reset_confirm.title="Start a new M17 expedition?"
 reset_confirm.dialog_text="Reset M17 Magic progress? M16 stays unchanged and the previous valid M17 checkpoint is backed up."
 import_confirm.title="Import M16 progress?"
 import_confirm.dialog_text="Replace M17 with a copy of M16? Melee, Ranged, settlements and campaign progress carry forward. M16 remains untouched. Starter caster gear is added."
 for c in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(c.callable)
 import_confirm.confirmed.connect(func():get_tree().paused=false;pause_panel.hide();adventure.import_m16())
 for b in pause_panel.find_children("*","Button",true,false):
  if b.text=="Import M15 progress...":b.text="Import M16 progress..."
 for l in root_control.find_children("*","Label",true,false):
  if l.text=="PRIMALBOUND / M16":l.text="PRIMALBOUND / M17"
 set_status("M17 / Aetherbound. Equip a Wand or Staff, press M for Spellbook, cast slots with 1-4.")

func _refresh_gear()->void:
 super._refresh_gear()
 if not is_instance_valid(adventure) or not adventure.fstate is MagicState or not is_instance_valid(gear_panel) or not is_instance_valid(preview_stats) or not gear_panel.visible:return
 var s:=adventure.fstate as MagicState
 preview_stats.text+="\nMagic Lv.%d / Aether %d/%d / Ward %d\nSpell power x%.2f / Regen %.1f/s"%[s.magic_level(),int(s.aether),int(s.max_aether()),int(s.ward_points),s.magic_power(),s.aether_regen()]

func _item_selected()->void:
 super._item_selected()
 var d:=GearCatalog.item(selected_id())
 if d.get("class","")=="magic":
  item_details.text+="\nMagic / +%d Aether / +%.1f regen / spell power %.2f"%[int(d.get("aether_bonus",0)),float(d.get("regen_bonus",0)),float(d.get("spell_power",0))]

func open_upgrades()->void:
 super.open_upgrades()
 var row:=HBoxContainer.new();modal_content.add_child(row);modal_content.move_child(row,1)
 _button(row,"Magic gear",open_magic_supply)
 _button(row,"Spellbook [M]",open_spellbook)

func open_magic_supply()->void:
 var body:=_service_title("AETHER OUTFITTER / TEN-TIER CASTER GEAR")
 var s:=adventure.fstate as MagicState
 _label(body,"Crafting uses local village stock first, then your pack. High tiers also use local Arcanist components. Wands/sceptres/rods can use a focus; staves and warstaves are two-handed.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 if s is WorkshopState:_add_order_batch_selector(body)
 var recipe:=MagicCatalog.arcanist_recipe(s.active_map_id())
 var components:=s.arcane_components()
 _label(body,"ARCANIST WORKSHOP / %d/%d workers / produces %s every 60 active seconds\nStored: Aetherglass %d / Ember Resin %d / Storm Core %d / Rift Dust %d"%[s.arcanists().size(),s.arcanist_slots(),recipe.output,int(components.get("Aetherglass",0)),int(components.get("Ember Resin",0)),int(components.get("Storm Core",0)),int(components.get("Rift Dust",0))],13,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 if adventure.village_near():
  for id in SettlementCatalog.PEOPLE:
   if not s.villagers.has(id):continue
   var row_worker:=HBoxContainer.new();body.add_child(row_worker);_label(row_worker,id,13).custom_minimum_size.x=110
   if s.arcanists().has(id):_button(row_worker,"Release Arcanist",_arcane_toggle.bind(id,false))
   else:
    var assign:=_button(row_worker,"Assign Arcanist",_arcane_toggle.bind(id,true));assign.disabled=s.arcanists().size()>=s.arcanist_slots()
 else:_label(body,"Approach the local Homestead Board to change Arcanist assignments.",12)
 for t in range(1,11):
  if s.frontier<=t*1000:continue
  _label(body,"TIER %d / %s"%[t,MagicCatalog.TIER_NAMES[t-1]],18,PrimalPalette.AMBER)
  for id in MagicCatalog.ids(t):
   var d:=GearCatalog.item(id)
   _label(body,"%s / %s"%[d.name,MagicCatalog.MAIN_FAMILIES[d.kind].name if MagicCatalog.MAIN_FAMILIES.has(d.kind) else ("Focus" if MagicCatalog.OFF_FAMILIES.has(d.kind) else "Caster armour")],13)
   var row:=HBoxContainer.new();body.add_child(row)
   _button(row,"Craft / "+GearCatalog.cost_text(id),func():
    if s is WorkshopState:_queue_recipe("gear",id,open_magic_supply)
    else:_act("craft",id);open_magic_supply())
   _button(row,"Buy %dc"%int(d.price),func():_act("buy",id);open_magic_supply())
 _button(body,"Back",open_upgrades)

func open_spellbook()->void:
 var body:=_service_title("SPELLBOOK / FOUR ACTIVE SLOTS")
 var s:=adventure.fstate as MagicState
 _label(body,"Aether %d/%d / Magic Lv.%d. Press 1-4 to cast equipped slots. Slot 1 is also your click-to-attack spell."%[int(s.aether),int(s.max_aether()),s.magic_level()],13,PrimalPalette.AMBER_PALE)
 for slot in range(4):
  var id:=s.active_spell(slot);var d:=MagicCatalog.spell(id)
  _label(body,"SLOT %d / %s / %s / Mastery %d"%[slot+1,d.name,d.school,s.mastery_rank(id)],15,MagicCatalog.school_color(d.school))
 for t in range(1,11):
  if s.frontier<=(t-1)*1000:continue
  _label(body,"TIER %d"%t,17,PrimalPalette.AMBER)
  for id in MagicCatalog.spell_ids(t):
   var d:=MagicCatalog.spell(id)
   _label(body,"%s / %s / %s / %.0f Aether / %.1fs"%[d.name,d.school,d.type,s.spell_cost(id),d.cooldown],13)
   var row:=HBoxContainer.new();body.add_child(row)
   for slot in range(4):_button(row,"Slot %d"%(slot+1),_assign_spell.bind(slot,id))
 _button(body,"Close",func():modal.hide())

func _assign_spell(slot:int,id:String)->void:
 var s:=adventure.fstate as MagicState
 if s.equip_spell(slot,id):set_status("Spell slot %d set to %s."%[slot+1,MagicCatalog.spell(id).name])
 open_spellbook()

func refresh()->void:
 super.refresh()
 if not is_instance_valid(adventure) or not adventure.fstate is MagicState:return
 var s:=adventure.fstate as MagicState
 if s.combat_class()=="magic" and is_instance_valid(guard_text):
  guard_text.visible=not adventure.is_riding()
  health_text.get_parent().get_parent().offset_bottom=156
  guard_text.text="MAGIC / AETHER %d/%d / LV.%d / WARD %d"%[int(s.aether),int(s.max_aether()),s.magic_level(),int(s.ward_points)]

func _unhandled_input(event:InputEvent)->void:
 if event is InputEventKey and event.pressed and not event.echo:
  var code:int=event.physical_keycode if event.physical_keycode!=0 else event.keycode
  if code==KEY_M and not get_tree().paused:
   open_spellbook();get_viewport().set_input_as_handled();return
 super._unhandled_input(event)


func _arcane_toggle(id:String,enabled:bool)->void:
 var s:=adventure.fstate as MagicState
 s.assign_arcanist(id,enabled)
 set_status(s.last_result)
 open_magic_supply()
