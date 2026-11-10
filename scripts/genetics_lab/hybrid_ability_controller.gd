class_name HybridAbilityController
extends RefCounted
## Shared M24 ability contract. Effects are dispatched through the actor/world so
## telegraphs and status feedback stay visible to players.

var hybrid_id:=""
var cooldown_left:=0.0
var veil_bonus_ready:=false
var veil_remaining:=0.0
var carapace_remaining:=0.0

func _init(id:String="")->void:hybrid_id=id

func cooldown_seconds()->float:
	return float(GeneticsCatalog.hybrid(hybrid_id).get("cooldown",0.0))

func tick(delta:float)->void:
	if not is_finite(delta) or delta<=0:return
	cooldown_left=maxf(0.0,cooldown_left-delta)
	veil_remaining=maxf(0.0,veil_remaining-delta)
	if veil_remaining<=0:veil_bonus_ready=false
	carapace_remaining=maxf(0.0,carapace_remaining-delta)

func can_activate(actor:Variant,target:Variant,state:Variant)->String:
	if not is_instance_valid(actor) or not is_instance_valid(target):return "Select a living target first."
	if not actor is PartyCompanion:return "The hybrid is not available in this party slot."
	if actor.downed or not actor.summoned:return "The hybrid is downed or dismissed."
	if not is_instance_valid(state) or not state is CompanionPartyState:return "The Sanctuary party is unavailable."
	if state.active_party.is_empty() or str(state.active_party[0])!=str(actor.creature_id):return "Only the active lead companion can use an ability."
	if str(state.get("companion_mode"))!="assist":return "Set the companion stance to Assist before using an ability."
	if not actor.allows_tactical_target(target):return "This target is blocked by the companion's tactical order."
	if state.has_method("availability_reason"):
		var reason:=str(state.availability_reason(str(actor.creature_id),"party"))
		if not reason.is_empty():return reason
	if bool(target.get("dead")):return "Select a living target first."
	if not target is Node3D or actor.global_position.distance_to(target.global_position)>18.0:return "Move closer to the target before using this ability."
	if cooldown_left>0:return "Ability ready in %.1f seconds."%cooldown_left
	if not actor.creature_record is Dictionary or str(actor.creature_record.get("origin",""))!="hybrid":return "This creature has no Genetics Lab ability."
	if str(actor.creature_record.get("species_id",""))!=str(GeneticsCatalog.hybrid(hybrid_id).get("species_id","")):return "This ability does not match the active hybrid."
	return ""

func delayed_order_valid(actor: Variant, target: Variant, revision: int) -> bool:
	if not is_instance_valid(actor) or not actor is PartyCompanion or actor.downed or not actor.summoned or actor.ridden:
		return false
	if not is_instance_valid(target) or bool(target.get("dead")) or actor.tactical_revision != revision:
		return false
	var state: SquadState = actor.squad()
	return state != null and state.companion_mode == "assist" and actor.allows_tactical_target(target)

func activate(actor:Variant,target:Variant,state:Variant)->bool:
	if not can_activate(actor,target,state).is_empty():return false
	var hybrid:=GeneticsCatalog.hybrid(hybrid_id)
	var power:=float(actor.get("attack_power"))
	var world:Node=actor.player.adventure if is_instance_valid(actor.player) else null
	if world==null:return false
	var order_revision: int = int(actor.tactical_revision)
	cooldown_left=cooldown_seconds()
	match str(hybrid.ability_id):
		"twin_fang_barrage":
			_deal(target,power*0.75)
			var tree:=world.get_tree()
			if tree!=null:
				var delayed_target:Variant=weakref(target)
				var delayed_actor:Variant=weakref(actor)
				tree.create_timer(0.25).timeout.connect(func():
					var enemy:Variant=delayed_target.get_ref()
					var companion:Variant=delayed_actor.get_ref()
					if delayed_order_valid(companion,enemy,order_revision):_deal(enemy,power*0.75))
		"predator_veil":
			if not _safe_flank(actor,target,world):cooldown_left=0;return false
			veil_bonus_ready=true;veil_remaining=4.0;actor.set_meta("hybrid_veil_seconds",2.0)
			actor.visible=false
			var delayed_actor:Variant=weakref(actor)
			world.get_tree().create_timer(2.0).timeout.connect(func():
				var companion:Variant=delayed_actor.get_ref()
				if is_instance_valid(companion):companion.visible=not companion.downed and companion.summoned)
		"venom_tide":
			if world.has_method("spawn_hybrid_venom_field"):world.spawn_hybrid_venom_field(actor,target,power,4.0,5.0,0.08,0.25)
			else:cooldown_left=0;return false
		"iron_carapace":
			carapace_remaining=5.0
			actor.set_meta("hybrid_damage_reduction",0.5)
			actor.set_meta("hybrid_damage_reduction_seconds",5.0)
			if actor.has_method("show_hybrid_shield"):actor.show_hybrid_shield(5.0)
		"rift_frenzy":
			if not _safe_flank(actor,target,world):cooldown_left=0;return false
			for index in 3:
				var delay:=float(index)*0.25
				var delayed_target:Variant=weakref(target)
				var delayed_actor:Variant=weakref(actor)
				world.get_tree().create_timer(delay).timeout.connect(func():
					var enemy:Variant=delayed_target.get_ref()
					var companion:Variant=delayed_actor.get_ref()
					if delayed_order_valid(companion,enemy,order_revision):_deal(enemy,power*0.55))
		"shattering_howl":
			if world.has_method("apply_hybrid_howl"):
				world.apply_hybrid_howl(actor.global_position,6.0,6.0,0.20,0.30)
			else:cooldown_left=0;return false
		_:cooldown_left=0;return false
	if world.has_method("record_event"):world.record_event("%s / %s activated."%[str(hybrid.name),str(hybrid.ability_name)])
	return true

func _deal(target:Variant,amount:float)->void:
	if is_instance_valid(target) and not bool(target.get("dead")) and target.has_method("take_damage"):target.take_damage(amount,true)

func _safe_flank(actor:PartyCompanion,target:Node3D,world:Node)->bool:
	if not target is Node3D:return false
	var away:=actor.global_position-target.global_position
	away.y=0
	if away.length_squared()<0.01:away=Vector3.BACK
	var desired:=target.global_position+away.normalized()*4.2
	var point:=WorldNavigation.nearest(actor,desired)
	if not point.is_finite() or point.distance_to(desired)>2.5:return false
	if actor.has_method("_clear_of_world") and not actor._clear_of_world(point+Vector3(0,0.1,0)):return false
	actor.global_position=point+Vector3(0,0.1,0);actor.velocity=Vector3.ZERO
	return true

func consume_veil_bonus()->void:
	veil_bonus_ready=false;veil_remaining=0
