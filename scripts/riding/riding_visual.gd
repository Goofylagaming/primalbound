class_name RidingVisual
extends GearVisual
## Reuse the licensed seated pose; original equipment remains attached to the rig.
var riding := false
var seat_hip_offset := Vector3.ZERO

func set_riding(value: bool) -> void:
	riding=value
	guarding=false
	action_clock=0
	if riding:
		animator.play("Sit_Chair_Pose",0)
		animator.advance(0)
		animator.pause()
		current_state="riding"
		seat_hip_offset=to_local(skeleton.to_global(skeleton.get_bone_global_pose(skeleton.find_bone("hips")).origin))
	else:
		transform=Transform3D.IDENTITY
		_play("idle",1.0)
	_set_hand_visibility()

func _set_hand_visibility() -> void:
	for slot in ["main","off"]:
		for attachment in rendered_slots.get(slot,[]):
			if is_instance_valid(attachment): attachment.visible=not riding

func apply_loadout(value: Dictionary) -> void:
	super.apply_loadout(value)
	_set_hand_visibility()

func cancel_action() -> void:
	if not riding: super.cancel_action()

func _physics_process(delta: float) -> void:
	if not riding: super._physics_process(delta)
