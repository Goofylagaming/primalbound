class_name ActorVisual
extends Node3D
## Imported skinned meshes and authored skeletal animations, isolated from gameplay.
var model: Node3D
var skeleton: Skeleton3D
var animator: AnimationPlayer
var weapon: Node3D
var kind := "human"
var clips: Dictionary = {}
var action_clock := 0.0
var dead := false
var equipped := false
var current_state := "idle"
var locomotion_speed := 0.0
var meshes: Array[MeshInstance3D] = []
var tint := Color.WHITE
var gather_tools:Dictionary={}
var active_gather_tool:Node3D
var gather_tool_tween:Tween
var species_clock:=0.0
var species_body:MeshInstance3D
var species_body_base_scale:=Vector3.ONE
var species_head:Node3D
var species_tail:Node3D
var species_limbs:Array[Node3D]=[]

func configure(role: String, tint_override:Color=Color.WHITE) -> void:
	kind = role
	var registry_profile:=CreatureVisualCatalog.profile_for_role(role)
	if not registry_profile.is_empty() and role not in ["alpha","raptor","stalker","crocodile","ceratopsian","stegosaur","pterosaur","deinocheirus"]:
		model=Node3D.new();model.name="SpeciesModel";add_child(model)
		_build_catalog_creature(registry_profile)
		if is_instance_valid(species_body):species_body_base_scale=species_body.scale
		for child in model.find_children("*","MeshInstance3D",true,false):
			meshes.append(child)
			if tint_override!=Color.WHITE:
				for surface in child.mesh.get_surface_count():
					var source:=child.get_active_material(surface) as StandardMaterial3D
					if source:
						var material:=source.duplicate() as StandardMaterial3D
						material.albedo_color*=tint_override
						child.set_surface_override_material(surface,material)
		if role == "field_carnotaurus":
			# Loaded by path, not as a global class. A class_name here pins this
			# script and its catalog dependencies for the whole process.
			var installer = load("res://scripts/creatures/meshy_carnotaurus.gd")
			if installer != null:
				installer.try_install(self)
		return
	if role in ["crocodile","ceratopsian","stegosaur","pterosaur","deinocheirus"]:
		model=Node3D.new();model.name="SpeciesModel";add_child(model)
		match role:
			"crocodile":_build_crocodile()
			"ceratopsian":_build_ceratopsian()
			"stegosaur":_build_stegosaur()
			"pterosaur":_build_pterosaur()
			"deinocheirus":_build_deinocheirus()
		if is_instance_valid(species_body):species_body_base_scale=species_body.scale
		for child in model.find_children("*","MeshInstance3D",true,false):
			meshes.append(child)
			if tint_override!=Color.WHITE:
				for surface in child.mesh.get_surface_count():
					var source:=child.get_active_material(surface) as StandardMaterial3D
					if source:
						var material:=source.duplicate() as StandardMaterial3D
						material.albedo_color*=tint_override
						child.set_surface_override_material(surface,material)
		return
	var path := "res://assets/models/Rogue_Hooded.glb"
	if role == "keeper": path = "res://assets/models/Rogue.glb"
	elif role in ["raptor","stalker"]: path = "res://assets/models/Velociraptor.fbx"
	elif role == "alpha": path = "res://assets/models/Trex.fbx"
	if M35AssetStreamer.enabled and role in ["raptor", "stalker", "alpha"]:
		_build_species_fallback(role)
		M35AssetStreamer.request_model(path, self, role, tint_override)
		return
	var preferred_scene:=load(path) as PackedScene
	if preferred_scene==null and role in ["raptor","stalker","alpha"]:
		_build_species_fallback(role)
		return
	if preferred_scene==null:
		push_error("Missing required visual asset: "+path)
		return
	_install_imported_model(preferred_scene, role, tint_override)

func _exit_tree() -> void:
	if not bool(get_meta("meshy_carnotaurus", false)):
		return
	# Windows faults if this imported mesh is still attached when the process
	# tears the tree down, including a test that quits with the world alive.
	var renderers: Array = get_meta("meshy_meshes", [])
	for entry in renderers:
		var renderer := entry as MeshInstance3D
		if is_instance_valid(renderer):
			renderer.material_override = null
			renderer.mesh = null
	set_meta("meshy_meshes", [])

func _build_species_fallback(role: String) -> void:
	var fallback_profile := CreatureVisualCatalog.profile_for_role(role)
	if fallback_profile.is_empty():
		fallback_profile = CreatureVisualCatalog.profile_for_role("field_omniraptor")
	model = Node3D.new()
	model.name = "ProceduralSpeciesFallback"
	add_child(model)
	_build_catalog_creature(fallback_profile)
	if is_instance_valid(species_body):
		species_body_base_scale = species_body.scale
	for child in model.find_children("*", "MeshInstance3D", true, false):
		meshes.append(child as MeshInstance3D)

func install_streamed_model(preferred_scene: PackedScene, role: String, tint_override: Color = Color.WHITE) -> bool:
	if not is_instance_valid(preferred_scene) or not is_instance_valid(self):
		return false
	var imported := preferred_scene.instantiate() as Node3D
	if not is_instance_valid(imported):
		return false
	var skeletons := imported.find_children("*", "Skeleton3D", true, false)
	var animators := imported.find_children("*", "AnimationPlayer", true, false)
	if skeletons.is_empty() or animators.is_empty():
		imported.free()
		push_warning("Optional model has no rig or animation player: " + role)
		return false
	if is_instance_valid(model):
		model.queue_free()
	model = null
	skeleton = null
	animator = null
	weapon = null
	meshes.clear()
	gather_tools.clear()
	species_body = null
	species_head = null
	species_tail = null
	species_limbs.clear()
	kind = role
	_apply_imported_model(imported, role, tint_override)
	return is_instance_valid(animator)

