class_name MutantState
extends GeneticsState

const REWARD_KEYS:=["mutant_victories","first_clear_claimed"]
var mutant_rewards:Dictionary={"mutant_victories":{},"first_clear_claimed":[]}
var mutant_research:Dictionary={}
## Ephemeral authority for the one live arena encounter. Never serialized.
var active_mutant_encounter:Dictionary={}

func _init()->void:
	super()
	_reset_mutants()

func _reset_mutants()->void:
	active_mutant_encounter.clear()
	mutant_rewards={"mutant_victories":{},"first_clear_claimed":[]}
	mutant_research={}
	for p in MutantCatalog.all_profiles():
		mutant_research[str(p.id)]={"seen":false,"fought":false,"defeated":false,"dna_recovered":false,"victories":0,"set_sources_discovered":[]}

func begin_mutant_encounter(boss_id:String,tier:int,token:String)->bool:
	if not active_mutant_encounter.is_empty() or boss_id not in MutantCatalog.BOSS_IDS or tier<2 or tier>10 or token.length()<32:return false
	active_mutant_encounter={"boss_id":boss_id,"tier":tier,"token":token,"status":"active"}
	return true

func mark_mutant_encounter_defeated(boss_id:String,tier:int,token:String)->bool:
	if active_mutant_encounter.get("status","")!="active" or active_mutant_encounter.get("boss_id","")!=boss_id or int(active_mutant_encounter.get("tier",0))!=tier or active_mutant_encounter.get("token","")!=token:return false
	active_mutant_encounter.status="defeated"
	return true

func consume_mutant_victory(boss_id:String,tier:int,token:String)->bool:
	if active_mutant_encounter.get("status","")!="defeated" or active_mutant_encounter.get("boss_id","")!=boss_id or int(active_mutant_encounter.get("tier",0))!=tier or active_mutant_encounter.get("token","")!=token:return false
	active_mutant_encounter.clear()
	return true

func cancel_mutant_encounter(token:String)->void:
	if active_mutant_encounter.get("token","")==token:active_mutant_encounter.clear()

func snapshot()->Dictionary:
	var data:=super.snapshot()
	data.mutant_rewards=mutant_rewards.duplicate(true)
	data.mutant_research=mutant_research.duplicate(true)
	return data

func restore(data:Dictionary)->void:
	super.restore(data)
	_reset_mutants()
	var rewards:Variant=data.get("mutant_rewards",{})
	if rewards is Dictionary and rewards.get("mutant_victories",{}) is Dictionary and rewards.get("first_clear_claimed",[]) is Array:
		mutant_rewards={"mutant_victories":rewards.mutant_victories.duplicate(true),"first_clear_claimed":rewards.first_clear_claimed.duplicate(true)}
	var research:Variant=data.get("mutant_research",{})
	if research is Dictionary:
		for id in research:
			if not mutant_research.has(id) or not research[id] is Dictionary:continue
			mutant_research[id]=research[id].duplicate(true)

func mark_mutant_seen(id:String)->void:
	if not mutant_research.has(id):return
	mutant_research[id].seen=true;changed.emit()

