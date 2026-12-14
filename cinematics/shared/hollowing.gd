extends RefCounted
## The Hollowing look for any procedural creature (ActorVisual species models).
##
## Stages from the story bible:
##   Silence  - no visual change; the film stops the creature calling and eating.
##   Bone     - hide drains to bone-white, moss grows where the eyes were.
##   Crowned  - the moss eyes burn violet: the Sovereign looking through them.
##
## Load by path (`load("res://cinematics/shared/hollowing.gd")`) so films do not
## pin a global class into the game.

const BONE := Color("e9e3d2")
const MOSS := Color("5f7f3a")
const MOSS_DARK := Color("3d5a28")
const EYE := Color("1b1712")
const CROWN_VIOLET := Color("9b5cff")

## Eye anchors on each procedural head, in head-local space (left eye; the right
## eye mirrors x). Heads not listed get no eyes.
const EYE_ANCHORS := {
	"FrilledHead": Vector3(0.40, 0.10, -0.50),
}

static func add_eyes(visual: Node3D) -> void:
	var head := _head(visual)
	if head == null or head.get_node_or_null("EyeL") != null:
		return
	var anchor: Vector3 = EYE_ANCHORS.get(str(head.name), Vector3(0.3, 0.1, -0.4))
	for side in [-1.0, 1.0]:
		var eye := _sphere(0.085, EYE)
		eye.name = "EyeL" if side < 0 else "EyeR"
		eye.position = Vector3(anchor.x * side, anchor.y, anchor.z)
		head.add_child(eye)
		var moss := Node3D.new()
		moss.name = "MossL" if side < 0 else "MossR"
		moss.position = eye.position + Vector3(0.03 * side, 0.0, 0.0)
		moss.visible = false
		head.add_child(moss)
		# A small clump of uneven moss tufts, slightly proud of the socket.
		var tufts := [Vector3(0, 0, 0), Vector3(0.05, 0.06, -0.03), Vector3(-0.04, 0.05, 0.04),
			Vector3(0.02, -0.05, 0.05), Vector3(-0.05, -0.03, -0.04), Vector3(0.0, 0.1, 0.02)]
		for index in tufts.size():
			var tuft := _sphere(0.065 - index * 0.006, MOSS if index % 2 == 0 else MOSS_DARK)
			tuft.position = tufts[index] + Vector3(0.025 * side, 0, 0)
			tuft.scale = Vector3(1.0, 0.8, 1.0)
			moss.add_child(tuft)

static func set_bone(visual: Node3D, amount: float) -> void:
	## 0 = healthy hide, 1 = fully bone-white. Moss replaces the eyes past 0.55.
	amount = clampf(amount, 0.0, 1.0)
	var model := visual.get("model") as Node3D
	if model == null:
		return
	for entry in model.find_children("*", "MeshInstance3D", true, false):
		var mesh := entry as MeshInstance3D
		if _is_eye_part(mesh):
			continue
		var material := mesh.material_override as StandardMaterial3D
		if material == null:
			continue
		if not material.has_meta("hollow_base"):
			material = material.duplicate() as StandardMaterial3D
			material.set_meta("hollow_base", material.albedo_color)
			material.set_meta("hollow_rough", material.roughness)
			mesh.material_override = material
		var base: Color = material.get_meta("hollow_base")
		# Keep a trace of the old pattern so it reads as drained, not painted.
		material.albedo_color = base.lerp(BONE.srgb_to_linear().lerp(BONE, 0.45), amount * 0.92)
		material.roughness = lerpf(float(material.get_meta("hollow_rough")), 1.0, amount)
	var head := _head(visual)
	if head == null:
		return
	var mossy := amount > 0.55
	for side in ["L", "R"]:
		var eye := head.get_node_or_null("Eye" + side) as Node3D
		var moss := head.get_node_or_null("Moss" + side) as Node3D
		if eye != null:
			eye.visible = not mossy
		if moss != null:
			moss.visible = mossy

static func set_crowned(visual: Node3D, glow: float) -> void:
	## Crowned stage: moss eyes burn violet. glow 0..1.
	var head := _head(visual)
	if head == null:
		return
	for side in ["L", "R"]:
		var moss := head.get_node_or_null("Moss" + side) as Node3D
		if moss == null:
			continue
		for entry in moss.find_children("*", "MeshInstance3D", true, false):
			var material := (entry as MeshInstance3D).material_override as StandardMaterial3D
			material.emission_enabled = glow > 0.0
			material.emission = CROWN_VIOLET
			material.emission_energy_multiplier = 2.5 * glow

static func _head(visual: Node3D) -> Node3D:
	var head = visual.get("species_head")
	return head as Node3D if head is Node3D else null

static func _is_eye_part(mesh: Node) -> bool:
	var node := mesh
	while node != null:
		var label := str(node.name)
		if label.begins_with("Eye") or label.begins_with("Moss"):
			return true
		node = node.get_parent()
	return false

static func _sphere(radius: float, color: Color) -> MeshInstance3D:
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	mesh.radial_segments = 8
	mesh.rings = 5
	var node := MeshInstance3D.new()
	node.mesh = mesh
	var material := StandardMaterial3D.new()
	material.albedo_color = color.srgb_to_linear().lerp(color, 0.45)
	material.roughness = 0.95
	node.material_override = material
	return node