func _install_imported_model(preferred_scene: PackedScene, role: String, tint_override: Color) -> void:
	var imported := preferred_scene.instantiate() as Node3D
	if not is_instance_valid(imported):
		push_error("Could not instantiate model scene for role: " + role)
		return
	_apply_imported_model(imported, role, tint_override)

func _apply_imported_model(imported: Node3D, role: String, tint_override: Color) -> void:
	model = imported
	add_child(model)
	skeleton = model.find_children("*", "Skeleton3D", true, false)[0] as Skeleton3D
	animator = model.find_children("*", "AnimationPlayer", true, false)[0] as AnimationPlayer
	# Imported source assets face +Z; controllers use Godot forward (-Z).
	model.rotation.y = PI
	if role in ["human", "keeper"]:
		model.scale = Vector3.ONE*0.94
		clips = {"idle":"Idle","run":"Running_A","walk":"Walking_A","attack":"1H_Melee_Attack_Stab","unarmed":"Unarmed_Melee_Attack_Punch_A","gather":"PickUp","craft":"Interact","hit":"Hit_A","death":"Death_A","greet":"Cheer"}
		for child in model.find_children("*", "MeshInstance3D", true, false):
			# The source includes demonstration weapons. None are gameplay equipment.
			if not str(child.name).begins_with("Rogue_"): child.hide()
		if role == "human": _build_spear()
		_build_gather_tools()
	else:
		model.scale = Vector3.ONE*(0.23 if role != "alpha" else 0.20)
		var prefix := "Armature|TRex_" if role == "alpha" else "Armature|Velociraptor_"
		clips = {"idle":prefix+"Idle","run":prefix+"Run","walk":prefix+"Walk","attack":prefix+"Attack","death":prefix+"Death","stomp":prefix+"Jump","hit":prefix+"Idle"}
		if tint_override!=Color.WHITE:tint=tint_override
		elif role == "stalker": tint = Color("b7a48c")
		elif role == "alpha": tint = Color("d4aa80")
	for child in model.find_children("*", "MeshInstance3D", true, false):
		meshes.append(child as MeshInstance3D)
		if kind in ["human","keeper"] and str(child.name).begins_with("Rogue_"):
			for i in range(child.mesh.get_surface_count()):
				var source := child.get_active_material(i) as StandardMaterial3D
				if source:
					var material := source.duplicate() as StandardMaterial3D
					material.roughness = 0.92
					if material.albedo_texture != null:
						material.albedo_texture = load("res://assets/models/primal_hunter_palette.png")
					child.set_surface_override_material(i,material)
		elif tint != Color.WHITE:
			for i in range(child.mesh.get_surface_count()):
				var source := child.get_active_material(i) as StandardMaterial3D
				if source:
					var material := source.duplicate() as StandardMaterial3D
					material.albedo_color *= tint
					child.set_surface_override_material(i,material)
	# Duplicate only the animation resources whose loop mode is changed.
	for key in ["idle","run","walk"]:
		var animation := animator.get_animation(clips[key])
		animation.loop_mode = Animation.LOOP_LINEAR
	if dead and clips.has("death"):
		set_dead(true, true)
	else:
		var resumed_state := current_state if clips.has(current_state) else "idle"
		_play(resumed_state, 1.0)
	set_equipped(equipped)

func _dino_ellipsoid(parent:Node3D,node_name:String,position:Vector3,dimensions:Vector3,color:Color)->MeshInstance3D:
	return VisualFactory.add_sphere(parent,node_name,0.5,position,color,dimensions)

func _dino_capsule(parent:Node3D,node_name:String,position:Vector3,radius:float,height:float,color:Color)->MeshInstance3D:
	var mesh:=CapsuleMesh.new();mesh.radius=radius;mesh.height=height
	var instance:=MeshInstance3D.new();instance.name=node_name;instance.mesh=mesh
	instance.material_override=PrimalPalette.material(color);instance.position=position;parent.add_child(instance)
	return instance

func _catalog_vector(values:Array, fallback:Vector3)->Vector3:
	if values.size()<3:return fallback
	return Vector3(float(values[0]),float(values[1]),float(values[2]))

