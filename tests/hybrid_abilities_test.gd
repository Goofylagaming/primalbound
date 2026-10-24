extends Node
var failures:Array[String]=[]
var checks:=0
func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)
func _ready()->void:
	for hybrid in GeneticsCatalog.all_hybrids():
		var controller:=HybridAbilityController.new(str(hybrid.id))
		check(controller.cooldown_seconds()==float(hybrid.cooldown),"ability cooldown is authored for "+str(hybrid.name))
		check(not str(hybrid.ability).is_empty() and not str(hybrid.ability_name).is_empty(),"player-facing ability definition exists for "+str(hybrid.name))
	var controller:=HybridAbilityController.new("twin-rex")
	check(not controller.can_activate(null,null,null).is_empty(),"ability rejects missing actor and target")
	controller.cooldown_left=5.0;controller.tick(2.0)
	check(is_equal_approx(controller.cooldown_left,3.0),"ability cooldown advances by simulation time")
	controller.tick(10.0)
	check(controller.cooldown_left==0.0,"ability cooldown clamps at zero")
	if failures.is_empty():print("[Primalbound World] M24 HYBRIDS PASS: %d deterministic catalog/controller checks"%checks)
	get_tree().quit(1 if not failures.is_empty() else 0)

