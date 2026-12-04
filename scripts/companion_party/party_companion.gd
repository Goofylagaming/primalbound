class_name PartyCompanion
extends WorldPolishCompanion

var creature_id:="ember"
var creature_record:Dictionary={}
var party_slot:=0
var formation_anchor:Node3D
var health:=100
var maximum_health:=100
var downed:=false
var equipment_attack_pct:=0.0
var equipment_health_pct:=0.0
var hybrid_ability:HybridAbilityController
var hybrid_shield:MeshInstance3D
var equipped_sets:Dictionary={}
var direct_set_hits:=0
var lifebloom_cooldown:=0.0

func configure_record(record:Dictionary,slot_index:int,owner_state:CompanionPartyState,anchor:Node3D=null)->void:
	creature_record=record.duplicate(true);creature_id=str(record.get("id","ember"));party_slot=slot_index
	hybrid_ability=null
	if str(record.get("origin",""))=="hybrid":hybrid_ability=HybridAbilityController.new(str(record.get("species_id","")).trim_prefix("hybrid-"))
	formation_anchor=anchor
	var profile:=WorldCreatureRegistry.profile(str(record.get("species_id","world-velociraptor")))
	# Legacy provenance must not override the saved species identity. The registry
	# already resolves the original Ember, Cinder and Tide species correctly.
	var growth:=float(record.get("growth",50));var growth_multiplier:=0.75+growth*0.005
	var growth_bonus:=GrowthCatalog.milestone_bonuses(int(growth))
	var gene_bonus:=NurseryCatalog.gene_multiplier(record.get("genes",[]))
	var mutation_bonus:=NurseryCatalog.mutation_multiplier(record.get("mutations",[]),bool(record.get("prime",false)))
	equipment_attack_pct=0.0;equipment_health_pct=0.0;equipped_sets={};direct_set_hits=0;lifebloom_cooldown=0.0
	for slot in CompanionGearCatalog.SLOTS:
		var uid:=str(record.get("equipment",{}).get(slot,""))
		var item:=owner_state.gear_item(uid) if not uid.is_empty() else {}
		var template:=CompanionGearCatalog.template(str(item.get("template_id","")))
		equipment_attack_pct+=float(template.get("attack_pct",0));equipment_health_pct+=float(template.get("health_pct",0))
		var set_id:=str(item.get("set_id",""))
		if not set_id.is_empty():equipped_sets[set_id]=int(equipped_sets.get(set_id,0))+1
	for set_id in equipped_sets:
		var bonus:=MutantSetRuntime.two_piece_bonus(str(set_id),int(equipped_sets[set_id]))
		equipment_attack_pct+=float(bonus.attack_pct);equipment_health_pct+=float(bonus.health_pct)
	profile["id"]=creature_id;profile["name"]=str(record.get("display_name",profile.get("name",creature_id)))
	profile["species"]=str(profile.get("name","Companion"));profile["role"]="Sanctuary Companion"
	var campaign_scale:=float(owner_state.power_scale()) if owner_state!=null else 1.0
	var prime_attack:=1.0+GrowthCatalog.PRIME_ATTACK_BONUS if bool(record.get("prime",false)) else 1.0
	var prime_health:=1.0+GrowthCatalog.PRIME_HEALTH_BONUS if bool(record.get("prime",false)) else 1.0
	profile["damage"]=float(profile.get("attack",10.0))*growth_multiplier*(1.0+float(growth_bonus.attack_pct)/100.0)*prime_attack*campaign_scale*(1.0+equipment_attack_pct/100.0)*float(gene_bonus.attack)*float(mutation_bonus.attack)
	profile["move_speed"]=float(profile.get("move_speed",6.0));profile["attack_interval"]=float(profile.get("attack_interval",1.0))
	var base_hp:=int(record.get("max_health",WorldCreatureRegistry.base_health(str(record.get("species_id","world-velociraptor")))))
	maximum_health=maxi(1,roundi(float(base_hp)*growth_multiplier*(1.0+float(growth_bonus.health_pct)/100.0)*prime_health*(1.0+equipment_health_pct/100.0)*float(gene_bonus.health)*float(mutation_bonus.health)))
	health=mini(maximum_health,roundi(float(record.get("health",maximum_health))*float(maximum_health)/float(maxi(1,base_hp))))
	downed=health<=0
	super.configure_profile(profile)
	follow_offset=_formation_offset(slot_index,str(profile.get("body","small")))
	if slot_index>0:follow_offset=Vector3.ZERO
	if not downed:set_summoned(true,slot_index>0)
	else:set_summoned(false,false)
	if _visual_root!=null:
		var safe_growth_scale:=clampf(GrowthCatalog.body_scale(int(growth),bool(record.get("prime",false))),0.96,1.25)
		_visual_root.scale=Vector3.ONE*(1.45 if str(profile.get("body","small"))=="large" else 1.0)*safe_growth_scale
		if _visual_root.kind == "field_carnotaurus":
			var carno_scale := clampf(_visual_root.scale.x, 1.08, 1.25)
			_visual_root.scale = Vector3.ONE * carno_scale
	update_collision()

