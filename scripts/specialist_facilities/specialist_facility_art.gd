class_name SpecialistFacilityArt
extends Node3D

var facility_id := "archive"
var facility_name := "FOSSIL ARCHIVE"
var level := 0
var art:WorldArt
var level_bits:Node3D
var exhibit_bits:Node3D
var plant_bits:Node3D

func _ready() -> void:
	art = WorldArt.new()
	add_child(art)
	level_bits = Node3D.new()
	level_bits.name = "LevelDetails"
	add_child(level_bits)
	exhibit_bits = Node3D.new()
	exhibit_bits.name = "FieldGuideExhibits"
	add_child(exhibit_bits)
	plant_bits = Node3D.new()
	plant_bits.name = "PlantResearchExhibits"
	add_child(plant_bits)
	if facility_id == "herbalist":
		_build_herbalist()
	else:
		_build_archive()
	set_level(level)

func _build_herbalist() -> void:
	art.box(self, Vector3(0,0.15,0), Vector3(8.5,0.3,7.0), Color("74614a"))
	for x in [-3.5,3.5]:
		for z in [-2.7,2.7]: art.post(self, Vector3(x,1.5,z), 0.16, 3.0, Color("76583a"))
	art.box(self, Vector3(0,3.15,0), Vector3(8.2,0.28,6.7), Color("385647"))
	art.box(self, Vector3(0,1.0,2.15), Vector3(3.4,0.18,1.2), Color("a58252"))
	for i in 3:
		var pot := art.box(self, Vector3(-2.2 + i * 2.2,0.75,1.55), Vector3(0.75,0.7,0.7), [Color("9e7549"),Color("c09b58"),Color("718d57")][i])
		pot.rotation.y = float(i) * 0.35

func _build_archive() -> void:
	art.box(self, Vector3(0,0.15,0), Vector3(9.0,0.3,7.5), Color("625b50"))
	for x in [-3.6,3.6]:
		for z in [-2.9,2.9]: art.post(self, Vector3(x,1.6,z), 0.18, 3.2, Color("5c4e40"))
	art.box(self, Vector3(0,3.35,0), Vector3(8.7,0.3,7.2), Color("4d514b"))
	for x in [-2.55,2.55]:
		art.box(self, Vector3(x,1.15,1.9), Vector3(1.1,1.7,0.55), Color("765d45"))
		art.box(self, Vector3(x,2.0,1.9), Vector3(1.15,0.12,0.65), Color("ab8a5e"))
	var fossil := MeshInstance3D.new()
	var mesh := TorusMesh.new()
	mesh.inner_radius = 0.42
	mesh.outer_radius = 0.62
	fossil.mesh = mesh
	fossil.position = Vector3(0,1.35,1.65)
	fossil.rotation.x = 1.2
	fossil.material_override = PrimalPalette.material(Color("dbc79a"))
	fossil.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(fossil)

func set_field_guide_specimens(species_ids:Array[String]) -> void:
	if not is_instance_valid(exhibit_bits):
		return
	for child in exhibit_bits.get_children():
		child.queue_free()
	for index in mini(3,species_ids.size()):
		var id := species_ids[index]
		var profile := FieldGuideCatalog.profile(id)
		if profile.is_empty():
			continue
		var stand := Node3D.new()
		stand.name = "Fossil_"+id
		stand.position = Vector3(-2.45+float(index)*2.45,0,1.72)
		exhibit_bits.add_child(stand)
		var plinth := MeshInstance3D.new()
		var plinth_mesh := BoxMesh.new()
		plinth_mesh.size = Vector3(1.45,0.16,0.75)
		plinth.mesh = plinth_mesh
		plinth.position = Vector3(0,0.48,0)
		plinth.material_override = PrimalPalette.material(Color("78634a"))
		stand.add_child(plinth)
		var fossil := MeshInstance3D.new()
		var fossil_mesh := PrismMesh.new()
		fossil_mesh.size = Vector3(0.78,0.62,0.28)
		fossil.mesh = fossil_mesh
		fossil.position = Vector3(0,0.92,0)
		fossil.material_override = PrimalPalette.material(Color("dbc79a"))
		fossil.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		stand.add_child(fossil)
		var label := Label3D.new()
		label.text = str(profile.name)
		label.position = Vector3(0,1.38,0.04)
		label.font_size = 15
		label.pixel_size = 0.01
		label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		label.modulate = PrimalPalette.AMBER_PALE
		stand.add_child(label)

