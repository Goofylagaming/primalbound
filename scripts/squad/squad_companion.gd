class_name SquadCompanion
extends RosterCompanionController
## Casts use a navigation approach, then a cancellable wind-up and a range/LOS check.
const TacticalOrders = preload("res://scripts/shared_core/companion_tactics.gd")
var skill_id := ""
var skill_phase := ""
var skill_clock := 0.0
var skill_deadline := 0.0
var skill_target: SquadEnemy
var skill_serial := -1
var skill_hits := 0
# Actor-only orders, intentionally absent from every campaign snapshot.
var tactical_order: String = "assist"
var tactical_revision: int = 0

func configure_profile(profile: Dictionary) -> void:
	cancel_skill(false)
	tactical_order = "assist"
	tactical_revision += 1
	super.configure_profile(profile)

func set_tactical_order(order: String) -> bool:
	if not TacticalOrders.valid(order):
		return false
	if tactical_order == order:
		return true
	cancel_skill(false)
	pending_hit = null
	hit_clock = 0.0
	tactical_order = order
	tactical_revision += 1
	return true

func allows_tactical_target(target: Variant) -> bool:
	# Default is deliberately additive: inherited range/LOS/cooldown checks
	# remain authoritative, so old games and default Assist are unchanged.
	if tactical_order == "assist":
		return true
	if tactical_order == "follow" or not is_instance_valid(player) or squad() == null:
		return false
	if not is_instance_valid(target) or not target is FrontierEnemy or target.dead:
		return false
	var world: Node = player.adventure
	if not is_instance_valid(world) or player.combat_target != target or not world.enemies.has(target):
		return false
	return TacticalOrders.allows(tactical_order, squad().companion_mode, bool(target.engaged), player.global_position.distance_to(target.global_position))

func squad() -> SquadState:
	return player.state as SquadState if is_instance_valid(player) else null

func cancel_skill(announce: bool=true) -> void:
	var had_skill := not skill_id.is_empty()
	skill_id="";skill_phase="";skill_clock=0;skill_deadline=0;skill_target=null
	pending_hit=null
	if had_skill and is_instance_valid(_visual_root): _visual_root.cancel_action()
	if had_skill and announce and is_instance_valid(player) and is_instance_valid(player.adventure):
		player.adventure.record_event("Companion skill cancelled; cooldown retained.")

func request_skill() -> bool:
	if not is_instance_valid(player) or squad()==null or not skill_id.is_empty(): return false
	var world: Node=player.adventure
	var target := player.combat_target as SquadEnemy
	if not world.command_available() or not is_instance_valid(target) or target.dead or not world.enemies.has(target): return false
	if squad().companion_mode!="assist" or not allows_tactical_target(target): return false
	if global_position.distance_to(player.global_position)>18 or player.global_position.distance_to(target.global_position)>16:
		world.record_event("Move closer to your companion and target before using a skill.");return false
	if companion_id=="ember" and not SquadCatalog.clear_sight(player,target):
		world.record_event("Pack Rally needs a visible target.");return false
	if not squad().start_skill(companion_id): return false
	skill_id=companion_id;skill_target=target;skill_serial=world.zone_serial
	skill_deadline=5.0;skill_clock=0;skill_phase="approach"
	pending_hit=null;attack_cooldown=maxf(attack_cooldown,0.5)
	world.record_event("%s: %s!" % [display_name,str(SquadCatalog.skill(skill_id).name)])
	return true

