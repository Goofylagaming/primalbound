class_name GearVisual
extends ActorVisual
## Lightweight original segmented armour, attached to the existing licensed rig.
var shown_loadout: Dictionary = {}
var mounts: Array[BoneAttachment3D] = []
var rendered_slots: Dictionary = {}
var guarding := false
var explorer_profile: Dictionary = {}
var profile_hair_attachment: BoneAttachment3D
var profile_hair_parts: Array[MeshInstance3D] = []
var profile_base_materials: Dictionary = {}
var default_model_scale := Vector3.ONE * 0.94

func configure(role: String,tint_override:Color=Color.WHITE) -> void:
	if role!="human":
		super.configure(role,tint_override)
		return
	# The unhooded scout leaves the face clear for the authored helmets.
	super.configure("keeper")
	kind="human"
	default_model_scale = model.scale
	clips["guard"]="Blocking"
	clips["sword"]="1H_Melee_Attack_Slice_Horizontal"
	clips["spear"]="2H_Melee_Attack_Stab"
	# Choose a real imported ranged clip if available, with a valid throw fallback.
	clips["ranged"]="1H_Melee_Attack_Stab"
	clips["magic"]="1H_Melee_Attack_Stab"
	for clip in animator.get_animation_list():
		if "Ranged" in clip and "Shoot" in clip:
			clips["ranged"]=clip
		if ("Cast" in clip or "Magic" in clip) and not ("Walk" in clip or "Run" in clip):
			clips["magic"]=clip

func set_equipped(_value: bool) -> void:
	# Legacy spear visibility is not the M7 equipment source of truth.
	pass

func _material(color: Color, metal: bool=false) -> StandardMaterial3D:
	var mat:=StandardMaterial3D.new()
	mat.albedo_color=color
	mat.roughness=0.42 if metal else 0.85
	mat.metallic=0.65 if metal else 0.0
	return mat

func _box(parent: Node3D, position: Vector3, size: Vector3, color: Color, metal: bool=false) -> MeshInstance3D:
	var mesh:=MeshInstance3D.new()
	var shape:=BoxMesh.new();shape.size=size
	mesh.mesh=shape;mesh.position=position;mesh.material_override=_material(color,metal)
	parent.add_child(mesh)
	return mesh

func _cylinder(parent: Node3D, p: Vector3, radius: float, height: float, color: Color) -> MeshInstance3D:
	var mesh:=MeshInstance3D.new()
	var shape:=CylinderMesh.new();shape.top_radius=radius;shape.bottom_radius=radius;shape.height=height;shape.radial_segments=12
	mesh.mesh=shape;mesh.position=p;mesh.material_override=_material(color)
	parent.add_child(mesh)
	return mesh

func _mount(slot: String, bone: String, rest_axes: bool=true) -> Node3D:
	var attachment:=BoneAttachment3D.new()
	attachment.name="Equipment_"+slot+"_"+bone.replace(".","_")
	attachment.bone_name=bone
	skeleton.add_child(attachment)
	mounts.append(attachment)
	var root:=Node3D.new()
	attachment.add_child(root)
	if rest_axes: root.basis=skeleton.get_bone_global_rest(skeleton.find_bone(bone)).basis.inverse()
	if not rendered_slots.has(slot): rendered_slots[slot]=[]
	rendered_slots[slot].append(attachment)
	return root

