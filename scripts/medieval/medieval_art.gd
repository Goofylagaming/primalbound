class_name MedievalArt
extends RefCounted

static func dress(world: Node) -> void:
	if world.tier != 1 or world.region != 0 or world.in_dungeon:
		return
	var root := Node3D.new()
	root.name = "MedievalSettlementDressing"
	world.zone_root.add_child(root)
	var art: WorldArt = WorldArt.new()
	root.add_child(art)
	var center: Vector3 = HomesteadCatalog.BOARD
	var timber := Color("5f4328")
	var timber_dark := Color("382719")
	var stone := Color("756f61")
	var cloth := Color("7d2730")

	# Manor platform and simple hall.
	art.box(root, center + Vector3(0, 0.18, 8), Vector3(8.5, 0.36, 6.0), stone)
	art.box(root, center + Vector3(0, 1.55, 8), Vector3(6.8, 2.7, 4.6), Color("8b765b"))
	art.box(root, center + Vector3(0, 3.10, 8), Vector3(7.4, 0.38, 5.2), timber_dark)

	# Palisade frontage with a central approach.
	for x_value in [-12.0, -9.0, -6.0, 6.0, 9.0, 12.0]:
		art.box(root, center + Vector3(float(x_value), 1.4, -8), Vector3(2.7, 2.8, 0.42), timber)
	for z_value in [-5.0, -2.0, 1.0, 4.0, 7.0, 10.0]:
		art.box(root, center + Vector3(-13.4, 1.4, float(z_value)), Vector3(0.42, 2.8, 2.7), timber)
		art.box(root, center + Vector3(13.4, 1.4, float(z_value)), Vector3(0.42, 2.8, 2.7), timber)

	# Gate posts and banners.
	for x_value in [-3.7, 3.7]:
		art.box(root, center + Vector3(float(x_value), 2.0, -8), Vector3(0.72, 4.0, 0.72), timber_dark)
		art.box(root, center + Vector3(float(x_value), 3.3, -7.55), Vector3(1.0, 1.8, 0.12), cloth)

	# Training yard props.
	for x_value in [-5.0, 0.0, 5.0]:
		art.box(root, center + Vector3(float(x_value), 0.45, 2.0), Vector3(0.34, 0.9, 0.34), timber_dark)
		art.box(root, center + Vector3(float(x_value), 1.0, 2.0), Vector3(0.9, 0.18, 0.18), timber)
