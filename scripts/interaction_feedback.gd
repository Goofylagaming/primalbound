class_name InteractionFeedback
extends Node3D
## Visual picking goes through the same physics layers as actual interactions.
var world: Node
var hover_ring: MeshInstance3D
var target_ring: MeshInstance3D
var clock := 0.0
var hovered: Node3D

func _ready() -> void:
	hover_ring = make_ring(Color("edc876"))
	target_ring = make_ring(Color("d37b50"))

func make_ring(color: Color) -> MeshInstance3D:
	var mesh := TorusMesh.new()
	mesh.inner_radius = 0.8
	mesh.outer_radius = 0.9
	mesh.rings = 32
	mesh.ring_segments = 8
	var ring := MeshInstance3D.new()
	ring.mesh = mesh
	ring.scale.y = 0.2
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ring.material_override = material
	ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(ring)
	ring.visible = false
	return ring

func _physics_process(delta: float) -> void:
	if not is_instance_valid(world) or not is_instance_valid(world.player): return
	var enemy: Node3D = world.player.combat_target
	target_ring.visible = is_instance_valid(enemy) and not enemy.dead
	if target_ring.visible:
		target_ring.global_position = enemy.global_position + Vector3(0,0.06,0)
		target_ring.scale = Vector3(1.5,0.2,1.5) if enemy.boss else Vector3(1,0.2,1)
	clock -= delta
	if clock > 0: return
	clock = 0.06
	var subjects: Array[Vector3] = [world.player.global_position+Vector3(0,1.2,0),world.companion.global_position+Vector3(0,0.7,0)]
	if is_instance_valid(enemy): subjects.append(enemy.global_position+Vector3(0,1.5,0))
	world.scenery.update_cutaway(world.camera_controller.get_camera().global_position,subjects)
	hovered = pick_target(get_viewport().get_mouse_position())
	hover_ring.visible = is_instance_valid(hovered)
	var text := ""
	if is_instance_valid(hovered):
		hover_ring.global_position = hovered.global_position + Vector3(0,0.065,0)
		hover_ring.scale = Vector3(1.5,0.2,1.5) if hovered is WildEnemy and hovered.boss else Vector3(1,0.2,1)
		var verb := "Interact"
		if hovered is ResourceNode: verb = "Gather" if hovered.cooldown <= 0 else "Regrowing"
		elif hovered is WildEnemy:
			text = (hovered as WildEnemy).hover_line()
		elif hovered is OutpostInteractable:
			verb = {"keeper":"Talk","bench":"Craft","camp":"Rest","sanctuary":"Inspect"}.get(hovered.kind,"Interact")
		if text.is_empty():
			text = "%s  /  %s" % [verb,hovered.get_display_name()]
	elif is_instance_valid(enemy) and enemy is WildEnemy and not enemy.dead:
		text = (enemy as WildEnemy).hover_line()
	world.hud.set_hover(text)
	for group in ["resource_node","enemy","interactable"]:
		for item in get_tree().get_nodes_in_group(group):
			if not item is Node3D: continue
			for child in item.get_children():
				if child is Label3D:
					child.visible = item.global_position.distance_to(world.player.global_position) < 15 or item == hovered or item == enemy

func pick_target(screen: Vector2) -> Node3D:
	if not is_instance_valid(world) or world.hud.modal.visible or get_tree().paused:
		return null
	var control := get_viewport().gui_get_hovered_control()
	if control != null and control.mouse_filter != Control.MOUSE_FILTER_IGNORE:
		return null
	var camera: Camera3D = world.camera_controller.get_camera()
	var origin := camera.project_ray_origin(screen)
	var query := PhysicsRayQueryParameters3D.create(origin,origin+camera.project_ray_normal(screen)*300,3)
	query.collide_with_areas = true
	var hit := get_world_3d().direct_space_state.intersect_ray(query)
	if hit.is_empty(): return null
	var found := world._find_interactable(hit.collider) as Node3D
	if found is WildEnemy and (found as WildEnemy).dead:
		return null
	return found
