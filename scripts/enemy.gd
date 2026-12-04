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
var visual: ActorVisual
var warning_ring: MeshInstance3D
var flash := 0.0
var damage_from_companion := 0.0
var agent: NavigationAgent3D
var path_refresh := 0.0
var melee_pending := false
var melee_clock := 0.0

func _ready() -> void:
	add_to_group("enemy")
	add_to_group("interactable")
	collision_layer = 2
	collision_mask = 1
	floor_snap_length = 0.5
	home = position
	agent = WorldNavigation.make_agent(self)
	max_health = 145.0 if boss else 38.0
	health = max_health
	var hit := CollisionShape3D.new()
	var shape := CapsuleShape3D.new()
	shape.radius = 0.75 if boss else 0.45
	shape.height = 2.4 if boss else 1.5
	hit.position.y = shape.height / 2.0
	hit.shape = shape
	add_child(hit)
	visual = ActorVisual.new()
	add_child(visual)
	visual.configure(_visual_role())
	label = Label3D.new()
	label.position.y = 3.3 if boss else 2.25
	label.font_size = 28
	label.pixel_size = 0.010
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

func _visual_role()->String:
	return "alpha" if boss else "stalker"

func _physics_process(delta: float) -> void:
	if dead or not is_instance_valid(adventure):
		return
	var player: PlayerController = adventure.player
	var unlocked: bool = not boss or adventure.state.quest >= 3
	label.text = display_name + "\nSpeak to Mara first" if not unlocked else nameplate_text()
	cooldown = maxf(0,cooldown-delta)
	flash = maxf(0,flash-delta)
	visual.locomotion(Vector2(velocity.x,velocity.z).length())
	var dist := global_position.distance_to(player.global_position)
	if melee_pending:
		melee_clock -= delta
		if melee_clock <= 0:
			melee_pending = false
			if engaged and unlocked and dist < 2.5:
				player.take_damage(9.0 if boss else 5.0,self)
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
	path_refresh -= delta
	if path_refresh <= 0:
		agent.target_position = WorldNavigation.nearest(self,player.global_position if engaged else home)
		path_refresh = 0.25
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
				visual.action("stomp",1.8)
				stomp_position = global_position
				warning_ring.global_position = Vector3(global_position.x,0.05,global_position.z)
				warning_ring.visible = true
				player.emit_status("ALPHA STOMP incoming! Click outside the orange circle.")
		if windup <= 0:
			if dist > 2.0:
				desired = WorldNavigation.direction(self,agent) * (2.7 if boss else 3.1)
			elif cooldown <= 0:
				cooldown = 1.3
				var facing := player.global_position-global_position
				rotation.y = atan2(-facing.x,-facing.z)
				visual.action("attack",0.9)
				melee_pending = true
				melee_clock = 0.3
	elif global_position.distance_to(home) > 0.25:
		desired = WorldNavigation.direction(self,agent) * 3.0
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
	adventure.show_damage(global_position+Vector3(0,2.6 if boss else 1.8,0),amount,from_companion)
	flash = 0.2
	if health <= 0:
		defeat()

func defeat() -> void:
	if dead:
		return
	dead = true
	warning_ring.visible = false
	collision_layer = 0
	visual.set_dead(true)
	label.text = nameplate_text()
	adventure.state.record_defeat(enemy_id,boss)
	adventure.player.emit_status(display_name + " defeated. Ember gained bond XP.")
	adventure.save_progress(false)

func apply_saved_defeat() -> void:
	dead = adventure.state.defeated.has(enemy_id)
	engaged = false
	melee_pending = false
	windup = 0
	warning_ring.visible = false
	health = 0.0 if dead else max_health
	collision_layer = 0 if dead else 2
	visual.set_dead(dead,true)
	global_position = home
	velocity = Vector3.ZERO
	if dead:
		label.text = nameplate_text()

func interact(player: Node) -> void:
	player.attack(self)

func nameplate_text() -> String:
	if dead:
		return display_name + "\nDefeated"
	return "%s\n%d / %d HP" % [display_name, ceili(health), ceili(max_health)]

func hover_line() -> String:
	# Same live identity and hit points the floating nameplate is drawing.
	if dead:
		return display_name + " / Defeated"
	return "%s / %d / %d HP" % [display_name, ceili(health), ceili(max_health)]

func get_display_name() -> String:
	return display_name

func get_interaction_position() -> Vector3:
	return global_position
