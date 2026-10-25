class_name MutantGuardian
extends FrontierEnemy

var mutant_id:=""
var hunt_token:=""
var phase_elapsed:=0.0
var special_cooldown:=6.0
var warning_remaining:=0.0
var special_remaining:=0.0
var fracture_remaining:=0.0
var armor_phase:=true
var armor_clock:=0.0
var hits_in_special:=0
var special_origin:=Vector3.ZERO
var special_target:=Vector3.ZERO
var hazard_positions:Array[Vector3]=[]
var hazard_remaining:=0.0
var hazard_tick:=0.0
var warning_mesh:MeshInstance3D
var encounter_ended:=false
var terminal_state:="active"
var last_phase_band:=0

func configure(world:Node,id:String,tier:int,token:String,hp:float,damage:float)->void:
	adventure=world;mutant_id=id;hunt_token=token;stage=tier;boss=true
	var profile:=MutantCatalog.profile(id);enemy_id="mutant_"+id;display_name=str(profile.name)
	configured_hp=hp;hit_damage=damage;stomp_cooldown=100000.0

func _visual_role()->String:
	return CreatureVisualCatalog.role_for_mutant(mutant_id)

func _ready()->void:
	super._ready()
	warning_mesh=MeshInstance3D.new();var torus:=TorusMesh.new();torus.inner_radius=0.65;torus.outer_radius=0.95
	warning_mesh.mesh=torus;warning_mesh.position.y=0.08;warning_mesh.material_override=PrimalPalette.material(Color("c68be8"));warning_mesh.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;add_child(warning_mesh);warning_mesh.hide()
	engaged=true

func _physics_process(delta:float)->void:
	if dead or encounter_ended:return
	var hp_before:=float((adventure as MutantWorld).player.health) if is_instance_valid(adventure) else 0.0
	phase_elapsed+=delta;fracture_remaining=maxf(0.0,fracture_remaining-delta)
	if mutant_id=="ironjaw-abomination":
		armor_clock+=delta
		var cycle:=13.0 if health/max_health>0.30 else 10.0
		armor_phase=fposmod(armor_clock,cycle)<(8.0 if health/max_health>0.30 else 6.0)
		label.text=display_name+"\n"+("ARMOURED" if armor_phase else "EXPOSED")+" / %d / %d HP"%[ceili(health),ceili(max_health)]
	if mutant_id=="void-stalker":
		var speed_bonus:float=(0.10 if health/max_health<=0.70 else 0.0)+(0.10 if health/max_health<=0.35 else 0.0)
		if speed_bonus>0:cooldown=maxf(0.0,cooldown-delta*speed_bonus)
	if warning_remaining>0:
		warning_remaining=maxf(0.0,warning_remaining-delta)
		if warning_remaining<=0:_resolve_special()
	if special_remaining>0:special_remaining=maxf(0.0,special_remaining-delta)
	if hazard_remaining>0:
		hazard_remaining=maxf(0.0,hazard_remaining-delta);hazard_tick-=delta
		if hazard_tick<=0:
			hazard_tick=1.0
			var world:=adventure as MutantWorld
			if is_instance_valid(world):world.mutant_hazard_tick(self,hazard_positions,hit_damage*0.25)
	if engaged and warning_remaining<=0 and special_remaining<=0:
		special_cooldown-=delta
		if special_cooldown<=0:_begin_special()
	super._physics_process(delta)
	var phase_ratio:=health/maxf(1.0,max_health)
	var phase_band:=2 if phase_ratio<=0.35 else 1 if phase_ratio<=0.70 else 0
	if phase_band>last_phase_band:
		last_phase_band=phase_band
		if is_instance_valid(adventure) and is_instance_valid(adventure.audio):adventure.audio.play("mutant_phase")
	if is_instance_valid(adventure) and fracture_remaining>0 and (adventure as MutantWorld).player.health<hp_before:
		var extra:=(hp_before-(adventure as MutantWorld).player.health)*0.20
		(adventure as MutantWorld).player.take_damage(extra,self)
	if mutant_id=="ironjaw-abomination":label.text=display_name+"\n"+("ARMOURED" if armor_phase else "EXPOSED")+" / %d / %d HP"%[ceili(health),ceili(max_health)]

