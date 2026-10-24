class_name RangedHUD
extends FrontierStrongholdHUD
var selected_order_count:=1

func _order_batch_values()->Array[int]:
 var state:=adventure.fstate as WorkshopState
 var capacity:=state.workshop_capacity()
 var values:Array[int]=[]
 for amount in [1,mini(5,capacity),capacity]:
  var n:=int(amount)
  if n>0 and not values.has(n):values.append(n)
 return values

func _add_order_batch_selector(parent:Node)->void:
 var state:=adventure.fstate as WorkshopState
 var free:=state.workshop_capacity()-state.workshop_jobs().size()
 var row:=HBoxContainer.new();parent.add_child(row)
 _label(row,"WORK ORDER BATCH / queue %d free of %d"%[maxi(0,free),state.workshop_capacity()],12,PrimalPalette.AMBER_PALE)
 var picker:=OptionButton.new();picker.name="WorkOrderBatch";row.add_child(picker)
 var values:=_order_batch_values()
 var selected_index:=0
 for i in range(values.size()):
  var amount:=values[i]
  picker.add_item("Craft %dx"%amount,amount)
  picker.set_item_disabled(i,amount>free)
  if amount==selected_order_count:selected_index=i
 if selected_index>=values.size() or values[selected_index]>free:
  selected_order_count=1
  selected_index=0
 picker.select(selected_index)
 picker.item_selected.connect(func(index:int):
  selected_order_count=picker.get_item_id(index)
 )

func _queue_recipe(kind:String,item:String,reopen:Callable)->void:
 adventure.workshop_queue(kind,item,selected_order_count)
 reopen.call()

func setup(world:Node)->void:
 super.setup(world)
 reset_confirm.title="Start a new M16 expedition?";reset_confirm.dialog_text="Reset M16 progress? M15 stays unchanged; the previous valid M16 checkpoint is backed up."
 import_confirm.title="Import M15 progress?";import_confirm.dialog_text="Replace M16 with a copy of M15? All settlement, melee, mount and campaign progress carries forward. M15 remains untouched. A starter Reedrunner and 90 Flight Shafts are added."
 for c in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(c.callable)
 import_confirm.confirmed.connect(func():get_tree().paused=false;pause_panel.hide();adventure.import_m15())
 for b in pause_panel.find_children("*","Button",true,false):
  if b.text=="Import M14 progress...":b.text="Import M15 progress..."
 for l in root_control.find_children("*","Label",true,false):
  if l.text=="PRIMALBOUND / M15":l.text="PRIMALBOUND / M16"
 set_status("M16 / Farshot Frontier. Press E to equip your Reedrunner. Matching ammunition is supplied at the Outfitter.")
func _refresh_gear()->void:
 super._refresh_gear()
 if not is_instance_valid(adventure) or not adventure.fstate is RangedState or not is_instance_valid(preview_stats) or not gear_panel.visible:return
 var s:=adventure.fstate as RangedState
 preview_stats.text+="\nClass: %s / Ranged Lv.%d (%d XP)\nAmmo: %d / Magic: future milestone"%[s.combat_class().capitalize(),s.ranged_level(),s.ranged_xp,s.ammo_count()]
func _item_selected()->void:
 super._item_selected()
 var d:=GearCatalog.item(selected_id())
 if d.get("class","")=="ranged":item_details.text+="\n%s / Ammo: %s\nProjectiles can miss moving targets and are blocked by cover."%[d.category,RangedCatalog.ammo_data(d.ammo).name]
func open_upgrades()->void:
 super.open_upgrades()
 for label in modal_content.find_children("*","Label",true,false):
  if label.text.begins_with("M15 arsenal:"):label.text="M16: 70 ranged weapons join the existing ten-tier melee arsenal. Ranged supply is available below."
 var row:=HBoxContainer.new();modal_content.add_child(row);modal_content.move_child(row,1)
 _button(row,"Ranged weapons & ammunition",open_ranged_supply)
func open_ranged_supply()->void:
 var body:=_service_title("RANGED OUTFITTER / TEN-TIER ARSENAL")
 var s:=adventure.fstate as RangedState
 _label(body,"One charge per released shot. Throws use matching charges; the launcher stays equipped. No automatic recovery. Crafting uses village stock first.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 if s is WorkshopState:_add_order_batch_selector(body)
 for t in range(1,11):
  if s.frontier<=t*1000:continue
  _label(body,"TIER %d / %s"%[t,GearCatalog.TIER_SET_NAMES[t-1]],18,PrimalPalette.AMBER)
  for id in RangedCatalog.ids(t):
   var d:=GearCatalog.item(id);_label(body,"%s / %s / %.1f damage / %.2fs / %.0fm"%[d.name,d.category,d.damage,d.interval,d.reach],13)
   var row:=HBoxContainer.new();body.add_child(row)
   _button(row,"Craft / "+GearCatalog.cost_text(id),func():
    if s is WorkshopState:_queue_recipe("gear",id,open_ranged_supply)
    else:_act("craft",id);open_ranged_supply())
   _button(row,"Buy %dc"%d.price,func():_act("buy",id);open_ranged_supply())
  for kind in RangedCatalog.AMMO:
   var id:="%02d_%s"%[t,kind];var d:=RangedCatalog.ammo_data(id)
   _label(body,"%s / %d held"%[d.name,int(s.ammunition.get(id,0))],13)
   var row:=HBoxContainer.new();body.add_child(row)
   _button(row,"Craft 30 / "+SettlementCatalog.cost_text(d.cost),func():
    if s is WorkshopState:_queue_recipe("ammo",id,open_ranged_supply)
    else:set_status(adventure.ammo_action(id,false));open_ranged_supply())
   _button(row,"Buy 30 / %dc"%d.price,func():set_status(adventure.ammo_action(id,true));open_ranged_supply())
 _button(body,"Back to all equipment",open_upgrades)

func refresh()->void:
 super.refresh()
 if not is_instance_valid(adventure) or not adventure.fstate is RangedState or not is_instance_valid(guard_text):return
 var s:=adventure.fstate as RangedState
 if s.combat_class()=="ranged":
  guard_text.visible=not adventure.is_riding();health_text.get_parent().get_parent().offset_bottom=156
  guard_text.text="RANGED / AMMO %d / LV.%d%s"%[s.ammo_count(),s.ranged_level()," / SPACE: GUARD" if s.shield_block()>0 else ""]
