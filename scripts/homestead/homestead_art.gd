class_name HomesteadArt
extends RefCounted
## Original simple geometry. Building walls feed the existing navigation bake.
static func build(world: Node) -> void:
	var art: WorldArt=world.scenery
	var s:=world.fstate as HomesteadState
	art.box(art,Vector3(-48,0.012,76),Vector3(64,0.024,24),Color("677054"))
	world._path([Vector3(-48,0,53),Vector3(-48,0,65),Vector3(-78,0,65)])
	world._path([Vector3(-78,0,65),Vector3(-78,0,76),Vector3(-16,0,76),Vector3(-16,0,65),Vector3(-48,0,65)])
	world._label3("MOSSWATCH HOMESTEAD",Vector3(-48,4,64),Color("f0d99f"),32)
	for index in range(HomesteadCatalog.PLOTS):
		var p:=HomesteadCatalog.plot_position(index)
		var building:=s.building_at(index)
		for x in [-4,4]:
			for z in [-4,4]: art.post(art,p+Vector3(x,0.3,z),0.07,0.6,Color("b09a62"))
		if building.is_empty():
			world._label3("PLOT %d" % (index+1),p+Vector3(0,0.6,0),Color("c9d1aa"),18)
			continue
		var kind: String=building.kind
		if kind in ["home","cottage"]:
			_house(world,p,index,kind=="home")
		else:
			_workplace(world,p,kind)
		world._label3("%d / %s" % [index+1,HomesteadCatalog.BUILDINGS[kind].name],p+Vector3(0,4.8,0),Color("f0d99f"),18)
	for id in HomesteadCatalog.PEOPLE:
		if not s.villagers.has(id): continue
		var resident:=HomesteadVillager.new()
		resident.resident_id=id;resident.adventure=world
		resident.position=Vector3(-74+HomesteadCatalog.PEOPLE.find(id)*9,0.1,76)
		world.zone_root.add_child(resident)

static func _house(world: Node, p: Vector3, index: int, personal: bool) -> void:
	var art: WorldArt=world.scenery
	var basis:=Basis(Vector3.UP,PI if index>=5 else 0.0)
	var walls: Array=[
		[Vector3(-3.6,1.45,0),Vector3(0.3,2.9,6.8)],
		[Vector3(3.6,1.45,0),Vector3(0.3,2.9,6.8)],
		[Vector3(0,1.45,-3.3),Vector3(7.4,2.9,0.3)],
		[Vector3(-2.8,1.45,3.3),Vector3(1.8,2.9,0.3)],
		[Vector3(2.8,1.45,3.3),Vector3(1.8,2.9,0.3)]
	]
	art.box(art,p+Vector3(0,0.018,0),Vector3(7.2,0.036,6.6),Color("947b53"))
	for spec in walls:
		var at: Vector3=p+basis*spec[0]
		var wall:=art.box(art,at,spec[1],Color("84664b"))
		art.block(at,spec[1]);art.cutaways.append(wall)
	# Roof collision is above the floor and must NOT become a navigation footprint.
	var roof_body:=VisualFactory.add_static_box(art,"HomeRoof",Vector3(8.1,0.25,7.5),p+Vector3(0,3.15,0),Color("335847"),1)
	for child in roof_body.get_children():
		if child is MeshInstance3D: art.cutaways.append(child)
	var roof:=PrismMesh.new();roof.size=Vector3(8.1,1.6,7.5)
	var roof_mesh:=art.mesh_at(art,roof,p+Vector3(0,3.95,0),Color("335847"))
	art.cutaways.append(roof_mesh)
	var bed:=p+basis*Vector3(-1.9,0.3,-1.5)
	art.box(art,bed,Vector3(1.35,0.6,2.2),Color("544631"))
	art.box(art,bed+Vector3(0,0.36,0),Vector3(1.3,0.15,2.15),Color("7a9b75"))
	art.box(art,bed+basis*Vector3(0,0.48,-0.7),Vector3(1.15,0.14,0.5),Color("d2c7a5"))
	art.block(bed,Vector3(1.35,0.6,2.2))
	if personal:
		world._point("camp","Your Hearth / Rest & Heal",p+basis*Vector3(1.2,0,-1.3))
	else:
		FreeProps.add(art,"chest",p+basis*Vector3(1.9,0,-2),0.8)

static func _workplace(world: Node, p: Vector3, kind: String) -> void:
	var art: WorldArt=world.scenery
	if kind=="store":
		for x in [-2,0,2]: FreeProps.add(art,"crates",p+Vector3(x,0,-1.6),1.4)
		art.block(p+Vector3(0,0.8,-1.6),Vector3(6,1.6,2))
		FreeProps.add(art,"chest",p+Vector3(0,0,1.5),1.1)
	elif kind=="garden":
		for x in [-2,0,2]:
			art.box(art,p+Vector3(x,0.05,0),Vector3(1.2,0.1,5),Color("4a3d31"))
			for z in [-2,-1,0,1,2]: art.post(art,p+Vector3(x,0.35,z),0.24,0.6,Color("69994d"),0.03)
	elif kind=="quarry":
		for i in range(3): art.rock(art,p+Vector3(-2+i*2,0,-1.3),Vector3(1.4,1.3,1.4),Color("86918b"),51+i)
		art.block(p+Vector3(0,0.55,-1.3),Vector3(6,1.1,2))
	else:
		for i in range(4):
			var log:=art.post(art,p+Vector3(-1.2+i*0.7,0.45,-1.2),0.32,4.5,Color("705438"))
			log.rotation.x=PI/2
		art.block(p+Vector3(0,0.45,-1.2),Vector3(3,0.9,4.5))
	FreeProps.add(art,"table",p+Vector3(2.6,0,2.2),0.6)