func _begin_special()->void:
	var world:=adventure as MutantWorld
	if not is_instance_valid(world):return
	if is_instance_valid(world.audio):world.audio.play("guardian_telegraph")
	special_cooldown=12.0;special_origin=global_position;special_target=world.player.global_position
	if mutant_id=="two-headed-tyrant":
		warning_remaining=0.9;hits_in_special=2;world.show_mutant_warning(self,special_target,9.0,"TWIN CONES")
	elif mutant_id=="rex-raptor-chimera":
		warning_remaining=1.0;special_target=world.player.global_position-world.player.global_transform.basis.z*9.0;world.show_mutant_warning(self,special_target,3.5,"VEIL / POUNCE")
	elif mutant_id=="abyss-splicer":
		warning_remaining=1.0;hazard_positions.clear();var count:=5 if health/max_health<0.40 else 3
		for i in count:
			var angle:=TAU*float(i)/float(count);hazard_positions.append(world.player.global_position+Vector3(cos(angle)*4.5,0,sin(angle)*4.5))
		world.show_mutant_pools(self,hazard_positions,3.0,1.0)
	elif mutant_id=="ironjaw-abomination":
		warning_remaining=1.0;world.show_mutant_warning(self,world.player.global_position,5.0,"CRUSHING SLAM")
	elif mutant_id=="void-stalker":
		warning_remaining=0.8;world.show_mutant_warning(self,world.player.global_position+Vector3(8,0,0),2.5,"RIFT DESTINATION")
	else:
		warning_remaining=1.2;world.show_mutant_warning(self,world.player.global_position,8.0,"FROST HOWL")

func _resolve_special()->void:
	var world:=adventure as MutantWorld
	if not is_instance_valid(world):return
	if is_instance_valid(world.audio):world.audio.play("mutant_special")
	var player:PlayerController=world.player
	var late:=health/max_health
	match mutant_id:
		"two-headed-tyrant":
			world.damage_mutant_cone(self,special_origin,special_target,9.0,hit_damage*0.75)
			if is_instance_valid(player):
				var escape:=player.global_position-special_origin;escape.y=0;special_target=player.global_position+escape.normalized()*4.0
				world.show_mutant_warning(self,special_target,9.0,"SECOND JAW")
				await get_tree().create_timer(0.35).timeout
				if is_instance_valid(self) and not dead:world.damage_mutant_cone(self,special_origin,special_target,9.0,hit_damage*0.75)
			special_cooldown=8.0 if late<0.35 else 12.0
		"rex-raptor-chimera":
			global_position=WorldNavigation.nearest(self,special_target)
			if late<0.30:
				world.show_mutant_warning(self,player.global_position+Vector3(0,0,3.0),2.5,"FEINT")
				await get_tree().create_timer(0.7).timeout
			world.show_mutant_warning(self,player.global_position,3.0,"POUNCE LINE")
			await get_tree().create_timer(1.2).timeout
			if is_instance_valid(self) and not dead and player.global_position.distance_to(global_position)<3.3:world._mutant_player_damage(hit_damage*1.5,self)
		"abyss-splicer":
			hazard_remaining=6.0;hazard_tick=1.0;special_cooldown=15.0
		"ironjaw-abomination":
			world.damage_mutant_ring(self,global_position,5.0,hit_damage*1.4)
			if late<0.30:world.damage_mutant_ring(self,global_position,7.0,hit_damage*0.65)
			special_cooldown=10.0
		"void-stalker":
			var target:=player.global_position+Vector3(7,0,0);global_position=WorldNavigation.nearest(self,target)
			var strikes:=6 if late<0.35 else 3
			for i in strikes:
				if i==3:global_position=WorldNavigation.nearest(self,player.global_position+Vector3(-7,0,0))
				world.show_mutant_warning(self,player.global_position,2.5,"RIFT STRIKE")
				await get_tree().create_timer(0.45).timeout
				if is_instance_valid(self) and not dead and player.global_position.distance_to(global_position)<2.8:world._mutant_player_damage(hit_damage*0.45,self)
			special_cooldown=12.0
		"frosthowl-leviathan":
			world.damage_mutant_ring(self,global_position,8.0,hit_damage)
			if player.global_position.distance_to(global_position)<8.0:world.apply_mutant_fracture(6.0)
			world.show_mutant_frost_zones(self,global_position,late<0.35)
			special_cooldown=16.0
	warning_mesh.hide();special_remaining=0.1

func take_damage(amount:float,from_companion:bool)->void:
	if dead or amount<=0:return
	var received:=amount
	if mutant_id=="ironjaw-abomination" and armor_phase:received*=0.30
	if from_companion:damage_from_companion+=received
	engaged=true;health=maxf(0,health-received)
	if is_instance_valid(adventure):adventure.show_damage(global_position+Vector3(0,3.4,0),received,from_companion)
	if health<=0:defeat()

func defeat()->void:
	if dead:return
	terminal_state="defeated";encounter_ended=true;dead=true;engaged=false;warning_mesh.hide();warning_ring.hide();collision_layer=0;velocity=Vector3.ZERO;visual.set_dead(true);label.text=display_name+"\nDefeated"
	var world:=adventure as MutantWorld
	if is_instance_valid(world):world.mutant_encounter_defeated(self)

func reset_without_rewards()->void:
	if encounter_ended:return
	terminal_state="reset";encounter_ended=true;dead=true;warning_mesh.hide();warning_ring.hide()
	var world:=adventure as MutantWorld
	if is_instance_valid(world):world.mutant_encounter_reset(self)