func _build_catalog_creature(profile:Dictionary)->void:
	var dims:=_catalog_vector(profile.get("body_dimensions",[]),Vector3(1.0,0.8,1.8))
	var body_type:=str(profile.get("body_type","biped"))
	var head_style:=str(profile.get("head_style","narrow"))
	var features:Array=profile.get("features",[])
	var hide_color:=Color(str(profile.get("color","78634f")))
	var accent:=Color(str(profile.get("accent","c99563")))
	var belly:=hide_color.lightened(0.23)
	var body_y:=maxf(0.65,dims.y*0.92)
	var body_pos:=Vector3(0.0,body_y,0.18)
	species_body=_dino_ellipsoid(model,"RegistryBody",body_pos,dims,hide_color)
	if "deep_chest" in features or "shoulder_hump" in features:
		_dino_ellipsoid(model,"ShoulderMass",Vector3(0.0,body_y+0.06,-dims.z*0.23),Vector3(dims.x*0.88,dims.y*0.9,dims.z*0.48),belly)
	if body_type=="crocodile":
		_dino_ellipsoid(model,"PaleJawline",Vector3(0.0,body_y*0.66,-dims.z*0.12),Vector3(dims.x*0.62,0.2,dims.z*0.52),belly)
	var head_base:=Vector3(0.0,body_y+dims.y*0.16,-dims.z*0.42)
	var head_dims:=Vector3(0.78,0.58,0.86)
	match head_style:
		"heavy","armoured":head_dims=Vector3(0.92,0.72,0.98)
		"long_skull","broad_beak":head_dims=Vector3(0.76,0.58,1.08)
		"broad_snout":head_dims=Vector3(0.98,0.52,1.18)
		"short_skull":head_dims=Vector3(0.84,0.64,0.75)
		"large_eyes":head_dims=Vector3(0.62,0.58,0.62)
		"frilled":head_dims=Vector3(0.92,0.68,0.88)
		"dome":head_dims=Vector3(0.9,0.76,0.86)
		"beaked","duckbill":head_dims=Vector3(0.72,0.54,0.78)
	if "twin_heads" in features:
		for side in [-1.0,1.0]:_catalog_head(Vector3(side*0.43,head_base.y,-dims.z*0.4),head_dims*Vector3(0.72,0.8,0.78),head_style,features,hide_color,accent,belly)
	else:
		_catalog_head(head_base,head_dims,head_style,features,hide_color,accent,belly)
	if body_type=="quadruped" or body_type=="crocodile":
		var leg_radius:=clampf(dims.x*0.13,0.15,0.38)
		_dino_legs(model,[Vector3(-dims.x*0.34,body_y*0.5,-dims.z*0.24),Vector3(dims.x*0.34,body_y*0.5,-dims.z*0.24),Vector3(-dims.x*0.34,body_y*0.5,dims.z*0.25),Vector3(dims.x*0.34,body_y*0.5,dims.z*0.25)],hide_color,leg_radius)
	else:
		var leg_length:=0.85 if "long_hindlegs" in features else 0.7
		for side in [-1.0,1.0]:
			var leg:=Node3D.new();leg.name="PowerLeg";leg.position=Vector3(side*dims.x*0.24,body_y*0.55,dims.z*0.2);model.add_child(leg);species_limbs.append(leg)
			_dino_capsule(leg,"Thigh",Vector3(0.0,-leg_length*0.24,0.03),clampf(dims.x*0.15,0.16,0.38),leg_length,hide_color)
			_dino_ellipsoid(leg,"Foot",Vector3(0.0,-leg_length*0.62,-0.14),Vector3(0.42,0.16,0.48),belly)
		for side in [-1.0,1.0]:
			var arm:=Node3D.new();arm.name="Forelimb";arm.position=Vector3(side*dims.x*0.36,body_y+dims.y*0.12,-dims.z*0.18);model.add_child(arm);species_limbs.append(arm)
			var arm_len:=0.65 if "long_arms" in features else (0.46 if "three_finger_arms" in features else 0.3)
			_dino_capsule(arm,"Arm",Vector3(side*0.12,-arm_len*0.28,-0.05),clampf(dims.x*0.075,0.08,0.2),arm_len,hide_color)
			if "long_claws" in features or "sickle_claws" in features or "hooked_claws" in features:
				var claw_len:=0.46 if "long_claws" in features else 0.25
				_dino_horn(arm,"CurvedClaw",Vector3(side*0.12,-arm_len*0.52,-0.2),Vector3(side*0.2,-arm_len*0.58-claw_len,-0.28),0.1,accent)
	_build_registry_tail(dims,body_y,hide_color,accent,features)
	_build_registry_features(dims,body_y,hide_color,accent,features)

func _catalog_head(position:Vector3,dimensions:Vector3,head_style:String,features:Array,hide_color:Color,accent:Color,belly:Color)->void:
	var head:=Node3D.new();head.name="SpeciesHead";head.position=position;model.add_child(head)
	species_head=head
	_dino_ellipsoid(head,"Skull",Vector3(0.0,0.08,-0.12),dimensions,hide_color)
	var snout_size:=Vector3(dimensions.x*0.76,dimensions.y*0.45,dimensions.z*0.76)
	if head_style in ["broad_snout","beaked","duckbill","broad_beak"]:snout_size=Vector3(dimensions.x*0.9,dimensions.y*0.43,dimensions.z*0.82)
	_dino_ellipsoid(head,"Muzzle",Vector3(0.0,-0.08,-dimensions.z*0.52),snout_size,belly if "beak" in features or "broad_beak" in features else hide_color.lightened(0.08))
	if "reinforced_jaw" in features or "jaw_plates" in features or "venom_fangs" in features:
		_dino_ellipsoid(head,"LowerJaw",Vector3(0.0,-dimensions.y*0.35,-dimensions.z*0.35),Vector3(dimensions.x*0.72,dimensions.y*0.22,dimensions.z*0.75),accent.darkened(0.18))
	for side in [-1.0,1.0]:
		_dino_ellipsoid(head,"Eye",Vector3(side*dimensions.x*0.44,dimensions.y*0.19,-dimensions.z*0.26),Vector3(0.15,0.14,0.16),Color("e4c46b"))
		_dino_ellipsoid(head,"Pupil",Vector3(side*dimensions.x*0.47,dimensions.y*0.2,-dimensions.z*0.32),Vector3(0.055,0.1,0.06),Color("20241e"))
	if head_style=="dome" or "domed_skull" in features:
		_dino_ellipsoid(head,"ImpactDome",Vector3(0.0,dimensions.y*0.55,0.04),Vector3(dimensions.x*0.82,dimensions.y*0.5,dimensions.z*0.55),accent)
	if "frill" in features:
		_dino_ellipsoid(head,"NeckFrill",Vector3(0.0,0.15,dimensions.z*0.55),Vector3(dimensions.x*1.65,dimensions.y*1.55,0.24),accent.darkened(0.12))
	if "nose_horn" in features:
		_dino_horn(head,"NasalHorn",Vector3(0.0,dimensions.y*0.25,-dimensions.z*0.65),Vector3(0.0,dimensions.y*1.05,-dimensions.z*0.82),0.14,accent.lightened(0.2))
	if "paired_brow_horns" in features or "brow_horns" in features or "frost_horns" in features:
		var horn_scale:=1.25 if "frost_horns" in features else 1.0
		for side in [-1.0,1.0]:
			_dino_horn(head,"BrowHorn",Vector3(side*dimensions.x*0.36,dimensions.y*0.3,-dimensions.z*0.28),Vector3(side*(dimensions.x*0.55),dimensions.y*(1.0*horn_scale),-dimensions.z*0.4),0.15*horn_scale,accent.lightened(0.18))
	if "rear_frill_horns" in features:
		for side in [-1.0,1.0]:_dino_horn(head,"FrillHorn",Vector3(side*dimensions.x*0.65,dimensions.y*0.4,dimensions.z*0.55),Vector3(side*dimensions.x*0.95,dimensions.y*0.75,dimensions.z*0.78),0.12,accent)
	if "paired_head_crests" in features or "raptor_crest" in features:
		for side in [-1.0,1.0]:_dino_horn(head,"CranialCrest",Vector3(side*dimensions.x*0.2,dimensions.y*0.44,0.0),Vector3(side*dimensions.x*0.22,dimensions.y*1.25,-dimensions.z*0.05),0.13,accent)
	if "long_beak" in features:
		_dino_horn(head,"Beak",Vector3(0.0,-0.12,-dimensions.z*0.62),Vector3(0.0,-0.18,-dimensions.z*1.7),0.2,accent)
	if "jaw_tusks" in features or "venom_fangs" in features:
		for side in [-1.0,1.0]:_dino_horn(head,"Fang",Vector3(side*dimensions.x*0.3,-dimensions.y*0.25,-dimensions.z*0.55),Vector3(side*dimensions.x*0.34,-dimensions.y*0.7,-dimensions.z*0.62),0.08,Color("e3dbc0"))
	if "dorsal_scutes" in features or "small_dorsal_scutes" in features:
		for index in range(5):
			var z:=0.12+float(index)*0.17
			_dino_horn(head,"CranialScute",Vector3(0.0,dimensions.y*0.42,z),Vector3(0.0,dimensions.y*0.7,z+0.08),0.07,accent)