func _tick_skill(delta: float) -> bool:
	if skill_id.is_empty(): return false
	var world: Node=player.adventure
	skill_deadline-=delta
	if squad().companion_mode!="assist" or world.transitioning or world.zone_serial!=skill_serial or skill_deadline<=0:
		cancel_skill();return false
	if not is_instance_valid(skill_target) or skill_target.dead or player.combat_target!=skill_target or not allows_tactical_target(skill_target):
		cancel_skill();return false
	var reach := 3.1 if skill_id=="cinder" else 2.7
	var rally := skill_id=="ember"
	if skill_phase=="approach":
		if not rally and global_position.distance_to(skill_target.global_position)>reach:
			_move_to(skill_target.global_position,delta,1.9,true)
			return true
		if not rally and not SquadCatalog.clear_sight(self,skill_target):
			_move_to(skill_target.global_position,delta,0.7,true)
			return true
		skill_phase="windup"
		skill_clock=float(SquadCatalog.skill(skill_id).windup)
		var direction := skill_target.global_position-global_position
		rotation.y=atan2(-direction.x,-direction.z)
		_visual_root.action("attack",skill_clock+0.12)
	_move_to(global_position,delta,0.0,false)
	skill_clock-=delta
	if skill_clock>0: return true
	var id := skill_id
	var target := skill_target
	var landed := rally or (global_position.distance_to(target.global_position)<=reach+0.2 and SquadCatalog.clear_sight(self,target))
	skill_id="";skill_target=null;skill_phase="";skill_clock=0
	attack_cooldown=maxf(attack_cooldown,attack_interval)
	if not landed:
		world.record_event("%s missed: target moved out of reach." % str(SquadCatalog.skill(id).name));return true
	if rally:
		squad().rally_remaining=SquadCatalog.RALLY_DURATION
		world.record_event("PACK RALLY / +35% explorer and companion damage for 6s.")
	elif id=="cinder":
		target.stagger()
		target.take_damage(attack_power*squad().rally_multiplier()*2.0,true)
		world.record_event("BREAKER BITE / interrupted attack; %s stagger." % ("brief guardian" if target.boss else "1.5s"))
	else:
		target.hamstring()
		target.take_damage(attack_power*squad().rally_multiplier()*1.5,true)
		world.record_event("HAMSTRING / enemy movement halved for 4s.")
	skill_hits+=1
	if is_instance_valid(world.audio): world.audio.play("hit",-10)
	return true

func follow_destination(fighting: bool, enemy: Node3D) -> Vector3:
	if fighting and is_instance_valid(enemy):
		return enemy.global_position
	return player.global_position + player.global_transform.basis * Vector3(1.4,0,2.0)

func recovery_destination() -> Vector3:
	return player.global_position + Vector3(1.5,0.2,1.5)

func _physics_process(delta: float) -> void:
	if not is_instance_valid(player) or squad()==null or not is_instance_valid(_visual_root): return
	var world: Node=player.adventure
	if world.transitioning: cancel_skill(false);return
	_time+=delta
	_visual_root.locomotion(Vector2(velocity.x,velocity.z).length())
	attack_cooldown=maxf(0,attack_cooldown-delta)
	if _tick_skill(delta): return
	var enemy := player.combat_target as FrontierEnemy
	var fighting := squad().companion_mode=="assist" and is_instance_valid(enemy) and not enemy.dead and global_position.distance_to(player.global_position)<16 and allows_tactical_target(enemy)
	if not fighting:
		pending_hit=null
	elif is_instance_valid(pending_hit):
		hit_clock-=delta
		if hit_clock<=0:
			var target:=pending_hit
			pending_hit=null
			if not target.dead and player.combat_target==target and global_position.distance_to(target.global_position)<=2.9 and SquadCatalog.clear_sight(self,target):
				target.take_damage(attack_power*squad().rally_multiplier(),true)
	var destination: Vector3=follow_destination(fighting,enemy)
	if fighting and is_instance_valid(enemy) and not enemy.dead:
		if global_position.distance_to(destination)<=2.7 and attack_cooldown<=0 and SquadCatalog.clear_sight(self,enemy):
			attack_cooldown=attack_interval
			var direction:=destination-global_position
			rotation.y=atan2(-direction.x,-direction.z)
			_visual_root.action("attack",minf(0.8,attack_interval))
			pending_hit=enemy;hit_clock=minf(0.32,attack_interval*0.35)
	_move_to(destination,delta,2.2 if fighting else 1.4,false)

func _move_to(destination: Vector3,delta: float,stop_distance: float,force_follow: bool) -> void:
	if global_position.distance_to(player.global_position)>teleport_distance:
		cancel_skill(false)
		global_position=WorldNavigation.nearest(self,recovery_destination())+Vector3(0,0.1,0)
		velocity=Vector3.ZERO
	_target_refresh-=delta
	if _target_refresh<=0:
		_agent.target_position=WorldNavigation.nearest(self,destination)
		_target_refresh=0.15
	var offset:=destination-global_position;offset.y=0
	var distance:=offset.length()
	if force_follow or distance>stop_distance+1.2: following=true
	if distance<=stop_distance+0.05: following=false
	var desired:=Vector3.ZERO
	if following and distance>0.01:
		desired=WorldNavigation.direction(self,_agent)*move_speed
		if desired.length_squared()>0.001: rotation.y=lerp_angle(rotation.y,atan2(-desired.x,-desired.z),minf(1,delta*9))
	velocity.x=move_toward(velocity.x,desired.x,20*delta)
	velocity.z=move_toward(velocity.z,desired.z,20*delta)
	velocity.y=-0.1 if is_on_floor() else velocity.y-_gravity*delta
	move_and_slide()
