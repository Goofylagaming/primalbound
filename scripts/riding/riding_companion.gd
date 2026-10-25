class_name RidingCompanion
extends SquadCompanion
var ridden := false
var ride_moving := false
var ride_destination := Vector3.ZERO
var manual_ride_direction := Vector3.ZERO
var ride_speed := 11.0
var saddle_root: Node3D
var camera_focus: Node3D
var interaction_label: Label3D
var saddle_bone := -1
var stalled_time := 0.0

func configure_profile(profile: Dictionary) -> void:
	super.configure_profile(profile)
	# Prototype raptor mounts are consistently ride-sized, on foot and mounted.
	_visual_root.scale=Vector3.ONE*(1.45 if companion_id!="cinder" else 1.0)
	ride_speed={"ember":11.0,"cinder":10.5,"tide":12.0}.get(companion_id,11.0)
	saddle_bone=_visual_root.skeleton.find_bone("Torso") if is_instance_valid(_visual_root.skeleton) else -1
	if not is_instance_valid(saddle_root):
		saddle_root=Node3D.new();saddle_root.name="TrailSaddle";add_child(saddle_root)
		_build_saddle()
		camera_focus=Node3D.new();camera_focus.name="RiderCameraFocus";add_child(camera_focus)
		interaction_label=Label3D.new();interaction_label.name="CompanionInteractionPrompt"
		interaction_label.billboard=BaseMaterial3D.BILLBOARD_ENABLED
		interaction_label.font_size=30;interaction_label.pixel_size=0.009
		interaction_label.outline_size=7;interaction_label.modulate=PrimalPalette.AMBER_PALE
		add_child(interaction_label)
	saddle_root.scale=Vector3.ONE*(1.35 if companion_id=="cinder" else 1.0)
	interaction_label.position.y=3.5 if companion_id=="cinder" else 2.2
	camera_focus.position.y=1.35 if companion_id=="cinder" else 0.65
	_update_saddle()
	update_collision()
	if is_instance_valid(player) and player.state is RidingState:
		saddle_root.visible=(player.state as RidingState).saddled_companions.has(companion_id)

func _build_saddle() -> void:
	var art:=WorldArt.new();saddle_root.add_child(art)
	art.box(saddle_root,Vector3(0,-0.05,0),Vector3(0.74,0.13,0.80),Color("354b3d"))
	art.box(saddle_root,Vector3(0,0.04,0),Vector3(0.53,0.12,0.58),Color("795337"))
	for z in [-0.31,0.31]:
		art.box(saddle_root,Vector3(0,0.13,z),Vector3(0.59,0.18,0.09),Color("9c7647"))
	for x in [-0.35,0.35]:
		art.box(saddle_root,Vector3(x,-0.22,0),Vector3(0.05,0.37,0.12),Color("684a30"))
		art.box(saddle_root,Vector3(x,-0.41,0.025),Vector3(0.15,0.045,0.21),Color("c9a965"))
		art.box(saddle_root,Vector3(x,0,-0.21),Vector3(0.08,0.09,0.09),Color("c9a965"))

func _update_saddle() -> void:
	if not is_instance_valid(saddle_root): return
	if saddle_bone<0 or not is_instance_valid(_visual_root.skeleton):
		var profile:=_creature_visual_profile()
		if not profile.is_empty():
			var anchor:Vector3=profile.get("mount_anchor",Vector3(0,1.2,0.12))
			saddle_root.position=anchor*_visual_root.scale.x
		else:
			saddle_root.position=Vector3(0,1.2,0.12)
		return
	var skeleton:=_visual_root.skeleton
	var anchor:=to_local(skeleton.to_global(skeleton.get_bone_global_pose(saddle_bone).origin))
	saddle_root.position=anchor+Vector3(0,0.30 if companion_id=="cinder" else 0.23,0.05)

func _process(_delta: float) -> void:
	_update_saddle()
	if ridden: sync_rider()

func sync_rider() -> void:
	if not ridden or not is_instance_valid(player): return
	player.global_position=global_position
	player.rotation.y=rotation.y
	player.velocity=velocity
	var visual:=player._visual_root as RidingVisual
	visual.global_basis=global_basis.orthonormalized()
	visual.global_position=saddle_root.global_position+Vector3(0,0.12,0)-visual.global_basis*visual.seat_hip_offset