func _build_registry_tail(dims:Vector3,body_y:float,hide_color:Color,accent:Color,features:Array)->void:
	var tail:=Node3D.new();tail.name="SpeciesTail";tail.position=Vector3(0.0,body_y*0.72,dims.z*0.34);model.add_child(tail);species_tail=tail
	var length:=dims.z*0.95
	_dino_ellipsoid(tail,"TailBase",Vector3(0.0,0.0,length*0.28),Vector3(dims.x*0.42,dims.y*0.38,length*0.48),hide_color)
	_dino_ellipsoid(tail,"TailTaper",Vector3(0.0,-0.04,length*0.66),Vector3(dims.x*0.22,dims.y*0.23,length*0.46),hide_color.darkened(0.08))
	if "blade_tail" in features:
		_dino_horn(tail,"TailBlade",Vector3(0.0,0.0,length*0.78),Vector3(0.0,0.28,length*1.15),0.28,accent)
	if "tail_club" in features:
		# Distinct low-poly Ankylosaurus mace, mounted at the tail tip.
		_dino_ellipsoid(tail,"TailClub",Vector3(0.0,0.02,length*1.01),Vector3(dims.x*0.46,dims.y*0.38,length*0.33),accent.darkened(0.15))
	if "thagomizer" in features:
		for side in [-1.0,1.0]:_dino_horn(tail,"Thagomizer",Vector3(side*0.12,0.05,length*0.84),Vector3(side*0.5,0.48,length*1.08),0.14,accent)

func _build_registry_features(dims:Vector3,body_y:float,hide_color:Color,accent:Color,features:Array)->void:
	if "paired_back_plates" in features or "ice_spines" in features or "fin_spines" in features or "small_dorsal_scutes" in features:
		var count:=6 if "paired_back_plates" in features else 5
		for index in count:
			var z:float=-dims.z*0.34+float(index)*dims.z*0.13
			var side:float=1.0 if index%2==0 else -1.0
			if "paired_back_plates" in features:
				var plate:=PrismMesh.new();plate.size=Vector3(0.44,0.78,0.16)
				var plate_mesh:=MeshInstance3D.new();plate_mesh.name="DistinctBackPlate";plate_mesh.mesh=plate;plate_mesh.position=Vector3(side*dims.x*0.12,body_y+dims.y*0.44,z);plate_mesh.rotation.z=-side*0.22;plate_mesh.material_override=PrimalPalette.material(accent);model.add_child(plate_mesh)
			else:
				var spike_height:=0.75 if "ice_spines" in features else 0.48
				_dino_horn(model,"DorsalSpine",Vector3(side*dims.x*0.1,body_y+dims.y*0.35,z),Vector3(side*dims.x*0.13,body_y+dims.y*0.35+spike_height,z+0.08),0.12,accent)
	if "armour_scutes" in features or "armor_scutes" in features:
		for side in [-1.0,1.0]:
			for index in range(3):
				var plate:=VisualFactory.add_box(model,"ArmourScute",Vector3(0.32,0.22,0.44),Vector3(side*dims.x*0.43,body_y+dims.y*0.24,-dims.z*0.2+float(index)*0.38),accent.darkened(0.22))
				plate.rotation.z=side*0.18
	if "sail_back" in features or "rift_crown" in features:
		for index in range(5):
			var z:float=-dims.z*0.25+float(index)*0.24
			var height:=dims.y*(0.55 if index in [1,2,3] else 0.35)
			_dino_horn(model,"DorsalSailSpine",Vector3(0.0,body_y+dims.y*0.36,z),Vector3(0.0,body_y+dims.y*0.36+height,z+0.08),0.1,accent)
	if "filament_feathers" in features or "feathered_arms" in features:
		for side in [-1.0,1.0]:
			for index in range(4):
				var feather:=_dino_ellipsoid(model,"FeatherQuill",Vector3(side*(dims.x*0.42+0.12),body_y+dims.y*0.08-float(index)*0.09,-dims.z*0.05+float(index)*0.08),Vector3(0.16,0.08,0.42),accent)
				feather.rotation.x=-0.22;feather.rotation.z=side*0.22
	if "rift_ring" in features:
		var torus:=TorusMesh.new();torus.inner_radius=dims.x*0.57;torus.outer_radius=dims.x*0.62
		var ring:=MeshInstance3D.new();ring.name="RiftHalo";ring.mesh=torus;ring.position=Vector3(0.0,body_y+0.12,0.18);ring.rotation.x=deg_to_rad(72)
		var ring_material:=PrimalPalette.material(accent);ring_material.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED;ring.material_override=ring_material;model.add_child(ring)
	if "herd_markings" in features:
		for side in [-1.0,1.0]:_dino_ellipsoid(model,"HerdMark",Vector3(side*dims.x*0.49,body_y+0.12,-0.05),Vector3(0.05,dims.y*0.42,dims.z*0.24),accent)