static func _formation_offset(slot:int,body:String)->Vector3:
	var width:=2.6 if body=="large" else 1.9
	match slot:
		0:return Vector3(0,0,3.5)
		1:return Vector3(-width,0,4.5)
		_:return Vector3(width,0,4.5)

func follow_destination(fighting:bool,enemy:Node3D)->Vector3:
	if fighting and is_instance_valid(enemy):return enemy.global_position
	if party_slot>0 and is_instance_valid(formation_anchor):
		var side:= -2.2 if party_slot==1 else 2.2
		return formation_anchor.global_position+formation_anchor.global_transform.basis*Vector3(side,0,2.2)
	return player.global_position+player.global_transform.basis*follow_offset

func take_damage(amount:float,_direct:bool=true)->void:
	if downed or amount<=0:return
	amount*=MutantSetRuntime.incoming_multiplier("ironhide",int(equipped_sets.get("ironhide",0)),_direct)
	if hybrid_ability!=null and hybrid_ability.carapace_remaining>0:amount*=0.5
	health=maxi(0,health-roundi(amount))
	if health<=0:
		downed=true;pending_hit=null;attack_cooldown=0;velocity=Vector3.ZERO;set_summoned(false,false)
		if is_instance_valid(player) and player.adventure!=null and player.adventure.fstate is CompanionPartyState:
			(player.adventure.fstate as CompanionPartyState).mark_downed(creature_id)
	else:
		_sync_health()

func _sync_health()->void:
	if is_instance_valid(player) and player.adventure!=null and player.adventure.fstate is CompanionPartyState:
		var state:=player.adventure.fstate as CompanionPartyState
		var saved_max:=int(state.creatures.get(creature_id,{}).get("max_health",maximum_health))
		state.set_creature_health(creature_id,clampi(roundi(float(health)*saved_max/float(maxi(1,maximum_health))),0,saved_max))

func _physics_process(delta:float)->void:
	if hybrid_ability!=null:hybrid_ability.tick(delta)
	lifebloom_cooldown=maxf(0.0,lifebloom_cooldown-delta)
	if downed:
		pending_hit=null;velocity=Vector3.ZERO
		if is_instance_valid(_visual_root):_visual_root.locomotion(0)
		return
	var target:=player.combat_target as FrontierEnemy if is_instance_valid(player) else null
	var before_damage:=float(target.damage_from_companion) if is_instance_valid(target) else 0.0
	var direct_target:=pending_hit
	var direct_hit_due:bool=is_instance_valid(direct_target) and hit_clock<=delta and player.combat_target==direct_target and global_position.distance_to(direct_target.global_position)<=2.7
	var base_attack:=attack_power
	if hybrid_ability!=null and hybrid_ability.veil_bonus_ready:attack_power*=1.6
	super._physics_process(delta)
	if hybrid_ability!=null:
		if is_instance_valid(target) and float(target.damage_from_companion)>before_damage:hybrid_ability.consume_veil_bonus()
		attack_power=base_attack
	if direct_hit_due and is_instance_valid(direct_target) and float(direct_target.damage_from_companion)>before_damage:
		direct_set_hits+=1
		for set_id in ["venomheart","twinfang"]:
			var bonus:=MutantSetRuntime.direct_bonus(set_id,int(equipped_sets.get(set_id,0)),direct_set_hits,base_attack)
			if bonus>0:direct_target.take_damage(bonus,true)
		var heal:=MutantSetRuntime.lifebloom_heal("lifebloom",int(equipped_sets.get("lifebloom",0)),maximum_health,lifebloom_cooldown<=0)
		if heal>0:lifebloom_cooldown=4.0;_heal_most_injured_party(heal)

func _heal_most_injured_party(amount:float)->void:
	if not is_instance_valid(player) or not player.adventure is CompanionPartyWorld:return
	var world:=player.adventure as CompanionPartyWorld
	var candidates:Array[PartyCompanion]=[]
	if is_instance_valid(world.companion) and world.companion is PartyCompanion:candidates.append(world.companion as PartyCompanion)
	for follower in world.party_followers:
		if is_instance_valid(follower) and follower is PartyCompanion:candidates.append(follower as PartyCompanion)
	var target:PartyCompanion=null
	for actor in candidates:
		if actor.downed or actor.health>=actor.maximum_health:continue
		if target==null or float(actor.health)/float(maxi(1,actor.maximum_health))<float(target.health)/float(maxi(1,target.maximum_health)):target=actor
	if target!=null:target.heal_set_bonus(roundi(amount))

func heal_set_bonus(amount:int)->void:
	if downed or amount<=0:return
	health=mini(maximum_health,health+amount);_sync_health()

func show_hybrid_shield(duration:float)->void:
	if not is_instance_valid(hybrid_shield):
		hybrid_shield=MeshInstance3D.new();var sphere:=SphereMesh.new();sphere.radius=1.4;sphere.height=2.8
		hybrid_shield.mesh=sphere;hybrid_shield.material_override=PrimalPalette.material(Color("86cfd0"));hybrid_shield.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;add_child(hybrid_shield)
	hybrid_shield.position.y=1.35;hybrid_shield.scale=Vector3.ONE*1.45;hybrid_shield.show()
	var timer:=get_tree().create_timer(maxf(0.1,duration));timer.timeout.connect(func():if is_instance_valid(hybrid_shield):hybrid_shield.hide())
