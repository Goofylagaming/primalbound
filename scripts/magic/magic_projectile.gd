class_name MagicProjectile
extends Node3D

var target: Node3D
var shooter: Node3D
var magic_world: Node
var source_state: MagicState
var spell_id := ""
var damage := 0.0
var speed := 26.0
var remaining := 16.0
var direction := Vector3.FORWARD
var hostile := false

func _ready() -> void:
	add_to_group("magic_projectiles")
	refresh_appearance()

func refresh_appearance() -> void:
	var definition := MagicCatalog.spell(spell_id)
	var color := MagicCatalog.school_color(str(definition.get("school", "Dawnward")))
	var mesh := get_node_or_null("ProjectileMesh") as MeshInstance3D
	if not is_instance_valid(mesh):
		mesh = MeshInstance3D.new()
		mesh.name = "ProjectileMesh"
		var sphere := SphereMesh.new()
		sphere.radius = 0.14
		sphere.height = 0.28
		mesh.mesh = sphere
		add_child(mesh)
	var material := mesh.material_override as StandardMaterial3D
	if not is_instance_valid(material):
		material = StandardMaterial3D.new()
	material.albedo_color = color
	material.emission_enabled = true
	material.emission = color * 1.6
	material.roughness = 0.25
	mesh.material_override = material
	if not mesh.is_in_group("optional_fx"):
		mesh.add_to_group("optional_fx")
	var light := get_node_or_null("ProjectileLight") as OmniLight3D
	if not is_instance_valid(light):
		light = OmniLight3D.new()
		light.name = "ProjectileLight"
		light.light_energy = 1.2
		light.omni_range = 2.2
		add_child(light)
	light.light_color = color
	if not light.is_in_group("optional_fx"):
		light.add_to_group("optional_fx")

func reset_for_pool() -> void:
	target = null
	shooter = null
	magic_world = null
	source_state = null
	spell_id = ""
	damage = 0.0
	remaining = 0.0
	direction = Vector3.FORWARD
	hostile = false

func _retire() -> void:
	if has_meta("m35_pool_kind") and is_instance_valid(M35Pools):
		M35Pools.release_projectile(self)
	else:
		queue_free()

func _physics_process(delta: float) -> void:
	if not is_instance_valid(magic_world) or magic_world.transitioning or not is_instance_valid(target) or not is_instance_valid(shooter):
		_retire()
		return
	if hostile:
		if float(target.get("health")) <= 0.0:
			_retire()
			return
	elif bool(target.get("dead")):
		_retire()
		return
	var step := minf(remaining, speed * delta)
	var next := global_position + direction * step
	var query := PhysicsRayQueryParameters3D.create(global_position, next, 1)
	if not get_world_3d().direct_space_state.intersect_ray(query).is_empty():
		_retire()
		return
	var aim := target.global_position + Vector3(0, 1.0, 0)
	if Geometry3D.get_closest_point_to_segment(aim, global_position, next).distance_to(aim) < 0.75:
		if hostile:
			target.take_damage(damage, shooter)
		else:
			target.take_damage(damage, false)
			var feedback:=magic_world.get("audio") as FeedbackAudio
			if is_instance_valid(feedback):feedback.play("magic_hit")
			if source_state != null:
				source_state.magic_xp = mini(100000000, source_state.magic_xp + 4)
				source_state.changed.emit()
			if is_instance_valid(magic_world) and magic_world.has_method("magic_impact"):
				magic_world.magic_impact(spell_id, target)
		_retire()
		return
	global_position = next
	remaining -= step
	if remaining <= 0.0:
		_retire()