func _dino_cone(parent:Node3D,node_name:String,base:Vector3,tip:Vector3,radius:float,color:Color)->MeshInstance3D:
	var direction:=tip-base;var mesh:=CylinderMesh.new();mesh.top_radius=0.005;mesh.bottom_radius=radius;mesh.height=direction.length();mesh.radial_segments=7
	var instance:=MeshInstance3D.new();instance.name=node_name;instance.mesh=mesh
	instance.material_override=PrimalPalette.material(color);instance.position=(base+tip)*0.5
	instance.quaternion=Quaternion(Vector3.UP,direction.normalized());parent.add_child(instance)
	return instance

func _dino_horn(parent:Node3D,node_name:String,base:Vector3,tip:Vector3,radius:float,color:Color)->MeshInstance3D:
	return _dino_cone(parent,node_name,base,tip,radius,color)

func _dino_legs(parent:Node3D,positions:Array[Vector3],color:Color,radius:float=0.25)->void:
	for index in positions.size():
		var pivot:=Node3D.new();pivot.name="LegPivot%d"%index;pivot.position=positions[index];parent.add_child(pivot)
		_dino_capsule(pivot,"Leg",Vector3(0,-0.18,0),radius,0.78,color)
		species_limbs.append(pivot)

func _build_crocodile()->void:
	var hide:=Color("596b3d");var back:=Color("71864b");var belly:=Color("b5a875");var teeth:=Color("ded4b0")
	species_body=_dino_ellipsoid(model,"CrocodileBody",Vector3(0,0.82,0),Vector3(1.95,0.82,2.75),hide)
	_dino_ellipsoid(model,"Belly",Vector3(0,0.52,0.05),Vector3(1.4,0.28,2.05),belly)
	species_head=Node3D.new();species_head.name="BroadSnout";species_head.position=Vector3(0,0.76,-1.18);model.add_child(species_head)
	_dino_ellipsoid(species_head,"Skull",Vector3(0,0.12,-0.28),Vector3(1.05,0.62,1.05),back)
	_dino_ellipsoid(species_head,"UpperSnout",Vector3(0,-0.02,-0.9),Vector3(0.88,0.35,1.35),hide)
	_dino_ellipsoid(species_head,"Jaw",Vector3(0,-0.24,-0.72),Vector3(0.82,0.22,1.28),belly)
	for side in [-1.0,1.0]:
		_dino_ellipsoid(species_head,"Eye",Vector3(side*0.42,0.44,-0.48),Vector3(0.2,0.18,0.2),Color("d8b94f"))
		_dino_ellipsoid(species_head,"Pupil",Vector3(side*0.435,0.455,-0.56),Vector3(0.07,0.12,0.08),Color("1b2118"))
		_dino_ellipsoid(species_head,"Nostril",Vector3(side*0.25,0.14,-1.45),Vector3(0.09,0.08,0.1),Color("273124"))
		for tooth in range(4):
			_dino_cone(species_head,"Tooth",Vector3(side*(0.25+tooth*0.1),-0.16,-0.42-tooth*0.22),Vector3(side*(0.25+tooth*0.1),-0.3,-0.42-tooth*0.22),0.065,teeth)
	species_tail=Node3D.new();species_tail.name="HeavyTail";species_tail.position=Vector3(0,0.76,1.05);model.add_child(species_tail)
	_dino_ellipsoid(species_tail,"TailBase",Vector3(0,0,0.58),Vector3(0.88,0.58,1.25),back)
	_dino_ellipsoid(species_tail,"TailMiddle",Vector3(0,0,1.52),Vector3(0.52,0.38,1.0),hide)
	_dino_ellipsoid(species_tail,"TailTip",Vector3(0,0,2.28),Vector3(0.22,0.23,0.72),back)
	for z in [-0.75,-0.25,0.25,0.72]:
		_dino_cone(model,"DorsalScute",Vector3(0,1.2,z),Vector3(0,1.43,z+0.06),0.12,back)
	_dino_legs(model,[Vector3(-0.78,0.5,-0.72),Vector3(0.78,0.5,-0.72),Vector3(-0.78,0.5,0.68),Vector3(0.78,0.5,0.68)],hide,0.22)

