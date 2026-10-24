class_name MutantLairArt
extends Node3D

func _ready()->void:
	var ring:=MeshInstance3D.new();var torus:=TorusMesh.new();torus.inner_radius=1.35;torus.outer_radius=1.65
	ring.mesh=torus;ring.position.y=1.9;ring.material_override=PrimalPalette.material(Color("8a6dd1"));ring.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;add_child(ring)
	var core:=MeshInstance3D.new();var sphere:=SphereMesh.new();sphere.radius=0.78;sphere.height=1.56
	core.mesh=sphere;core.position.y=1.9;core.material_override=PrimalPalette.material(Color("6e5ba6"));core.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;add_child(core)
	for x in [-2.0,2.0]:
		var pillar:=MeshInstance3D.new();var mesh:=BoxMesh.new();mesh.size=Vector3(0.65,3.2,0.7)
		pillar.mesh=mesh;pillar.position=Vector3(x,1.6,0);pillar.material_override=PrimalPalette.material(Color("4c4a5f"));add_child(pillar)
	var label:=Label3D.new();label.text="MUTANT LAIR";label.position=Vector3(0,4.1,0);label.modulate=Color("d3c7ff");label.billboard=BaseMaterial3D.BILLBOARD_ENABLED;add_child(label)