func set_palaeontology_exhibits(species_ids:Array[String],researched:Array,research_trophies:int,archive_level:int)->void:
	if not is_instance_valid(exhibit_bits):return
	for child in exhibit_bits.get_children():child.queue_free()
	var ordered:Array[String]=[]
	for id in FieldGuideCatalog.ORDER:
		if id in species_ids:ordered.append(id)
	var capacity:=M33Catalog.display_capacity(archive_level)
	var shown:=mini(capacity,ordered.size())
	for index in shown:
		var id:=ordered[index]
		var row:=int(index/4);var column:=index%4
		var stand:=Node3D.new();stand.name="SpeciesExhibit_"+id
		stand.position=Vector3(-3.05+float(column)*2.03,0,1.72 if row==0 else -1.12)
		exhibit_bits.add_child(stand)
		var plinth:=MeshInstance3D.new();var plinth_mesh:=BoxMesh.new();plinth_mesh.size=Vector3(1.5,0.16,0.82)
		plinth.mesh=plinth_mesh;plinth.position.y=0.46;plinth.material_override=PrimalPalette.material(Color("78634a"));stand.add_child(plinth)
		var specimen:=ActorVisual.new();specimen.name="SpeciesModel_"+id
		specimen.configure(WorldCreatureRegistry.visual_role_for_species(id),Color("e3d1a5"))
		specimen.position=Vector3(0,0.54,0);specimen.scale=Vector3.ONE*0.23;specimen.rotation.y=-0.38
		stand.add_child(specimen)
		var label:=Label3D.new();label.text=M33Catalog.species_name(id)+(" · STUDIED" if id in researched else " · SPECIMEN")
		label.position=Vector3(0,1.24,0.05);label.font_size=11;label.pixel_size=0.009
		label.billboard=BaseMaterial3D.BILLBOARD_ENABLED;label.modulate=PrimalPalette.AMBER_PALE;stand.add_child(label)
	var title:=Label3D.new();title.name="PalaeontologyTrophyBoard"
	title.text="PALAEONTOLOGY / %d OF 21 STUDIED / %d TROPHIES"%[researched.size(),research_trophies]
	title.position=Vector3(0,2.65,-2.85);title.font_size=18;title.pixel_size=0.011
	title.billboard=BaseMaterial3D.BILLBOARD_ENABLED;title.modulate=PrimalPalette.AMBER;exhibit_bits.add_child(title)
	for index in mini(4,research_trophies):
		var pedestal:=MeshInstance3D.new();var pedestal_mesh:=CylinderMesh.new()
		pedestal_mesh.top_radius=0.17;pedestal_mesh.bottom_radius=0.23;pedestal_mesh.height=0.55
		pedestal.mesh=pedestal_mesh;pedestal.position=Vector3(-2.45+float(index)*1.65,0.36,-2.55)
		pedestal.material_override=PrimalPalette.material(Color("b18a46"));exhibit_bits.add_child(pedestal)
		var trophy:=MeshInstance3D.new();var trophy_mesh:=PrismMesh.new();trophy_mesh.size=Vector3(0.34,0.42,0.15)
		trophy.mesh=trophy_mesh;trophy.position=Vector3(-2.45+float(index)*1.65,0.82,-2.55)
		trophy.material_override=PrimalPalette.material(Color("e4cb83"));exhibit_bits.add_child(trophy)

func set_plant_research(rank:int) -> void:
	if not is_instance_valid(plant_bits):
		return
	for child in plant_bits.get_children():
		child.queue_free()
	var names := ["Marsh Mint","Redroot","Elder Bloom"]
	var colors := [Color("83a06a"),Color("a45e49"),Color("e2bb5f")]
	for index in mini(3,clampi(rank,0,3)):
		var plant := Node3D.new()
		plant.name = "ResearchPlant_%d"%(index+1)
		plant.position = Vector3(-2.2+float(index)*2.2,0.9,1.42)
		plant_bits.add_child(plant)
		var stem := MeshInstance3D.new()
		var stem_mesh := CylinderMesh.new()
		stem_mesh.top_radius = 0.07
		stem_mesh.bottom_radius = 0.12
		stem_mesh.height = 0.64
		stem.mesh = stem_mesh
		stem.material_override = PrimalPalette.material(Color("55764d"))
		plant.add_child(stem)
		for leaf_index in 2:
			var leaf := MeshInstance3D.new()
			var leaf_mesh := PrismMesh.new()
			leaf_mesh.size = Vector3(0.46,0.18,0.16)
			leaf.mesh = leaf_mesh
			leaf.position = Vector3(-0.2 if leaf_index==0 else 0.2,0.16,0)
			leaf.rotation.z = 0.35 if leaf_index==0 else -0.35
			leaf.material_override = PrimalPalette.material(colors[index])
			leaf.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			plant.add_child(leaf)
		var label := Label3D.new()
		label.text = names[index]
		label.position = Vector3(0,0.86,0)
		label.font_size = 13
		label.pixel_size = 0.009
		label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		label.modulate = PrimalPalette.AMBER_PALE
		plant.add_child(label)

func set_level(value:int) -> void:
	level = clampi(value,0,3)
	if not is_instance_valid(level_bits):
		return
	for child in level_bits.get_children():
		child.queue_free()
	var label := Label3D.new()
	label.text = "UNBUILT" if level == 0 else "LEVEL %s" % ["I","II","III"][level-1]
	label.position = Vector3(0,4.3,2.8)
	label.font_size = 25
	label.pixel_size = 0.014
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.modulate = PrimalPalette.AMBER_PALE
	level_bits.add_child(label)
	for index in level:
		var lamp := MeshInstance3D.new()
		var mesh := SphereMesh.new()
		mesh.radius = 0.24
		mesh.height = 0.48
		lamp.mesh = mesh
		lamp.position = Vector3(-0.65 + index * 0.65,0.5,3.75)
		lamp.material_override = PrimalPalette.material(Color("d6a844"))
		lamp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		level_bits.add_child(lamp)
	var name_label := Label3D.new()
	name_label.text = facility_name
	name_label.position = Vector3(0,4.9,2.8)
	name_label.font_size = 26
	name_label.pixel_size = 0.014
	name_label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	name_label.modulate = PrimalPalette.AMBER
	level_bits.add_child(name_label)