func _build_ceratopsian()->void:
	var hide:=Color("806c4d");var body_color:=Color("927b55");var frill_color:=Color("ad9870");var horn_color:=Color("e2d3a5")
	species_body=_dino_ellipsoid(model,"BarrelBody",Vector3(0,1.0,0.15),Vector3(2.15,1.12,2.85),body_color)
	_dino_ellipsoid(model,"Shoulder",Vector3(0,1.12,-0.72),Vector3(1.72,1.06,1.2),hide)
	species_head=Node3D.new();species_head.name="FrilledHead";species_head.position=Vector3(0,1.42,-1.35);model.add_child(species_head)
	_dino_ellipsoid(species_head,"Frill",Vector3(0,0.12,0.18),Vector3(1.55,1.25,0.34),frill_color)
	_dino_ellipsoid(species_head,"Skull",Vector3(0,-0.02,-0.34),Vector3(0.98,0.74,0.95),body_color)
	_dino_ellipsoid(species_head,"Beak",Vector3(0,-0.2,-0.92),Vector3(0.52,0.42,0.55),horn_color)
	_dino_horn(species_head,"NoseHorn",Vector3(0,0.18,-0.72),Vector3(0,0.82,-1.18),0.17,horn_color)
	_dino_horn(species_head,"LeftBrowHorn",Vector3(-0.36,0.2,-0.48),Vector3(-0.65,0.88,-1.0),0.18,horn_color)
	_dino_horn(species_head,"RightBrowHorn",Vector3(0.36,0.2,-0.48),Vector3(0.65,0.88,-1.0),0.18,horn_color)
	for side in [-1.0,1.0]:
		for index in range(3):
			var base:=Vector3(side*(0.52+index*0.18),0.18+float(index%2)*0.18,0.22+float(index)*0.1)
			_dino_horn(species_head,"FrillSpike",base,base+Vector3(side*0.18,0.34,0.06),0.09,horn_color)
	species_tail=Node3D.new();species_tail.name="TaperedTail";species_tail.position=Vector3(0,0.88,1.28);model.add_child(species_tail)
	_dino_ellipsoid(species_tail,"Tail",Vector3(0,0,0.8),Vector3(0.44,0.42,1.8),body_color)
	_dino_legs(model,[Vector3(-0.72,0.62,-0.7),Vector3(0.72,0.62,-0.7),Vector3(-0.8,0.62,0.8),Vector3(0.8,0.62,0.8)],hide,0.3)

func _build_stegosaur()->void:
	var hide:=Color("65754b");var body_color:=Color("7f9056");var plate:=Color("c2784c");var tail_color:=Color("85734e")
	species_body=_dino_ellipsoid(model,"StegosaurBody",Vector3(0,1.05,0.2),Vector3(2.1,1.0,3.05),body_color)
	_dino_ellipsoid(model,"Neck",Vector3(0,1.0,-1.27),Vector3(1.05,0.72,1.05),hide)
	species_head=Node3D.new();species_head.position=Vector3(0,1.0,-1.82);model.add_child(species_head)
	_dino_ellipsoid(species_head,"SmallHead",Vector3(0,0,-0.32),Vector3(0.64,0.5,0.78),body_color)
	for index in range(6):
		var z:float=-1.05+float(index)*0.46;var side:float=1.0 if index%2==0 else -1.0
		var prism:=PrismMesh.new();prism.size=Vector3(0.48,0.68,0.16)
		var plate_node:=MeshInstance3D.new();plate_node.name="BackPlate";plate_node.mesh=prism;plate_node.position=Vector3(side*0.24,1.55,z);plate_node.rotation.z=-side*0.22
		plate_node.material_override=PrimalPalette.material(plate);model.add_child(plate_node)
	species_tail=Node3D.new();species_tail.name="Thagomizer";species_tail.position=Vector3(0,0.78,1.28);model.add_child(species_tail)
	_dino_ellipsoid(species_tail,"Tail",Vector3(0,0,0.86),Vector3(0.42,0.4,1.7),tail_color)
	for side in [-1.0,1.0]:
		_dino_horn(species_tail,"TailSpike",Vector3(side*0.12,0.06,1.22),Vector3(side*0.58,0.55,1.5),0.14,Color("ded2a9"))
		_dino_horn(species_tail,"TailSpike",Vector3(side*0.1,0.04,1.68),Vector3(side*0.43,0.38,2.0),0.12,Color("ded2a9"))
	_dino_legs(model,[Vector3(-0.75,0.65,-0.7),Vector3(0.75,0.65,-0.7),Vector3(-0.8,0.65,0.85),Vector3(0.8,0.65,0.85)],hide,0.28)

func _build_deinocheirus()->void:
	var hide:=Color("696b53");var body_color:=Color("878365");var claw_color:=Color("d8c99a")
	species_body=_dino_ellipsoid(model,"WetlandGiantBody",Vector3(0,1.25,0.25),Vector3(2.25,1.5,3.0),body_color)
	_dino_ellipsoid(model,"ShoulderHump",Vector3(0,1.58,-0.68),Vector3(1.75,1.4,1.45),hide)
	species_head=Node3D.new();species_head.position=Vector3(0,2.12,-1.47);model.add_child(species_head)
	_dino_ellipsoid(species_head,"Head",Vector3(0,0,-0.2),Vector3(0.78,0.67,0.82),hide)
	_dino_ellipsoid(species_head,"BroadBeak",Vector3(0,-0.2,-0.68),Vector3(0.88,0.3,0.58),Color("a99c6e"))
	for side in [-1.0,1.0]:
		var arm:=Node3D.new();arm.name="LongArm";arm.position=Vector3(side*0.86,1.72,-0.65);model.add_child(arm);species_limbs.append(arm)
		_dino_capsule(arm,"Forearm",Vector3(side*0.12,-0.45,-0.15),0.18,1.1,hide)
		for claw in range(3):
			_dino_horn(arm,"LongClaw",Vector3(side*(0.04+0.15*claw),-0.9,-0.25),Vector3(side*(0.12+0.15*claw),-1.38,-0.52),0.09,claw_color)
	species_tail=Node3D.new();species_tail.position=Vector3(0,1.0,1.25);model.add_child(species_tail)
	_dino_ellipsoid(species_tail,"Tail",Vector3(0,0,0.85),Vector3(0.5,0.48,1.8),body_color)
	_dino_legs(model,[Vector3(-0.65,0.72,-0.62),Vector3(0.65,0.72,-0.62),Vector3(-0.72,0.72,0.75),Vector3(0.72,0.72,0.75)],hide,0.31)

