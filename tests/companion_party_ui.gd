extends Node

var failures:Array[String]=[]
var checks:=0
var world:Node

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func frames(n:int)->void:
	for i in range(n):await get_tree().physics_frame

func _ready()->void:call_deferred("run")

func run()->void:
	world=load("res://scenes/companion_party.tscn").instantiate();add_child(world)
	for i in range(900):
		if world.ready_for_play:break
		await frames(1)
	check(world.ready_for_play,"M22 Sanctuary initializes")
	if not world.ready_for_play:get_tree().quit(1);return
	world.testing=true
	var state:=world.fstate as CompanionPartyState
	check(state!=null and world.hud is CompanionPartyHUD,"M22 state/HUD wiring")
	state.frontier=4;state.stamina={"value":100,"updated_at":Time.get_unix_time_from_system()*1000.0}
	world.player.global_position=world.camps()[0];await frames(2)
	check(world.stage_sweep_available(0),"cleared route marker permits encounter sweeps")
	world.hud.open_route(0)
	var sweep_buttons:Dictionary={}
	for button in world.hud.modal.find_children("*","Button",true,false):
		for runs in [2,5,10]:
			if button.text.begins_with("Begin encounter ×%d"%runs):sweep_buttons[runs]=button
	check(sweep_buttons.size()==3,"route UI offers encounter ×2, ×5 and ×10")
	for runs in [2,5,10]:
		world.hud.open_route(0)
		var button:Button
		for candidate in world.hud.modal.find_children("*","Button",true,false):
			if candidate.text.begins_with("Begin encounter ×%d"%runs):button=candidate;break
		check(button!=null and not button.disabled,"×%d enabled at full stamina"%runs)
		if button!=null:button.emit_signal("pressed");await frames(2)
	check(state.stamina_value()==83,"physical sweep buttons spend 2+5+10 stamina")
	check(state.coins>=4,"World reduced replay coin reward is retained")
	var camp:Vector3=world.armoury_point.global_position
	world.player.global_position=camp;await frames(2)
	check(world.armoury_available(),"physical Companion Armoury is available at Tier 1 Mosswatch")
	world.armoury_point.interact(world.player)
	check(world.hud.party_view and world.hud.modal.visible,"Armoury opens the party and gear UI")
	var resting_fire:CompanionPartyPoint
	for point in world.points:
		if point.kind=="camp":resting_fire=point;break
	state.mark_downed("ember");world.apply_party_runtime()
	world.player.global_position=resting_fire.global_position+Vector3(0,0.2,1.0)
	resting_fire.interact(world.player)
	check(float(state.creatures.ember.recovering_until)>state.effective_now() and int(state.creatures.ember.health)==0,"Resting Fire starts the saved 60-second downed recovery")
	await world.new_expedition()
	check(world.fstate is CompanionPartyState and (world.fstate as CompanionPartyState).active_party==["ember"] and (world.fstate as CompanionPartyState).gear_used()==0,"New Expedition resets only M22 to a valid Ember party")
	world.queue_free();await frames(3)
	print("[Primalbound World] M22 UI PASS: %d checks"%checks if failures.is_empty() else "FAIL: M22 Sanctuary UI")
	get_tree().quit(0 if failures.is_empty() else 1)
