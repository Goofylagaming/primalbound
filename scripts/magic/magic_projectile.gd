class_name MagicProjectile
extends Node3D

var target:Node3D
var shooter:Node3D
var magic_world:Node
var source_state:MagicState
var spell_id:String=""
var damage:float=0.0
var speed:float=26.0
var remaining:float=16.0
var direction:=Vector3.FORWARD
var hostile:=false

func _ready()->void:
 add_to_group("magic_projectiles")
 var d:=MagicCatalog.spell(spell_id)
 var mesh:=MeshInstance3D.new();var sphere:=SphereMesh.new();sphere.radius=0.14;sphere.height=0.28;mesh.mesh=sphere
 var mat:=StandardMaterial3D.new();var color:=MagicCatalog.school_color(str(d.get("school","Dawnward")))
 mat.albedo_color=color;mat.emission_enabled=true;mat.emission=color*1.6;mat.roughness=0.25;mesh.material_override=mat;add_child(mesh)
 var light:=OmniLight3D.new();light.light_color=color;light.light_energy=1.2;light.omni_range=2.2;add_child(light)

func _physics_process(delta:float)->void:
 if not is_instance_valid(magic_world) or magic_world.transitioning or not is_instance_valid(target) or not is_instance_valid(shooter):
  queue_free();return
 if hostile:
  if float(target.get("health"))<=0:queue_free();return
 else:
  if bool(target.get("dead")):queue_free();return
 var step:=minf(remaining,speed*delta);var next:=global_position+direction*step
 var query:=PhysicsRayQueryParameters3D.create(global_position,next,1)
 if not get_world_3d().direct_space_state.intersect_ray(query).is_empty():queue_free();return
 var aim:=target.global_position+Vector3(0,1.0,0)
 if Geometry3D.get_closest_point_to_segment(aim,global_position,next).distance_to(aim)<0.75:
  if hostile:target.take_damage(damage,shooter)
  else:
   target.take_damage(damage,false)
   if source_state!=null:
    source_state.magic_xp=mini(100000000,source_state.magic_xp+4)
    source_state.changed.emit()
   if is_instance_valid(magic_world) and magic_world.has_method("magic_impact"):magic_world.magic_impact(spell_id,target)
  queue_free();return
 global_position=next;remaining-=step
 if remaining<=0:queue_free()
