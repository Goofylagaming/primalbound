class_name NurseryArt
extends Node3D

var art:WorldArt
var nursery_bits:Node3D

func _ready()->void:
	art=WorldArt.new();add_child(art)
	# A small open-front breeding shelter with a protected nest area.
	for x in [-2.8,2.8]:
		art.post(self,Vector3(x,1.4,1.8),0.14,2.8,Color("76583a"))
		art.post(self,Vector3(x,1.4,5.6),0.14,2.8,Color("76583a"))
	art.box(self,Vector3(0,2.9,3.7),Vector3(6.6,0.28,4.8),Color("795a3d"))
	art.box(self,Vector3(0,0.22,4.3),Vector3(3.8,0.22,2.2),Color("a8895e"))
	nursery_bits=Node3D.new();nursery_bits.name="IncubatorProgression";add_child(nursery_bits)
	var sign:=Label3D.new();sign.text="NURSERY";sign.position=Vector3(0,3.55,1.9)
	sign.font_size=32;sign.pixel_size=0.015;sign.billboard=BaseMaterial3D.BILLBOARD_ENABLED
	sign.modulate=PrimalPalette.AMBER_PALE;add_child(sign)
	set_facility_state(0,[])

func set_facility_state(level:int,eggs:Array)->void:
	if not is_instance_valid(nursery_bits) or not is_instance_valid(art):return
	for child in nursery_bits.get_children():child.queue_free()
	var capacity:=SpecialistFacilityCatalog.egg_capacity(level)
	var positions: Array[float]=[-1.8,-0.6,0.6,1.8]
	for index in capacity:
		var nest:=Node3D.new()
		nest.name="Incubator_%d"%(index+1)
		nest.position=Vector3(positions[index],0,4.05)
		nursery_bits.add_child(nest)
		var base:=art.box(nest,Vector3(0,0.28,0),Vector3(0.88,0.18,0.82),Color("8b704a"))
		base.rotation.y=float(index)*0.18
		for rim in range(5):
			var angle:=TAU*float(rim)/5.0
			art.post(nest,Vector3(cos(angle)*0.35,0.48,sin(angle)*0.28),0.08,0.34,Color("b18a59"),0.055)
		if index<eggs.size():
			var egg:=MeshInstance3D.new()
			var egg_mesh:=SphereMesh.new();egg_mesh.radius=0.29;egg_mesh.height=0.56
			egg.mesh=egg_mesh;egg.position=Vector3(0,0.69,0)
			var palette: Array[Color]=[Color("dfc88e"),Color("8bb6a0"),Color("d08f67"),Color("8c91c1")]
			egg.material_override=PrimalPalette.material(palette[index%palette.size()])
			egg.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			nest.add_child(egg)
		else:
			var label:=Label3D.new()
			label.text="NEST %d"%(index+1);label.position=Vector3(0,0.76,0)
			label.font_size=12;label.pixel_size=0.008;label.billboard=BaseMaterial3D.BILLBOARD_ENABLED
			label.modulate=PrimalPalette.AMBER_PALE
			nest.add_child(label)
	for index in range(clampi(level,0,3)):
		var brace:=art.box(nursery_bits,Vector3(-2.25+float(index)*1.5,1.18,5.05),Vector3(0.12,1.2,0.12),Color("a58252"))
		brace.rotation.z=-0.18
