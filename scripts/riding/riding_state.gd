class_name RidingState
extends SquadState
## Saddles are separate tack, not disposable material/weapon items.
const SADDLE_PRICE := 60
const SADDLE_LIMIT := 3
var loose_saddles := 1
var saddled_companions: Array[String] = []

func saddle_action(action: String, id: String) -> bool:
	if not unlocked_companions.has(id) or not CompanionCatalog.valid_id(id): return false
	if action=="attach":
		if loose_saddles<1 or saddled_companions.has(id): return false
		loose_saddles-=1
		saddled_companions.append(id)
	elif action=="detach":
		if not saddled_companions.has(id): return false
		saddled_companions.erase(id)
		loose_saddles+=1
	else: return false
	changed.emit()
	return true

func buy_saddle() -> bool:
	if coins<SADDLE_PRICE or loose_saddles+saddled_companions.size()>=SADDLE_LIMIT: return false
	coins-=SADDLE_PRICE
	loose_saddles+=1
	changed.emit()
	return true

func snapshot() -> Dictionary:
	var data:=super.snapshot()
	data.loose_saddles=loose_saddles
	data.saddled_companions=saddled_companions.duplicate()
	return data

func restore(data: Dictionary) -> void:
	loose_saddles=int(data.get("loose_saddles",1))
	saddled_companions.assign(data.get("saddled_companions",[]))
	super.restore(data)
