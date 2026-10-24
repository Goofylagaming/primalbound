class_name GearState
extends ExpeditionState
signal equipment_changed
var gear: Dictionary = {}
var loadout: Dictionary = {}
var gear_mail: Dictionary = {}

func _init() -> void:
	super()
	for slot in GearCatalog.SLOTS: loadout[slot]=""
	for kind in GearCatalog.TYPES: gear["scout_"+kind]=1
	for slot in GearCatalog.SLOTS:
		loadout[slot]="scout_"+({"main":"sword","off":"shield"}.get(slot,slot) as String)

func gear_used() -> int:
	var total:=0
	for n in gear.values(): total+=int(n)
	return total

func mail_used() -> int:
	var total:=0
	for n in gear_mail.values(): total+=int(n)
	return total

func owned(id: String) -> int:
	return int(gear.get(id,0))

func worn(id: String) -> bool:
	return not id.is_empty() and loadout.values().has(id)

func main_item() -> Dictionary:
	return GearCatalog.item(str(loadout.get("main","")))

func attack_damage() -> float:
	var data:=main_item()
	var base:=4.0 if data.is_empty() else float(data.damage)
	return (base+minf(8.0,float(level("Combat")-1)*0.5))*power_scale()

func armour_reduction() -> float:
	var total:=0.0
	for slot in GearCatalog.SLOTS:
		var data:=GearCatalog.item(str(loadout.get(slot,"")))
		if not data.is_empty(): total+=float(data.armour)
	return minf(0.60,total)

func incoming_damage(amount: float) -> float:
	return amount*(1.0-armour_reduction())

func shield_block() -> float:
	var data:=GearCatalog.item(str(loadout.get("off","")))
	return float(data.get("block",0.0))

func equip(id: String) -> String:
	var data:=GearCatalog.item(id)
	if data.is_empty() or owned(id)<1: return "You do not own that equipment."
	if data.slot=="off" and bool(main_item().get("two_handed",false)):
		return "Unequip the two-handed weapon or equip a one-handed weapon first."
	loadout[data.slot]=id
	if bool(data.two_handed): loadout.off=""
	equipment_changed.emit();changed.emit()
	return "Equipped "+str(data.name)+( " / shield returned to gear bag." if data.two_handed else ".")

func unequip(slot: String) -> String:
	if not GearCatalog.SLOTS.has(slot): return "Unknown equipment slot."
	loadout[slot]=""
	equipment_changed.emit();changed.emit()
	return "Unequipped "+GearCatalog.slot_name(slot)+". Item remains in your gear bag."

func obtain(id: String) -> bool:
	if GearCatalog.item(id).is_empty(): return false
	if gear_used()>=GearCatalog.BAG_CAPACITY:
		gear_mail[id]=int(gear_mail.get(id,0))+1
		changed.emit()
		return false
	gear[id]=owned(id)+1
	changed.emit()
	return true

func claim_mail() -> String:
	var claimed:=0
	for id in gear_mail.keys():
		while int(gear_mail[id])>0 and gear_used()<GearCatalog.BAG_CAPACITY:
			gear_mail[id]=int(gear_mail[id])-1
			gear[id]=owned(id)+1
			claimed+=1
		if int(gear_mail[id])==0: gear_mail.erase(id)
	changed.emit()
	return "Collected %d stored rewards; %d waiting. Gear bag %d/%d." % [claimed,mail_used(),gear_used(),GearCatalog.BAG_CAPACITY]

func forge(id: String, buy: bool=false) -> String:
	var data:=GearCatalog.item(id)
	if data.is_empty(): return "Unknown equipment."
	if frontier<=int(data.required): return "Clear campaign stage %d first." % int(data.required)
	if gear_used()>=GearCatalog.BAG_CAPACITY: return "Gear bag full. Sell or salvage unworn equipment first."
	if buy:
		if coins<int(data.price): return "Not enough expedition coins."
	else:
		for material in data.cost:
			if count(material)<int(data.cost[material]): return "Need "+GearCatalog.cost_text(id)+"."
	if buy: coins-=int(data.price)
	else:
		for material in data.cost: inventory[material]=count(material)-int(data.cost[material])
		award_xp("Crafting",10*(int(data.rank)+1))
	obtain(id)
	return ("Bought " if buy else "Crafted ")+str(data.name)+". Open equipment [%s] to equip." % M31Controls.key_label("gear")

func dispose(id: String, salvage: bool) -> String:
	var data:=GearCatalog.item(id)
	if data.is_empty() or owned(id)<1: return "You do not own that equipment."
	if worn(id) and owned(id)<=1: return "Equipped item protected. Unequip it before selling or salvaging."
	if salvage:
		if used()+int(data.salvage_count)>capacity(): return "Material pack full. Nothing was salvaged."
	else:
		if coins+int(data.sell)>MONEY_LIMIT: return "Wallet full. Nothing was sold."
	gear[id]=owned(id)-1
	if int(gear[id])==0: gear.erase(id)
	if salvage: inventory[data.salvage_item]=count(str(data.salvage_item))+int(data.salvage_count)
	else: coins+=int(data.sell)
	changed.emit()
	return "Salvaged for %d %s." % [data.salvage_count,data.salvage_item] if salvage else "Sold for %d coins." % int(data.sell)

func upgrade(kind: String) -> String:
	return super.upgrade(kind) if kind=="pack" else "Craft or purchase individual equipment at the outfitter."

func complete_stage(stage: int) -> bool:
	var first:=stage==frontier
	var ok:=super.complete_stage(stage)
	if ok and first:
		var reward:=GearCatalog.reward(stage)
		if not reward.is_empty(): obtain(reward)
	return ok

func clear_map_dungeon(t: int, r: int) -> bool:
	var first:=super.clear_map_dungeon(t,r)
	if first:
		var rank:=mini(2,t-1)
		obtain(GearCatalog.PREFIX[rank]+"_"+GearCatalog.TYPES[(r+2)%GearCatalog.TYPES.size()])
	return first

func snapshot() -> Dictionary:
	var data:=super.snapshot()
	data.gear=gear.duplicate(true);data.loadout=loadout.duplicate(true);data.gear_mail=gear_mail.duplicate(true)
	return data

func restore(data: Dictionary) -> void:
	super.restore(data)
	gear=data.gear.duplicate(true);loadout=data.loadout.duplicate(true);gear_mail=data.gear_mail.duplicate(true)
	equipment_changed.emit();changed.emit()
