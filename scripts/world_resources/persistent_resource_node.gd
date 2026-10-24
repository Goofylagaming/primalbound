class_name PersistentResourceNode
extends ResourceNode

const LABEL_DISTANCE:=9.0

var resource_id:String
var map_key:String
var hotspot_id:=""
var fossil_visual:=false
var resource_state:WorldResourcesState
var adventure:Node
var ready_timestamp:=0.0
var depleted:=false
var hit_shape:CollisionShape3D

func _ready()->void:
 gathered.connect(_gathered)
 super._ready()
 hit_shape=_collision_shape()
 ready_timestamp=resource_state.ready_at(map_key,node_id)
 _sync_availability(true)
 _update_label_visibility()

func gather_cooldown_seconds()->float:return WorldResourceCatalog.respawn(resource_id)
func gather_yield()->int:
 var d:=WorldResourceCatalog.definition(resource_id)
 return int(d.base_yield if hotspot_id.is_empty() else d.hotspot_yield)

func _collision_shape()->CollisionShape3D:
 for child in get_children():
  if child is CollisionShape3D:return child as CollisionShape3D
 return null

func _gathered(_id:String,_item:String,_amount:int)->void:
 resource_state.deplete(map_key,node_id,resource_id,hotspot_id)
 ready_timestamp=resource_state.ready_at(map_key,node_id)
 _sync_availability(true)
 if is_instance_valid(adventure):adventure.save_progress(false)

func _set_depleted(value:bool,force:bool=false)->void:
 if depleted==value and not force:return
 depleted=value
 collision_layer=0 if depleted else 2
 if is_instance_valid(hit_shape):hit_shape.set_deferred("disabled",depleted)
 if is_instance_valid(visual):
  visual.visible=not depleted
  # Never reuse the old ResourceNode 40% cooldown scale. A harvested node is
  # either present at full size or fully depleted.
  visual.scale=Vector3.ONE
 if is_instance_valid(label):
  label.visible=false if depleted else _label_should_show()

func _sync_availability(force:bool=false)->void:
 cooldown=maxf(0,(ready_timestamp-WorldResourcesState.now_ms())/1000.0)
 if cooldown<=0 and ready_timestamp>0:
  resource_state.expire(map_key,node_id);ready_timestamp=0
 _set_depleted(cooldown>0,force)

func _label_should_show()->bool:
 if depleted:return false
 if is_instance_valid(actor):return true
 if not is_instance_valid(adventure) or not is_instance_valid(adventure.player):return false
 return adventure.player.global_position.distance_to(global_position)<=LABEL_DISTANCE

func _update_label_visibility()->void:
 if is_instance_valid(label):label.visible=_label_should_show()

func _physics_process(delta:float)->void:
 _sync_availability()
 if depleted:
  _update_label_visibility()
  return
 super._physics_process(delta)
 if actor==null:label.text=display_name+"\nClick to gather / "+skill
 _update_label_visibility()

func interact(player:Node)->void:
 _sync_availability()
 if depleted:return
 super.interact(player)
 _update_label_visibility()

func _exit_tree()->void:
 if is_instance_valid(actor):actor.cancel_action()
 actor=null

func _create_resource_visual()->void:
 var family:String=WorldResourceCatalog.definition(resource_id).visual_family
 if family in ["timber","fern","stone"] and not fossil_visual:
  super._create_resource_visual();return
 var art:=WorldArt.new();visual.add_child(art)
 if family=="reed":
  for i in range(7):
   var angle:=i*TAU/7;var pos:=Vector3(cos(angle)*0.55,0,sin(angle)*0.55)
   var height:=1.3+float(i%3)*0.23
   art.post(visual,pos+Vector3(0,height/2,0),0.035,height,Color("6e8849"))
   art.post(visual,pos+Vector3(0,height,0),0.09,0.32,Color("8c663d"))
   art.box(visual,pos+Vector3(0.12,0.6,0),Vector3(0.36,0.045,0.09),Color("698f51"))
 else:
  art.rock(visual,Vector3.ZERO,Vector3(1.0,0.65,0.85),Color("343940") if family=="ash" else Color("73736c"),81)
  for i in range(4):
   if fossil_visual:
    var bone:=art.post(visual,Vector3(-0.4+i*0.26,0.64,0),0.09,0.7,Color("d2c5a6"))
    bone.rotation.z=PI/2
   else:
    var shard:=PrismMesh.new();shard.size=Vector3(0.16,0.45 if family=="ash" else 0.85,0.2)
    var mesh:=art.mesh_at(visual,shard,Vector3(-0.4+i*0.26,0.65,0),Color("c58455") if family=="ash" else Color("8fc7bc"))
    mesh.rotation.z=-0.2+i*0.14
