class_name HybridVenomField
extends Node3D

var adventure:Node
var attack_power:=0.0
var radius:=4.0
var duration:=5.0
var damage_ratio:=0.08
var slow_ratio:=0.25
var tick_left:=1.0

func configure(world:Node,origin:Vector3,power:float,field_radius:float,seconds:float,ratio:float,slow:float)->void:
	adventure=world;global_position=origin;attack_power=power;radius=field_radius;duration=seconds;damage_ratio=ratio;slow_ratio=slow
	var marker:=MeshInstance3D.new();var disc:=CylinderMesh.new();disc.top_radius=radius;disc.bottom_radius=radius;disc.height=0.07
	marker.mesh=disc;var mat:=StandardMaterial3D.new();mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED;mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color=Color(0.25,0.85,0.72,0.36);marker.material_override=mat;marker.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;add_child(marker)
	var core:=MeshInstance3D.new();var core_mesh:=TorusMesh.new();core_mesh.inner_radius=radius-0.16;core_mesh.outer_radius=radius
	core.mesh=core_mesh;core.position.y=0.08;core.scale.y=0.15;core.material_override=PrimalPalette.material(Color("73d7c8"));core.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;add_child(core)
	set_process(true)

func _process(delta:float)->void:
	duration=maxf(0,duration-delta);tick_left-=delta
	if tick_left<=0:
		tick_left=1.0
		if is_instance_valid(adventure):
			for enemy in adventure.enemies:
				if not is_instance_valid(enemy) or not enemy is FrontierEnemy or enemy.dead:continue
				var offset:Vector3=enemy.global_position-global_position;offset.y=0
				if offset.length()<=radius:
					enemy.take_damage(attack_power*damage_ratio,true)
					enemy.apply_hybrid_status(1.1,0.0,slow_ratio)
	if duration<=0:queue_free()

