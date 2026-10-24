class_name RidingPlayer
extends SquadPlayer
var mounted := false
var travel_input: TravelInput
var keyboard_direction := Vector3.ZERO
var keyboard_active := false

func _ready() -> void:
	super._ready()
	travel_input = TravelInput.new()
	travel_input.name = "KeyboardTravel"
	travel_input.actor = self
	add_child(travel_input)

func stop_keyboard_motion() -> void:
	keyboard_direction = Vector3.ZERO
	if not keyboard_active:
		return
	keyboard_active = false
	_stop_moving()
	if mounted and is_instance_valid(adventure) and is_instance_valid(adventure.companion):
		(adventure.companion as RidingCompanion).stop_ride()

func manual_movement_direction() -> Vector3:
	return keyboard_direction

func _prepare_keyboard_motion() -> void:
	var direction := travel_input.direction() if is_instance_valid(travel_input) else Vector3.ZERO
	if direction.is_zero_approx():
		stop_keyboard_motion()
		return
	if not keyboard_active:
		# Cancel gathering, queued damage, guard and companion casts once, not every frame.
		super.cancel_action()
		keyboard_active = true
	keyboard_direction = direction
	if is_instance_valid(adventure.marker):
		adventure.marker.hide()
	if mounted:
		(adventure.companion as RidingCompanion).ride_manual(direction)


func _create_visual() -> void:
	_visual_root=RidingVisual.new()
	_visual_root.name="MountedExplorerVisual"
	add_child(_visual_root)
	_visual_root.configure("human")
	sync_equipment()

func _physics_process(delta: float) -> void:
	_prepare_keyboard_motion()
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
	emit_status("Riding / %s to dismount" % M31Controls.key_label("interact"))

func cancel_action() -> void:
	if is_instance_valid(travel_input): travel_input.clear()
	super.cancel_action()
	if mounted and is_instance_valid(adventure) and is_instance_valid(adventure.companion):
		(adventure.companion as RidingCompanion).stop_ride()

func is_moving() -> bool:
	return keyboard_active or ((adventure.companion as RidingCompanion).ride_moving if mounted else super.is_moving())

func get_destination() -> Vector3:
	return (adventure.companion as RidingCompanion).ride_destination if mounted else super.get_destination()

func request_interaction(target: Node) -> void:
	if mounted: emit_status("Press %s to dismount before gathering or using a town service." % M31Controls.key_label("interact"));return
	super.request_interaction(target)

func attack(enemy: Node3D) -> void:
	if mounted: emit_status("Dismount with %s before attacking. Mounts are for travel." % M31Controls.key_label("interact"));return
	super.attack(enemy)

func set_guard(held: bool) -> bool:
	if mounted and held: return false
	var accepted := super.set_guard(held)
	if held and accepted and is_instance_valid(travel_input):
		travel_input.clear()
	return accepted

func take_damage(amount: float, attacker: Node3D=null) -> void:
	# The rider keeps normal health/armour rules, never mounted invulnerability.
	super.take_damage(amount,attacker)
