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

func configure_record(record:Dictionary,slot_index:int,owner_state:CompanionPartyState,anchor:Node3D=null)->void:
	creature_record=record.duplicate(true);creature_id=str(record.get("id","ember"));party_slot=slot_index
	formation_anchor=anchor
	var profile:=WorldCreatureRegistry.profile(str(record.get("species_id","world-velociraptor")))
	var legacy:=str(record.get("legacy_companion_id",""))
	if not legacy.is_empty():profile["visual_role"]=str(CompanionCatalog.profile(legacy).get("visual_role","raptor"))
	var growth:=float(record.get("growth",50));var growth_multiplier:=0.75+growth*0.005
	var gene_bonus:=NurseryCatalog.gene_multiplier(record.get("genes",[]))
	var mutation_bonus:=NurseryCatalog.mutation_multiplier(record.get("mutations",[]),bool(record.get("prime",false)))
	equipment_attack_pct=0.0;equipment_health_pct=0.0
	for slot in CompanionGearCatalog.SLOTS:
		var uid:=str(record.get("equipment",{}).get(slot,""))
		var item:=owner_state.gear_item(uid) if not uid.is_empty() else {}
		var template:=CompanionGearCatalog.template(str(item.get("template_id","")))
		equipment_attack_pct+=float(template.get("attack_pct",0));equipment_health_pct+=float(template.get("health_pct",0))
	profile["id"]=creature_id;profile["name"]=str(record.get("display_name",profile.get("name",creature_id)))
	profile["species"]=str(profile.get("name","Companion"));profile["role"]="Sanctuary Companion"
	var campaign_scale:=float(owner_state.power_scale()) if owner_state!=null else 1.0
	profile["damage"]=float(profile.get("attack",10.0))*growth_multiplier*campaign_scale*(1.0+equipment_attack_pct/100.0)*float(gene_bonus.attack)*float(mutation_bonus.attack)
	profile["move_speed"]=float(profile.get("move_speed",6.0));profile["attack_interval"]=float(profile.get("attack_interval",1.0))
	var base_hp:=int(record.get("max_health",WorldCreatureRegistry.base_health(str(record.get("species_id","world-velociraptor")))))
	maximum_health=maxi(1,roundi(float(base_hp)*growth_multiplier*(1.0+equipment_health_pct/100.0)*float(gene_bonus.health)*float(mutation_bonus.health)))
	health=mini(maximum_health,roundi(float(record.get("health",maximum_health))*float(maximum_health)/float(maxi(1,base_hp))))
	downed=health<=0
	super.configure_profile(profile)
	follow_offset=_formation_offset(slot_index,str(profile.get("body","small")))
	if slot_index>0:follow_offset=Vector3.ZERO
	if not downed:set_summoned(true,slot_index>0)
	else:set_summoned(false,false)
	if _visual_root!=null:_visual_root.scale=Vector3.ONE*(1.45 if str(profile.get("body","small"))=="large" else 1.0)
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
	if downed:
		pending_hit=null;velocity=Vector3.ZERO
		if is_instance_valid(_visual_root):_visual_root.locomotion(0)
		return
	super._physics_process(delta)
