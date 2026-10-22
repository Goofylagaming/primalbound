class_name SettlementArt
extends HomesteadArt
## Original simple geometry. Building walls feed the existing navigation bake.
static func build(world: Node) -> void:
	var art: WorldArt=world.scenery
	var s:=world.fstate as SettlementState
	art.box(art,Vector3(-48,0.012,76),Vector3(64,0.024,24),Color("677054"))
	world._path([Vector3(-48,0,53),Vector3(-48,0,65),Vector3(-78,0,65)])
	world._path([Vector3(-78,0,65),Vector3(-78,0,76),Vector3(-16,0,76),Vector3(-16,0,65),Vector3(-48,0,65)])
	world._label3("MOSSWATCH HOMESTEAD",Vector3(-48,4,64),Color("f0d99f"),32)
	for index in range(HomesteadCatalog.PLOTS):
		if s.removed_plots.has(index): continue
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
		for rank in range(int(building.level)):
			art.box(art,p+Vector3(-1+rank,0.65,3.8),Vector3(0.6,0.5,0.12),Color("d6b265"))
		world._label3("%d / %s / Lv.%d" % [index+1,HomesteadCatalog.BUILDINGS[kind].name,int(building.level)],p+Vector3(0,4.8,0),Color("f0d99f"),18)
	for id in SettlementCatalog.PEOPLE:
		if not s.villagers.has(id): continue
		var resident:=SettlementVillager.new()
		resident.resident_id=id;resident.adventure=world
		var i:=SettlementCatalog.PEOPLE.find(id)
		resident.position=Vector3(-75+(i%9)*7,0.1,75+(i/9)*2)
		world.zone_root.add_child(resident)