func _add_wing_surface(side:float,color:Color)->void:
	var points:=PackedVector3Array([
		Vector3(side*0.3,1.42,0.0),Vector3(side*2.9,1.28,0.18),Vector3(side*1.2,1.38,0.16),
		Vector3(side*1.2,1.38,0.16),Vector3(side*2.9,1.28,0.18),Vector3(side*1.85,1.24,1.15)])
	var arrays:Array=[];arrays.resize(Mesh.ARRAY_MAX);arrays[Mesh.ARRAY_VERTEX]=points
	var normals:=PackedVector3Array();for _i in points.size():normals.append(Vector3.UP)
	arrays[Mesh.ARRAY_NORMAL]=normals
	var wing_mesh:=ArrayMesh.new();wing_mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	var wing:=MeshInstance3D.new();wing.name="PterosaurWing";wing.mesh=wing_mesh
	var material:=PrimalPalette.material(color);material.cull_mode=BaseMaterial3D.CULL_DISABLED
	wing.material_override=material;model.add_child(wing)

func _build_pterosaur()->void:
	var body_color:=Color("806b54");var wing_color:=Color("9a745a")
	species_body=_dino_ellipsoid(model,"AerialBody",Vector3(0,1.15,0.25),Vector3(0.82,0.82,1.7),body_color)
	species_head=Node3D.new();species_head.position=Vector3(0,1.36,-0.58);model.add_child(species_head)
	_dino_ellipsoid(species_head,"CrestedHead",Vector3(0,0.08,-0.18),Vector3(0.58,0.52,0.72),body_color)
	_dino_horn(species_head,"LongBeak",Vector3(0,-0.04,-0.45),Vector3(0,-0.08,-1.55),0.22,Color("c5a977"))
	_dino_horn(species_head,"HeadCrest",Vector3(0,0.3,0.05),Vector3(0,0.85,0.4),0.13,Color("b58d61"))
	_add_wing_surface(-1.0,wing_color);_add_wing_surface(1.0,wing_color)
	for side in [-1.0,1.0]:
		VisualFactory.add_box(model,"WingStrut",Vector3(2.4,0.07,0.09),Vector3(side*1.45,1.4,0.18),Color("d0aa7a"))
	species_tail=Node3D.new();species_tail.position=Vector3(0,1.0,0.82);model.add_child(species_tail)
	_dino_ellipsoid(species_tail,"ShortTail",Vector3(0,0,0.5),Vector3(0.16,0.16,0.9),body_color)
	_dino_legs(model,[Vector3(-0.28,0.65,0.55),Vector3(0.28,0.65,0.55)],body_color,0.13)

func _build_spear() -> void:
	var attachment := BoneAttachment3D.new()
	attachment.name = "PrimalboundRightHand"
	attachment.bone_name = "handslot.r"
	skeleton.add_child(attachment)
	weapon = Node3D.new()
	weapon.name = "FlintSpear"
	attachment.add_child(weapon)
	VisualFactory.add_cylinder(weapon,"Shaft",0.036,1.85,Vector3(0,0.25,0),Color("695038"))
	for y in [-0.05,0.02,0.09]:
		VisualFactory.add_cylinder(weapon,"Binding",0.05,0.04,Vector3(0,y,0),Color("bb9c63"))
	var tip := PrismMesh.new()
	tip.size = Vector3(0.19,0.42,0.12)
	var mesh := MeshInstance3D.new()
	mesh.mesh = tip
	mesh.position.y = 1.34
	mesh.material_override = PrimalPalette.material(Color("adbaab"))
	weapon.add_child(mesh)
	weapon.hide()

func _build_gather_tools()->void:
	var attachment:=BoneAttachment3D.new();attachment.name="PrimalboundGatherTools";attachment.bone_name="handslot.r";skeleton.add_child(attachment)
	for id in ["sickle", "axe", "pickaxe", "fossil_brush"]:
		var tool:=Node3D.new();tool.name=id;attachment.add_child(tool);gather_tools[id]=tool
	VisualFactory.add_cylinder(gather_tools.sickle,"Handle",0.035,0.8,Vector3(0,0.0,0),Color("76543a"))
	VisualFactory.add_box(gather_tools.sickle,"Blade",Vector3(0.08,0.38,0.45),Vector3(0.0,0.32,0.18),Color("c7c9bb"))
	VisualFactory.add_cylinder(gather_tools.axe,"Handle",0.04,0.95,Vector3(0,0.12,0),Color("76543a"))
	VisualFactory.add_box(gather_tools.axe,"AxeHead",Vector3(0.42,0.25,0.14),Vector3(0.12,0.52,0),Color("adb6af"))
	VisualFactory.add_cylinder(gather_tools.pickaxe,"Handle",0.04,0.98,Vector3(0,0.1,0),Color("76543a"))
	VisualFactory.add_box(gather_tools.pickaxe,"PickHead",Vector3(0.58,0.1,0.14),Vector3(0.0,0.53,0),Color("aab6b0"))
	VisualFactory.add_cylinder(gather_tools.fossil_brush,"BrushHandle",0.035,0.62,Vector3(0,0,0),Color("9a7449"))
	VisualFactory.add_box(gather_tools.fossil_brush,"Brush",Vector3(0.24,0.18,0.18),Vector3(0,0.36,0),Color("d4bd83"))
	for tool in gather_tools.values():(tool as Node3D).hide()