func ride_to(point: Vector3) -> void:
	if not ridden or not point.is_finite(): return
	manual_ride_direction=Vector3.ZERO
	ride_destination=WorldNavigation.nearest(self,point)
	_agent.target_position=ride_destination
	ride_moving=true;stalled_time=0

func ride_manual(direction: Vector3) -> void:
	if not ridden: return
	manual_ride_direction=direction.limit_length(1.0)
	ride_moving=not manual_ride_direction.is_zero_approx()
	stalled_time=0

func stop_ride() -> void:
	manual_ride_direction=Vector3.ZERO
	ride_moving=false;velocity.x=0;velocity.z=0

func _physics_process(delta: float) -> void:
	if ridden:
		pending_hit=null
		var desired:=Vector3.ZERO
		if not manual_ride_direction.is_zero_approx():
			desired=manual_ride_direction*ride_speed
			rotation.y=lerp_angle(rotation.y,atan2(-desired.x,-desired.z),minf(1,delta*10))
		elif ride_moving:
			var direction:=WorldNavigation.direction(self,_agent)
			var distance:=Vector2(ride_destination.x-global_position.x,ride_destination.z-global_position.z).length()
			if distance<0.55 or _agent.is_navigation_finished(): stop_ride()
			else:
				desired=direction*minf(ride_speed,distance/maxf(delta,0.001))
				if desired.length_squared()>0.001: rotation.y=lerp_angle(rotation.y,atan2(-desired.x,-desired.z),minf(1,delta*10))
		if not manual_ride_direction.is_zero_approx():
			var horizontal := Vector2(velocity.x,velocity.z).move_toward(Vector2(desired.x,desired.z),32*delta)
			velocity.x=horizontal.x;velocity.z=horizontal.y
		else:
			velocity.x=move_toward(velocity.x,desired.x,32*delta)
			velocity.z=move_toward(velocity.z,desired.z,32*delta)
		velocity.y=-0.1 if is_on_floor() else velocity.y-_gravity*delta
		var old_position:=global_position
		move_and_slide()
		if ride_moving and manual_ride_direction.is_zero_approx() and global_position.distance_to(old_position)<0.003: stalled_time+=delta
		else: stalled_time=0
		if stalled_time>1.5:
			stop_ride();player.emit_status("Mount cannot reach that spot. Choose another point on the path.")
		_visual_root.locomotion(Vector2(velocity.x,velocity.z).length())
		sync_rider()
		return
	if is_instance_valid(player) and player.adventure.companion_menu_open:
		pending_hit=null;velocity=Vector3.ZERO
		_visual_root.locomotion(0)
		return
	super._physics_process(delta)

func ride_shape() -> CapsuleShape3D:
	var shape:=CapsuleShape3D.new()
	var profile:=_creature_visual_profile()
	if not profile.is_empty():
		var collision:Dictionary=profile.get("collision_profile",{})
		var scale_factor:=_visual_root.scale.x if is_instance_valid(_visual_root) else 1.0
		shape.radius=clampf(float(collision.get("radius",0.55))*scale_factor,0.32,1.5)
		shape.height=clampf(float(collision.get("height",1.8))*scale_factor,1.5,5.2)
	else:
		shape.radius=0.65
		shape.height=3.9 if companion_id=="cinder" else 2.9
	return shape

func update_collision() -> void:
	var collision:=get_node("RaptorCollision") as CollisionShape3D
	var shape:=ride_shape()
	if not ridden:
		shape.height=maxf(1.45,shape.height*0.68) if not _creature_visual_profile().is_empty() else (2.7 if companion_id=="cinder" else 1.65)
	collision.shape=shape
	collision.position=Vector3(0,shape.height/2,0)

func _creature_visual_profile()->Dictionary:
	for property in get_property_list():
		if str(property.get("name",""))!="creature_record":continue
		var record:Variant=get("creature_record")
		if record is Dictionary:
			var species_id:=str(record.get("species_id",""))
			if not species_id.is_empty():return CreatureVisualCatalog.visual_profile(species_id)
	return {}