func apply_loadout(value: Dictionary) -> void:
	if shown_loadout==value: return
	shown_loadout=value.duplicate(true)
	for attachment in mounts:
		if is_instance_valid(attachment): attachment.free()
	mounts.clear();rendered_slots.clear()
	weapon=null
	for slot in GearCatalog.SLOTS:
		var data:=GearCatalog.item(str(value.get(slot,"")))
		if data.is_empty(): continue
		var rank:=clampi(int(data.rank),0,2)
		var tier:=int(data.get("tier",rank+1))
		var color: Color=[Color("76583c"),Color("d4c393"),Color("819aa1")][rank].lightened(minf(0.22,float(maxi(0,tier-3))*0.02))
		var trim: Color=[Color("b5965e"),Color("8a6546"),Color("d9ab56")][rank]
		var metal:=tier>=3
		var root: Node3D
		match slot:
			"main":
				root=_mount(slot,"handslot.r",false)
				weapon=root
				var family:=str(data.get("visual_family",data.kind))
				if data.get("class","")=="ranged":
					_build_ranged(root,family,color,trim)
				elif data.get("class","")=="magic":
					_build_magic(root,family,color,trim)
				elif family in ["blade","dagger","curved","greatsword"]:
					var blade_len:=0.62 if family=="dagger" else (1.22 if family=="greatsword" else 0.92)
					_cylinder(root,Vector3(0,-0.06,0),0.045,0.30,Color("493c2e"))
					_box(root,Vector3(0,0.13,0),Vector3(0.38,0.06,0.10),trim,metal)
					var blade:=_box(root,Vector3(0,0.28+blade_len*0.45,0),Vector3(0.11+rank*0.02,blade_len,0.045),color,metal)
					if family=="curved":blade.rotation.z=-0.12
					_box(root,Vector3(0,-0.23,0),Vector3(0.09,0.08,0.09),trim,metal)
				elif family in ["axe","hammer","mace"]:
					_cylinder(root,Vector3(0,0.35,0),0.045,1.15,Color("60452f"))
					if family=="axe":
						_box(root,Vector3(0.18,0.88,0),Vector3(0.42,0.34,0.10),color,metal)
					elif family=="hammer":
						_box(root,Vector3(0,0.88,0),Vector3(0.52,0.24,0.24),color,metal)
					else:
						_cylinder(root,Vector3(0,0.88,0),0.18,0.34,color)
						for y in [0.76,0.88,1.0]: _cylinder(root,Vector3(0,y,0),0.2,0.05,trim)
				elif family in ["spear","halberd"]:
					_cylinder(root,Vector3(0,0.32,0),0.038,2.0,Color("60452f"))
					var tip:=MeshInstance3D.new()
					var prism:=PrismMesh.new()
					prism.size=Vector3(0.22 if family=="spear" else 0.38,0.42 if family=="spear" else 0.56,0.10)
					tip.mesh=prism;tip.position.y=1.53;tip.material_override=_material(color,metal);root.add_child(tip)
					if family=="halberd": _box(root,Vector3(0.22,1.35,0),Vector3(0.36,0.32,0.08),trim,metal)
				else:
					_cylinder(root,Vector3(0,0.32,0),0.038,1.9,Color("60452f"))
			"off":
				root=_mount(slot,"handslot.l",false)
				if data.get("class","")=="magic":
					_build_magic_focus(root,str(data.get("visual_family",data.kind)),color,trim)
				else:
					# Shield normal points out of the grip. Round silhouette stays readable in combat.
					var disk:=_cylinder(root,Vector3(0,0.20,-0.05),0.34+rank*0.025,0.075,color)
					disk.rotation.x=PI/2
					var rim:=MeshInstance3D.new();var torus:=TorusMesh.new()
					torus.inner_radius=0.315+rank*0.025;torus.outer_radius=0.36+rank*0.025;torus.rings=24;torus.ring_segments=6
					rim.mesh=torus;rim.rotation.x=PI/2;rim.position=Vector3(0,0.20,-0.05);rim.material_override=_material(trim,metal);root.add_child(rim)
					_box(root,Vector3(0,0.20,-0.10),Vector3(0.09,0.49,0.045),trim,metal)
					_box(root,Vector3(0,0.20,-0.10),Vector3(0.49,0.09,0.045),trim,metal)
			"head":
				root=_mount(slot,"head")
				_box(root,Vector3(0,0.88,0),Vector3(1.10,0.17,1.02),color,metal)
				for x in [-0.54,0.54]: _box(root,Vector3(x,0.54,-0.08),Vector3(0.11,0.60,0.86),color,metal)
				_box(root,Vector3(0,0.52,-0.49),Vector3(1.00,0.64,0.09),color,metal)
				_box(root,Vector3(0,0.76,0.51),Vector3(1.14,0.09,0.08),trim,metal)
				if rank>0: _box(root,Vector3(0,1.00,-0.02),Vector3(0.13,0.12,0.87),trim,metal)
			"chest":
				root=_mount(slot,"chest")
				_box(root,Vector3(0,-0.12,0.33),Vector3(0.72,0.61,0.13),color,metal)
				_box(root,Vector3(0,-0.12,-0.31),Vector3(0.72,0.61,0.11),color,metal)
				_box(root,Vector3(0,-0.35,0.405),Vector3(0.74,0.065,0.04),trim,metal)
				_box(root,Vector3(0,-0.07,0.405),Vector3(0.08,0.42,0.04),trim,metal)
				for side in ["l","r"]:
					root=_mount(slot,"upperarm."+side)
					_box(root,Vector3(0.08 if side=="l" else -0.08,0.02,0),Vector3(0.38+rank*0.035,0.18,0.40),color,metal)
			"hands":
				for side in ["l","r"]:
					root=_mount(slot,"lowerarm."+side,false)
					_box(root,Vector3(0,0.18,0),Vector3(0.24,0.29,0.28),color,metal)
					_box(root,Vector3(0,0.27,0),Vector3(0.26,0.04,0.30),trim,metal)
			"legs":
				for side in ["l","r"]:
					root=_mount(slot,"lowerleg."+side,false)
					_box(root,Vector3(0,0.07,-0.035),Vector3(0.28,0.22,0.28),color,metal)
			"boots":
				for side in ["l","r"]:
					root=_mount(slot,"foot."+side)
					_box(root,Vector3(0,-0.045,0.07),Vector3(0.34,0.18,0.44),color,metal)
					_box(root,Vector3(0,-0.09,0.07),Vector3(0.35,0.04,0.45),trim,metal)
	_refresh_profile_hair()

