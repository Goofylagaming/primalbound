extends Node

var failures:Array[String]=[]
var checks:=0

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func _ready()->void:
	var store:=NurserySave.new();var data:=store.load_save("user://m23_reload_fixture.json")
	check(NurserySave.valid(data),"fresh process validates the M23 egg fixture")
	var state:=NurseryState.new();state.restore(data.state)
	check(state.nursery.eggs.size()==1 and NurseryCatalog.valid_child_id(str(state.nursery.eggs[0].child_id)),"UUID child identity and egg snapshot survive a fresh process")
	check(state.creatures.ember.breeding_ready_at==1800021600000.0 and state.creatures.cinder.breeding_ready_at==1800021600000.0,"both six-hour parent cooldowns survive a fresh process")
	check(state.wallet_count("bones")==100 and int(state.shared_stockpile.get("River Reed",0))==0 and state.count("River Reed")==3,"breeding and three facility costs persist in the shared wallet and stockpile")
	check(state.nursery_level()==3 and int(state.nursery.eggs[0].ready_at)==1800002100000,"Level 3 Nursery and frozen incubation timestamp reload")
	if failures.is_empty():print("[Primalbound World] M23 PERSISTENCE PASS: separate process restored egg, child reservation, cooldown and shared materials")
	get_tree().quit(1 if not failures.is_empty() else 0)
