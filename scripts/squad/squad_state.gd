class_name SquadState
extends GearState
## M8 preferences and cooldowns are persistent; enemies and unfinished casts are not.
var companion_mode := "assist"
var skill_cooldowns: Dictionary = {"ember":0.0, "cinder":0.0, "tide":0.0}
var rally_remaining := 0.0
var favourites: Array[String] = []

func attack_damage() -> float:
	return super.attack_damage() * rally_multiplier()

func rally_multiplier() -> float:
	return SquadCatalog.RALLY_MULTIPLIER if rally_remaining > 0.0 else 1.0

func tick_commands(delta: float) -> void:
	if not is_finite(delta) or delta <= 0: return
	for id in SquadCatalog.ORDER:
		skill_cooldowns[id] = maxf(0.0, float(skill_cooldowns[id])-delta)
	rally_remaining = maxf(0.0,rally_remaining-delta)

func skill_ready(id: String) -> bool:
	return unlocked_companions.has(id) and float(skill_cooldowns.get(id,1.0))<=0

func start_skill(id: String) -> bool:
	if active_companion!=id or companion_mode!="assist" or not skill_ready(id): return false
	skill_cooldowns[id]=float(SquadCatalog.skill(id).cooldown)
	changed.emit()
	return true

func set_companion_mode(value: String) -> bool:
	if not SquadCatalog.MODES.has(value): return false
	companion_mode=value
	changed.emit()
	return true

func set_favourite(id: String) -> String:
	if owned(id)<1 or GearCatalog.item(id).is_empty(): return "Choose an owned item first."
	if favourites.has(id): favourites.erase(id)
	else: favourites.append(id)
	changed.emit()
	return ("Protected all copies of " if favourites.has(id) else "Removed protection from ")+str(GearCatalog.item(id).name)+"."

func dispose(id: String, salvage: bool) -> String:
	if favourites.has(id): return "Favourite protected. Remove its star before selling or salvaging any copy."
	return super.dispose(id,salvage)

func best_loadout(style: String) -> String:
	if style not in ["sword","spear"]: return "Unknown equipment style."
	var proposed := loadout.duplicate(true)
	for slot in GearCatalog.SLOTS:
		var best := ""
		var best_rank := -1
		for id in GearCatalog.ids():
			if owned(id)<1: continue
			var data := GearCatalog.item(id)
			if str(data.slot)!=slot: continue
			if slot=="main" and str(data.kind)!=style: continue
			if int(data.rank)>best_rank: best=id;best_rank=int(data.rank)
		if slot=="main" and best.is_empty(): return "You do not own a %s. Nothing changed." % style
		proposed[slot]=best
	if style=="spear": proposed.off=""
	loadout=proposed
	equipment_changed.emit();changed.emit()
	return "Equipped best owned %s setup and armour. No items bought, sold or lost." % ("sword + shield" if style=="sword" else "spear")

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.companion_mode=companion_mode
	data.skill_cooldowns=skill_cooldowns.duplicate(true)
	data.rally_remaining=rally_remaining
	data.favourites=favourites.duplicate()
	return data

func restore(data: Dictionary) -> void:
	# Set the new fields before the inherited changed signals can refresh a HUD.
	companion_mode=str(data.get("companion_mode","assist"))
	skill_cooldowns=data.get("skill_cooldowns",{"ember":0.0,"cinder":0.0,"tide":0.0}).duplicate(true)
	rally_remaining=float(data.get("rally_remaining",0.0))
	favourites.assign(data.get("favourites",[]))
	super.restore(data)
