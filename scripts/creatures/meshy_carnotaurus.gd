extends RefCounted
## Josh's unrigged Meshy Carnotaurus. The procedural field model stays underneath
## and is shown again if this file cannot be instantiated.
const PATH := "res://assets/creatures/meshy_carnotaurus/carnotaurus.glb"

static func try_install(visual: Node, path: String = PATH) -> bool:
	if not is_instance_valid(visual) or visual.has_meta("skip_meshy"):
		return false
	if path.is_empty() or not ResourceLoader.exists(path):
		return false
	# Keep the GLB and its textures out of the global resource cache. A cached
	# load survives the creature being freed and raises the exit leak above
	# the base 59 resources / 62 objects.
	var packed := ResourceLoader.load(path, "", ResourceLoader.CACHE_MODE_IGNORE_DEEP) as PackedScene
	if packed == null:
		return false
	var imported := packed.instantiate() as Node3D
	if imported == null:
		return false
	var found := imported.find_children("*", "MeshInstance3D", true, false)
	if found.is_empty():
		imported.free()
		return false
	var holder := Node3D.new()
	holder.name = "MeshyCarnotaurus"
	visual.add_child(holder)
	holder.add_child(imported)
	for entry in visual.meshes:
		var procedural := entry as MeshInstance3D
		if is_instance_valid(procedural):
			procedural.visible = false
	if is_instance_valid(visual.model):
		visual.model.visible = false
	visual.model = holder
	visual.animator = null
	visual.skeleton = null
	visual.set_meta("meshy_carnotaurus", true)
	var renderers: Array[MeshInstance3D] = []
	for entry in found:
		var mesh := entry as MeshInstance3D
		if mesh == null:
			continue
		renderers.append(mesh)
		var source := mesh.get_active_material(0) as StandardMaterial3D
		if source == null:
			continue
		var material := source.duplicate() as StandardMaterial3D
		material.set_meta("base_albedo", material.albedo_color)
		mesh.material_override = material
	visual.set_meta("meshy_meshes", renderers)
	# The stylised-default check looks at visual.meshes. These are the visible
	# pieces now; the procedural surfaces stay hidden underneath.
	for mesh in renderers:
		visual.meshes.append(mesh)
	return true