func set_gather_tool(skill:String)->void:
	clear_gather_tool()
	var id:=ProfessionCatalog.tool_id(skill)
	if not gather_tools.has(id):return
	active_gather_tool=gather_tools[id] as Node3D;active_gather_tool.show()

func clear_gather_tool()->void:
	if is_instance_valid(gather_tool_tween):gather_tool_tween.kill()
	gather_tool_tween=null
	for tool in gather_tools.values():
		if is_instance_valid(tool):tool.hide();tool.rotation=Vector3.ZERO
	active_gather_tool=null

func set_equipped(value: bool) -> void:
	equipped = value
	if is_instance_valid(weapon): weapon.visible = value

func locomotion(speed: float) -> void:
	locomotion_speed = speed

func action(state: String, duration := 0.8) -> void:
	if dead:return
	if not clips.has(state):
		if is_instance_valid(model):action_clock=duration;current_state=state
		return
	action_clock = duration
	if state=="gather" and is_instance_valid(active_gather_tool):
		if is_instance_valid(gather_tool_tween):gather_tool_tween.kill()
		active_gather_tool.rotation=Vector3.ZERO;gather_tool_tween=create_tween()
		gather_tool_tween.tween_property(active_gather_tool,"rotation:z",-0.85,maxf(0.12,duration*0.38)).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN)
		gather_tool_tween.tween_property(active_gather_tool,"rotation:z",0.2,maxf(0.12,duration*0.32)).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
		gather_tool_tween.tween_property(active_gather_tool,"rotation:z",0.0,maxf(0.12,duration*0.3))
	var length := animator.get_animation(clips[state]).length
	_play(state,length/maxf(0.1,duration))

func cancel_action() -> void:
	if dead: return
	action_clock = 0
	clear_gather_tool()
	_play("idle",1.0)

func set_dead(value: bool, instant := false) -> void:
	dead = value
	action_clock = 0
	if not is_instance_valid(animator):
		if is_instance_valid(model):
			model.rotation.z=-0.72 if value else 0.0
			model.position.y=-0.24 if value else 0.0
		return
	if value:
		_play("death",1.0)
		if instant:
			animator.seek(animator.get_animation(clips.death).length,true)
			animator.pause()
	else:
		_play("idle",1.0)

func _physics_process(delta: float) -> void:
	if not is_instance_valid(animator):
		if not dead and is_instance_valid(model):_animate_species(delta)
		return
	if dead: return
	action_clock = maxf(0,action_clock-delta)
	if action_clock <= 0:
		if is_instance_valid(active_gather_tool):clear_gather_tool()
		var next := "run" if locomotion_speed > 2.5 else ("walk" if locomotion_speed > 0.2 else "idle")
		if next != current_state or not animator.is_playing():
			_play(next,1.0)
		if next == "run": animator.speed_scale = clampf(locomotion_speed/4.5,0.75,1.7)
		elif next == "walk": animator.speed_scale = clampf(locomotion_speed/2.0,0.7,1.5)
		else: animator.speed_scale = 1.0

func _animate_meshy(delta: float) -> void:
	if not is_instance_valid(model):
		return
	species_clock += delta
	var gait := clampf(locomotion_speed / 4.2, 0.0, 1.0)
	var bob := sin(species_clock * (4.2 + gait * 3.5)) * (0.02 + 0.05 * gait)
	var sway := sin(species_clock * 2.0) * (0.03 + 0.08 * gait)
	model.position = Vector3(0.0, bob, 0.0)
	model.rotation = Vector3(sin(species_clock * 3.2) * 0.02 * gait, sway, sin(species_clock * 1.6) * 0.02)
	var flash := 0.0
	var host := get_parent()
	if host != null and host.get("flash") != null:
		flash = float(host.flash)
	var punch := clampf(flash / 0.2, 0.0, 1.0)
	var renderers: Array = get_meta("meshy_meshes", [])
	for entry in renderers:
		var mesh := entry as MeshInstance3D
		if mesh == null:
			continue
		var material := mesh.material_override as StandardMaterial3D
		if material == null or not material.has_meta("base_albedo"):
			continue
		var base: Color = material.get_meta("base_albedo")
		material.albedo_color = base.lerp(Color(1.0, 0.86, 0.72), punch)

func _play(state: String, speed: float) -> void:
	if not is_instance_valid(animator):return
	if not clips.has(state) or not animator.has_animation(clips[state]):
		push_error("Missing animation: "+kind+" / "+state)
		return
	current_state = state
	animator.speed_scale = speed
	animator.play(clips[state],0.12)

func _animate_species(delta:float)->void:
	if bool(get_meta("meshy_carnotaurus", false)):
		_animate_meshy(delta)
		return
	species_clock+=delta
	var gait:=clampf(locomotion_speed/4.2,0.0,1.0)
	action_clock=maxf(0.0,action_clock-delta)
	for index in species_limbs.size():
		var limb:=species_limbs[index]
		if is_instance_valid(limb):limb.rotation.x=sin(species_clock*8.5+float(index%2)*PI)*0.48*gait
	if is_instance_valid(species_head):species_head.rotation.x=sin(species_clock*1.7)*0.025
	if is_instance_valid(species_tail):species_tail.rotation.y=sin(species_clock*2.2)*0.12
	if is_instance_valid(species_body):species_body.scale=species_body_base_scale*(1.0+sin(species_clock*2.0)*0.012)
	var lunge:=0.18 if action_clock>0.0 and current_state=="attack" else 0.0
	model.position=Vector3(0,sin(species_clock*2.0)*0.025,-lunge)
