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

func configure(role: String) -> void:
	kind = role
	var path := "res://assets/models/Rogue_Hooded.glb"
	if role == "keeper": path = "res://assets/models/Rogue.glb"
	elif role in ["raptor","stalker"]: path = "res://assets/models/Velociraptor.fbx"
	elif role == "alpha": path = "res://assets/models/Trex.fbx"
	model = (load(path) as PackedScene).instantiate()
	add_child(model)
	skeleton = model.find_children("*","Skeleton3D",true,false)[0]
	animator = model.find_children("*","AnimationPlayer",true,false)[0]
	# Imported source assets face +Z; controllers use Godot forward (-Z).
	model.rotation.y = PI
	if role in ["human","keeper"]:
		model.scale = Vector3.ONE*0.94
		clips = {"idle":"Idle","run":"Running_A","walk":"Walking_A","attack":"1H_Melee_Attack_Stab","unarmed":"Unarmed_Melee_Attack_Punch_A","gather":"PickUp","craft":"Interact","hit":"Hit_A","death":"Death_A","greet":"Cheer"}
		for child in model.find_children("*","MeshInstance3D",true,false):
			# The source includes demonstration weapons. None are gameplay equipment.
			if not str(child.name).begins_with("Rogue_"): child.hide()
		if role == "human": _build_spear()
	else:
		model.scale = Vector3.ONE*(0.23 if role != "alpha" else 0.20)
		var prefix := "Armature|TRex_" if role == "alpha" else "Armature|Velociraptor_"
		clips = {"idle":prefix+"Idle","run":prefix+"Run","walk":prefix+"Walk","attack":prefix+"Attack","death":prefix+"Death","stomp":prefix+"Jump","hit":prefix+"Idle"}
		if role == "stalker": tint = Color("b7a48c")
		elif role == "alpha": tint = Color("d4aa80")
	for child in model.find_children("*","MeshInstance3D",true,false):
		meshes.append(child)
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
	_play("idle",1.0)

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

func set_equipped(value: bool) -> void:
	equipped = value
	if is_instance_valid(weapon): weapon.visible = value

func locomotion(speed: float) -> void:
	locomotion_speed = speed

func action(state: String, duration := 0.8) -> void:
	if dead or not clips.has(state): return
	action_clock = duration
	var length := animator.get_animation(clips[state]).length
	_play(state,length/maxf(0.1,duration))

func cancel_action() -> void:
	if dead: return
	action_clock = 0
	_play("idle",1.0)

func set_dead(value: bool, instant := false) -> void:
	dead = value
	action_clock = 0
	if value:
		_play("death",1.0)
		if instant:
			animator.seek(animator.get_animation(clips.death).length,true)
			animator.pause()
	else:
		_play("idle",1.0)

func _physics_process(delta: float) -> void:
	if not is_instance_valid(animator) or dead: return
	action_clock = maxf(0,action_clock-delta)
	if action_clock <= 0:
		var next := "run" if locomotion_speed > 2.5 else ("walk" if locomotion_speed > 0.2 else "idle")
		if next != current_state or not animator.is_playing():
			_play(next,1.0)
		if next == "run": animator.speed_scale = clampf(locomotion_speed/4.5,0.75,1.7)
		elif next == "walk": animator.speed_scale = clampf(locomotion_speed/2.0,0.7,1.5)
		else: animator.speed_scale = 1.0

func _play(state: String, speed: float) -> void:
	if not clips.has(state) or not animator.has_animation(clips[state]):
		push_error("Missing animation: "+kind+" / "+state)
		return
	current_state = state
	animator.speed_scale = speed
	animator.play(clips[state],0.12)