func apply_explorer_profile(profile: Dictionary) -> void:
	explorer_profile = M31State.normalize_profile(profile)
	if is_instance_valid(model):
		var body_scale := Vector3.ONE
		match str(explorer_profile.body):
			"lean": body_scale = Vector3(0.94, 1.00, 0.94)
			"broad": body_scale = Vector3(1.04, 0.96, 1.04)
		model.scale = default_model_scale * body_scale
	if is_instance_valid(skeleton):
		var head_index := skeleton.find_bone("head")
		if head_index >= 0:
			var head_scale := Vector3.ONE
			match str(explorer_profile.face):
				"soft": head_scale = Vector3(1.04, 1.02, 1.04)
				"angular": head_scale = Vector3(0.96, 1.04, 0.96)
			skeleton.set_bone_pose_scale(head_index, head_scale)
		_apply_skin_tint()
		_build_profile_hair()
	_refresh_profile_hair()

func _apply_skin_tint() -> void:
	var tones := {
		"warm": Color(1.0, 1.0, 1.0),
		"tan": Color(0.93, 0.86, 0.78),
		"deep": Color(0.80, 0.72, 0.65)
	}
	var tint: Color = tones.get(str(explorer_profile.get("skin", "warm")), Color.WHITE)
	for mesh in meshes:
		if not is_instance_valid(mesh) or str(mesh.name) != "Rogue_Head":
			continue
		for surface in range(mesh.mesh.get_surface_count()):
			var key := "%s:%d" % [str(mesh.get_path()), surface]
			if not profile_base_materials.has(key):
				var active := mesh.get_active_material(surface) as StandardMaterial3D
				if active == null:
					continue
				profile_base_materials[key] = active.duplicate()
			var material := (profile_base_materials[key] as StandardMaterial3D).duplicate() as StandardMaterial3D
			material.albedo_color *= tint
			mesh.set_surface_override_material(surface, material)

