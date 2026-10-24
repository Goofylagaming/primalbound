class_name MutantState
extends GeneticsState

const REWARD_KEYS:=["mutant_victories","first_clear_claimed"]
var mutant_rewards:Dictionary={"mutant_victories":{},"first_clear_claimed":[]}
var mutant_research:Dictionary={}

func _init()->void:
	super()
	_reset_mutants()

func _reset_mutants()->void:
	mutant_rewards={"mutant_victories":{},"first_clear_claimed":[]}
	mutant_research={}
	for p in MutantCatalog.all_profiles():
		mutant_research[str(p.id)]={"seen":false,"fought":false,"defeated":false,"dna_recovered":false,"victories":0,"set_sources_discovered":[]}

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

