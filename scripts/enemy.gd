class_name WildEnemy
extends CharacterBody3D

var adventure: Node
var enemy_id := "stalker_a"
var display_name := "Scrub Stalker"
var boss := false
var health := 38.0
var max_health := 38.0
var dead := false
var home := Vector3.ZERO
var cooldown := 0.0
var stomp_cooldown := 6.0
var windup := 0.0
var stomp_position := Vector3.ZERO
var engaged := false
var label: Label3D
var visual: Node3D
var warning_ring: MeshInstance3D
var flash := 0.0
var damage_from_companion := 0.0

func _ready() -> void:
	add_to_group("enemy")
	add_to_group("interactable")
	collision_layer = 2
	collision_mask = 1
	floor_snap_length = 0.5
	home = position
	max_health = 145.0 if boss else 38.0
	health = max_health
	var hit := CollisionShape3D.new()
	var shape := CapsuleShape3D.new()
	shape.radius = 0.75 if boss else 0.45
	shape.height = 2.4 if boss else 1.5
	hit.position.y = shape.height / 2.0
	hit.shape = shape
	add_child(hit)
	visual = Node3D.new()
	add_child(visual)
	var tint := Color("855537") if boss else Color("686d43")
	VisualFactory.add_capsule(visual,"Body",0.45,1.5,Vector3(0,0.8,0),tint,Vector3(90,0,0))
	VisualFactory.add_sphere(visual,"Head",0.35,Vector3(0,1.15,-0.85),tint,Vector3(1,0.9,1.3))
	VisualFactory.add_capsule(visual,"Tail",0.15,1.7,Vector3(0,0.85,1.15),tint,Vector3(90,0,0))
	for x in [-0.3,0.3]:
		VisualFactory.add_cylinder(visual,"Leg",0.13,0.8,Vector3(x,0.4,0.1),tint)
		VisualFactory.add_sphere(visual,"Eye",0.06,Vector3(x*0.85,1.24,-1),PrimalPalette.AMBER)
	if boss:
		visual.scale = Vector3.ONE * 1.65
		for i in range(4):
			VisualFactory.add_sphere(visual,"Ridge",0.16,Vector3(0,1.35,-0.2+i*0.28),PrimalPalette.AMBER,Vector3(0.6,2,0.8))
	label = Label3D.new()
	label.position.y = 3.3 if boss else 2.25
	label.font_size = 32
	label.pixel_size = 0.014
	label.outline_size = 4
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.modulate = Color("e9bb8b")
	add_child(label)
	warning_ring = MeshInstance3D.new()
	var ring := CylinderMesh.new()
	ring.top_radius = 3.3
	ring.bottom_radius = 3.3
	ring.height = 0.025
	warning_ring.mesh = ring
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(1,0.42,0.08,0.35)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	warning_ring.material_override = mat
	warning_ring.visible = false
	add_child(warning_ring)
	warning_ring.top_level = true

func _physics_process(delta: float) -> void:
	if dead or not is_instance_valid(adventure):
		return
	var player: PlayerController = adventure.player
	var unlocked: bool = not boss or adventure.state.quest >= 3
	label.text = display_name + ("\nSpeak to Mara first" if not unlocked else "\n%d / %d HP" % [ceili(health),ceili(max_health)])
	cooldown = maxf(0,cooldown-delta)
	flash = maxf(0,flash-delta)
	visual.position.y = sin(flash*30)*0.12 if flash > 0 else 0.0
	var dist := global_position.distance_to(player.global_position)
	if unlocked and dist < 4.5 and player.global_position.x > 8.0:
		engaged = true
	if engaged and (global_position.distance_to(home) > 9.0 or player.global_position.distance_to(home) > 12.0):
		engaged = false
		health = max_health
		windup = 0
		warning_ring.visible = false
		if player.combat_target == self:
			player.cancel_action()
	var desired := Vector3.ZERO
	if engaged and unlocked:
		if boss:
			stomp_cooldown -= delta
			if windup > 0:
				windup -= delta
				if windup <= 0:
					warning_ring.visible = false
					if player.global_position.distance_to(stomp_position) < 3.3:
						player.take_damage(18.0,self)
						player.emit_status("Alpha stomp! -18 HP. Move out of the orange circle next time.")
					stomp_cooldown = 6.0
			elif stomp_cooldown <= 0:
				windup = 1.8
				stomp_position = global_position
				warning_ring.global_position = Vector3(global_position.x,0.05,global_position.z)
				warning_ring.visible = true
				player.emit_status("ALPHA STOMP incoming! Click outside the orange circle.")
		if windup <= 0:
			if dist > 2.0:
				desired = (player.global_position-global_position).normalized() * (2.7 if boss else 3.1)
			elif cooldown <= 0:
				cooldown = 1.3
				player.take_damage(9.0 if boss else 5.0,self)
	elif global_position.distance_to(home) > 0.25:
		desired = (home-global_position).normalized() * 3.0
	desired.y = 0
	velocity.x = desired.x
	velocity.z = desired.z
	velocity.y = -0.1 if is_on_floor() else velocity.y - 24*delta
	if desired.length_squared() > 0.1:
		rotation.y = lerp_angle(rotation.y,atan2(-desired.x,-desired.z),delta*8)
	move_and_slide()

func take_damage(amount: float, from_companion: bool) -> void:
	if dead or amount <= 0 or (boss and adventure.state.quest < 3):
		return
	engaged = true
	if from_companion:
		damage_from_companion += amount
	health = maxf(0,health-amount)
	flash = 0.2
	if health <= 0:
		defeat()

func defeat() -> void:
	if dead:
		return
	dead = true
	warning_ring.visible = false
	collision_layer = 0
	visual.rotation.z = PI/2
	visual.position.y = 0.1
	label.text = display_name + "\nDefeated"
	adventure.state.record_defeat(enemy_id,boss)
	adventure.player.emit_status(display_name + " defeated. Ember gained bond XP.")
	adventure.save_progress(false)

func apply_saved_defeat() -> void:
	dead = adventure.state.defeated.has(enemy_id)
	engaged = false
	windup = 0
	warning_ring.visible = false
	health = 0.0 if dead else max_health
	collision_layer = 0 if dead else 2
	visual.rotation.z = PI/2 if dead else 0
	visual.position.y = 0.1 if dead else 0
	global_position = home
	velocity = Vector3.ZERO
	if dead:
		label.text = display_name + "\nDefeated"

func interact(player: Node) -> void:
	player.attack(self)

func get_display_name() -> String:
	return display_name

func get_interaction_position() -> Vector3:
	return global_position
