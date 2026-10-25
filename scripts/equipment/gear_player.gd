class_name GearPlayer
extends RosterPlayerController
var guard := 100.0
var guarding := false
var guard_broken := 0.0
var guard_regen_delay := 0.0
var blocked_hits := 0

func _create_visual() -> void:
	_visual_root=GearVisual.new()
	_visual_root.name="EquippedExplorer"
	add_child(_visual_root)
	_visual_root.configure("human")
	sync_equipment()

func sync_equipment() -> void:
	if state is GearState and is_instance_valid(_visual_root):
		(_visual_root as GearVisual).apply_loadout((state as GearState).loadout)

func combat_reach() -> float:
	return float((state as GearState).main_item().get("reach",1.9))
func combat_hit_reach() -> float: return combat_reach()+0.3
func combat_interval() -> float:
	return float((state as GearState).main_item().get("interval",0.8))
func combat_hit_delay() -> float: return combat_interval()*0.4
func combat_animation() -> String:
	return str((state as GearState).main_item().get("animation",(state as GearState).main_item().get("kind","unarmed")))

func set_guard(held: bool) -> bool:
	if not held:
		guarding=false
		if is_instance_valid(_visual_root): (_visual_root as GearVisual).set_guard(false)
		return true
	var was_guarding:=guarding
	if guard_broken>0 or guard<10 or not state is GearState or (state as GearState).shield_block()<=0: return false
	if not is_instance_valid(adventure) or adventure.transitioning or get_tree().paused: return false
	if adventure.hud.modal.visible or adventure.hud.atlas_panel.visible or adventure.hud.gear_panel.visible: return false
	_stop_moving();gathering=false;action_token+=1;_pending_interactable=null;pending_hit=null
	if is_instance_valid(combat_target): face_point(combat_target.global_position)
	guarding=true
	(_visual_root as GearVisual).set_guard(true)
	if not was_guarding and is_instance_valid(adventure) and is_instance_valid(adventure.audio):adventure.audio.play("melee_ability")
	return true

func resolve_combat_hit(target:Node3D)->void:
	if not is_instance_valid(target) or bool(target.get("dead")):return
	super.resolve_combat_hit(target)
	if is_instance_valid(adventure) and is_instance_valid(adventure.audio):adventure.audio.play("melee_hit")

func cancel_action() -> void:
	set_guard(false)
	super.cancel_action()

func _input(event: InputEvent) -> void:
	if event is InputEventKey and not event.echo and M31Controls.matches_event(event,"guard"):
		if not event.pressed: set_guard(false)
		elif not set_guard(true): emit_status("Shield guard unavailable. Equip sword + shield, then hold %s outside menus." % M31Controls.key_label("guard"))
		get_viewport().set_input_as_handled()

func _notification(what: int) -> void:
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT: set_guard(false)

func _physics_process(delta: float) -> void:
	guard_broken=maxf(0,guard_broken-delta)
	guard_regen_delay=maxf(0,guard_regen_delay-delta)
	if guarding:
		guard=maxf(0,guard-delta*14)
		guard_regen_delay=0.8
		pending_hit=null
		attack_cooldown=maxf(0,attack_cooldown-delta)
		velocity.x=0;velocity.z=0
		velocity.y=-0.1 if is_on_floor() else velocity.y-24*delta
		move_and_slide()
		if guard<=0: _break_guard()
		return
	if guard_broken<=0 and guard_regen_delay<=0: guard=minf(100,guard+delta*24)
	super._physics_process(delta)

func _break_guard() -> void:
	set_guard(false)
	guard_broken=1.5
	guard_regen_delay=1.5
	emit_status("Guard broken! Move away; release and press %s again after recovery." % M31Controls.key_label("guard"))

func take_damage(amount: float, attacker: Node3D=null) -> void:
	if amount<=0: return
	if guarding and is_instance_valid(attacker) and not is_instance_valid(combat_target): combat_target=attacker
	if guarding and guard_broken<=0 and is_instance_valid(attacker):
		var direction:=attacker.global_position-global_position;direction.y=0
		var forward: Vector3=-global_transform.basis.z;forward.y=0
		if direction.length_squared()>0.001 and forward.normalized().dot(direction.normalized())>=0.5:
			var cost:=maxf(8,amount*0.7)
			if guard>=cost:
				guard-=cost;guard_regen_delay=0.8;blocked_hits+=1
				super.take_damage(amount*(1.0-(state as GearState).shield_block()),attacker)
				if guard<=0: _break_guard()
				return
			guard=0;_break_guard()
	super.take_damage(amount,attacker)

func take_area_damage(amount: float, attacker: Node3D=null) -> void:
	# Orange ground attacks bypass directional guard; dodging still matters.
	if guarding and is_instance_valid(attacker) and not is_instance_valid(combat_target): combat_target=attacker
	super.take_damage(amount,attacker)