func _profile_hair_material() -> StandardMaterial3D:
	var colors := {
		"dark": Color("302820"),
		"chestnut": Color("6d452a"),
		"blond": Color("d6b568"),
		"silver": Color("b9c0bb")
	}
	return _material(colors.get(str(explorer_profile.get("hair_color", "chestnut")), Color("6d452a")))

func _build_profile_hair() -> void:
	if is_instance_valid(profile_hair_attachment) or not is_instance_valid(skeleton):
		return
	var head_index := skeleton.find_bone("head")
	if head_index < 0:
		return
	profile_hair_attachment = BoneAttachment3D.new()
	profile_hair_attachment.name = "ExplorerProfileHair"
	profile_hair_attachment.bone_name = "head"
	skeleton.add_child(profile_hair_attachment)
	var cap := MeshInstance3D.new()
	cap.name = "ProfileHairCap"
	var cap_mesh := SphereMesh.new()
	cap_mesh.radius = 0.125
	cap_mesh.height = 0.10
	cap_mesh.radial_segments = 12
	cap_mesh.rings = 6
	cap.mesh = cap_mesh
	cap.position = Vector3(0, 0.09, 0)
	profile_hair_attachment.add_child(cap)
	profile_hair_parts.append(cap)
	var swept := MeshInstance3D.new()
	swept.name = "ProfileHairSweep"
	var sweep_mesh := SphereMesh.new()
	sweep_mesh.radius = 0.065
	sweep_mesh.height = 0.16
	sweep_mesh.radial_segments = 10
	sweep_mesh.rings = 5
	swept.mesh = sweep_mesh
	swept.position = Vector3(0.07, 0.08, 0.01)
	profile_hair_attachment.add_child(swept)
	profile_hair_parts.append(swept)
	var tail := MeshInstance3D.new()
	tail.name = "ProfileHairTail"
	var tail_mesh := CapsuleMesh.new()
	tail_mesh.radius = 0.045
	tail_mesh.height = 0.24
	tail.mesh = tail_mesh
	tail.position = Vector3(0, -0.08, -0.12)
	profile_hair_attachment.add_child(tail)
	profile_hair_parts.append(tail)
	_refresh_profile_hair()

func _refresh_profile_hair() -> void:
	if not is_instance_valid(profile_hair_attachment):
		return
	var helmet_equipped := not str(shown_loadout.get("head", "")).is_empty()
	profile_hair_attachment.visible = not helmet_equipped
	var style := str(explorer_profile.get("hair", "short"))
	if profile_hair_parts.size() >= 3:
		profile_hair_parts[0].visible = true
		profile_hair_parts[1].visible = style == "swept"
		profile_hair_parts[2].visible = style == "tied"
	var material := _profile_hair_material()
	for part in profile_hair_parts:
		if is_instance_valid(part):
			part.material_override = material.duplicate()

func set_guard(value: bool) -> void:
	if guarding==value: return
	guarding=value
	if guarding:
		action_clock=0
		_play("guard",1.0)
	else: cancel_action()

func _physics_process(delta: float) -> void:
	if guarding:
		if not animator.is_playing() or current_state!="guard": _play("guard",1.0)
		return
	super._physics_process(delta)

