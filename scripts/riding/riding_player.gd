class_name RidingPlayer
extends SquadPlayer
var mounted := false

func _create_visual() -> void:
	_visual_root=RidingVisual.new()
	_visual_root.name="MountedExplorerVisual"
	add_child(_visual_root)
	_visual_root.configure("human")
	sync_equipment()

func _physics_process(delta: float) -> void:
	if mounted:
		attack_cooldown=maxf(0,attack_cooldown-delta)
		guard=minf(100,guard+delta*24)
		guard_broken=maxf(0,guard_broken-delta)
		guard_regen_delay=maxf(0,guard_regen_delay-delta)
		pending_hit=null;combat_target=null
		return
	super._physics_process(delta)

func set_destination(point: Vector3) -> void:
	if not mounted: super.set_destination(point);return
	cancel_action()
	(adventure.companion as RidingCompanion).ride_to(point)
	destination_changed.emit(point)
	emit_status("Riding / F to dismount")

func cancel_action() -> void:
	super.cancel_action()
	if mounted and is_instance_valid(adventure) and is_instance_valid(adventure.companion):
		(adventure.companion as RidingCompanion).stop_ride()

func is_moving() -> bool:
	return (adventure.companion as RidingCompanion).ride_moving if mounted else super.is_moving()

func get_destination() -> Vector3:
	return (adventure.companion as RidingCompanion).ride_destination if mounted else super.get_destination()

func request_interaction(target: Node) -> void:
	if mounted: emit_status("Press F to dismount before gathering or using a town service.");return
	super.request_interaction(target)

func attack(enemy: Node3D) -> void:
	if mounted: emit_status("Dismount with F before attacking. Mounts are for travel.");return
	super.attack(enemy)

func set_guard(held: bool) -> bool:
	if mounted and held: return false
	return super.set_guard(held)

func take_damage(amount: float, attacker: Node3D=null) -> void:
	# The rider keeps normal health/armour rules, never mounted invulnerability.
	super.take_damage(amount,attacker)