func _build_ranged(root:Node3D,family:String,color:Color,trim:Color)->void:
	root.name="Ranged_"+family
	root.basis=skeleton.get_bone_global_rest(skeleton.find_bone("handslot.r")).basis.inverse()
	if family in ["latch","siege"]:root.rotate_x(PI/2)
	if family in ["reed","horizon"]:root.rotate_x(PI/2)
	if family in ["reed","horizon"]:
		var length:=1.25 if family=="reed" else 1.9
		for sign_y in [-1,1]:
			var limb:=_box(root,Vector3(0.12,sign_y*length*0.25,0),Vector3(0.065,length*0.55,0.075),color)
			limb.rotation.z=-sign_y*0.36
		_box(root,Vector3(-0.12,0,0),Vector3(0.018,length,0.018),Color("ebdfbf"))
		_box(root,Vector3.ZERO,Vector3(0.11,0.23,0.12),trim)
	elif family in ["latch","siege"]:
		var scale_factor:=1.3 if family=="siege" else 1.0
		_box(root,Vector3(0,0.28,0),Vector3(0.15,0.85,0.16)*scale_factor,color)
		_box(root,Vector3(0,0.58,0),Vector3(0.85,0.08,0.10)*scale_factor,trim)
		_box(root,Vector3(0,0.42,-0.09),Vector3(0.82,0.018,0.018)*scale_factor,Color("ebdfbf"))
		if family=="siege":
			for x in [-0.45,0.45]:_cylinder(root,Vector3(x,0.58,0),0.10,0.10,trim)
	elif family=="shard":
		_box(root,Vector3(0,0.18,0),Vector3(0.07,0.50,0.04),color,true)
		_box(root,Vector3(0,-0.12,0),Vector3(0.10,0.18,0.08),trim)
	elif family=="talon":
		_cylinder(root,Vector3(0,0.15,0),0.035,0.65,trim)
		var head:=_box(root,Vector3(0.13,0.42,0),Vector3(0.32,0.22,0.065),color,true);head.rotation.z=-0.3
	else:
		_cylinder(root,Vector3(0,0.4,0),0.025,1.6,trim)
		var tip:=MeshInstance3D.new();var shape:=PrismMesh.new();shape.size=Vector3(0.16,0.34,0.07);tip.mesh=shape;tip.position.y=1.3;tip.material_override=_material(color,true);root.add_child(tip)
	# A visible ammunition case follows the chest for every ranged loadout.
	var quiver:=_mount("ammunition","chest")
	_box(quiver,Vector3(0.35,-0.1,-0.44),Vector3(0.24,0.65,0.22),Color("594c36"))
	for x in [0.28,0.35,0.42]:_cylinder(quiver,Vector3(x,0.27,-0.44),0.018,0.42,trim)


func _build_magic(root:Node3D,family:String,color:Color,trim:Color)->void:
	root.name="Magic_"+family
	var length:float=0.72 if family=="wand" else (0.95 if family in ["sceptre","rod"] else (1.75 if family=="staff" else 2.0))
	_cylinder(root,Vector3(0,length*0.35,0),0.038 if family=="wand" else 0.05,length,Color("55406f"))
	if family in ["sceptre","rod","staff","warstaff"]:
		for y in [0.15,length*0.45]:_cylinder(root,Vector3(0,y,0),0.07,0.06,trim)
	var orb:=MeshInstance3D.new()
	var sphere:=SphereMesh.new()
	sphere.radius=0.13 if family!="warstaff" else 0.19
	sphere.height=sphere.radius*2.0
	orb.mesh=sphere
	orb.position=Vector3(0,length*0.88,0)
	var mat:=_material(color,true)
	mat.emission_enabled=true
	mat.emission=color*0.9
	orb.material_override=mat
	root.add_child(orb)
	if family=="warstaff":
		for x in [-0.18,0.18]:_box(root,Vector3(x,length*0.78,0),Vector3(0.06,0.44,0.06),trim,true)

func _build_magic_focus(root:Node3D,family:String,color:Color,trim:Color)->void:
	root.name="MagicFocus_"+family
	if family=="grimoire":
		_box(root,Vector3(0,0.16,0),Vector3(0.42,0.52,0.11),Color("433451"))
		_box(root,Vector3(0,0.16,-0.065),Vector3(0.34,0.44,0.025),trim,true)
	else:
		var orb:=MeshInstance3D.new()
		var sphere:=SphereMesh.new()
		sphere.radius=0.23
		sphere.height=0.46
		orb.mesh=sphere
		orb.position=Vector3(0,0.22,0)
		var mat:=_material(color,true)
		mat.emission_enabled=true
		mat.emission=color*1.2
		orb.material_override=mat
		root.add_child(orb)
