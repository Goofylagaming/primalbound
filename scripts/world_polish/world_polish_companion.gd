class_name WorldPolishCompanion
extends WorkshopCompanion
## M20.1: safe summon placement, wider exploration spacing and interaction-aware following.

const EXPLORE_ANCHOR := Vector3(3.2,0,4.8)
const INTERACTION_ANCHOR := Vector3(-4.2,0,5.8)
const SUMMON_CANDIDATES := [
	Vector3(3.0,0,4.4),
	Vector3(-3.0,0,4.4),
	Vector3(4.4,0,5.8),
	Vector3(-4.4,0,5.8),
	Vector3(0,0,6.4)
]
var interaction_bias := false
var interaction_check := 0.0

func _physics_process(delta:float)->void:
	if summoned and not ridden:
		interaction_check-=delta
		if interaction_check<=0:
			interaction_check=0.30
			interaction_bias=_player_near_interactable()
	super._physics_process(delta)

func _player_near_interactable()->bool:
	if not is_instance_valid(player) or get_tree()==null:return false
	for node in get_tree().get_nodes_in_group("interactable"):
		if node==self or not is_instance_valid(node) or not node is Node3D:continue
		if player.global_position.distance_to((node as Node3D).global_position)<=4.5:return true
	return false

func follow_destination(fighting:bool,enemy:Node3D)->Vector3:
	if fighting and is_instance_valid(enemy):return enemy.global_position
	var anchor:=INTERACTION_ANCHOR if interaction_bias else EXPLORE_ANCHOR
	return player.global_position+player.global_transform.basis*anchor

func recovery_destination()->Vector3:
	var safe:Vector3=safe_summon_position()
	if safe.is_finite():return safe
	return player.global_position+player.global_transform.basis*Vector3(0,0,6.0)

func safe_summon_position()->Vector3:
	if not is_instance_valid(player):return Vector3(INF,INF,INF)
	for local in SUMMON_CANDIDATES:
		var desired:Vector3=player.global_position+player.global_transform.basis*(local as Vector3)
		var candidate:Vector3=WorldNavigation.nearest(self,desired)
		if not candidate.is_finite() or candidate.distance_to(desired)>3.0:continue
		candidate+=Vector3(0,0.1,0)
		if candidate.distance_to(player.global_position)<2.4:continue
		if not _clear_of_interactables(candidate):continue
		if not _clear_of_world(candidate):continue
		return candidate
	return Vector3(INF,INF,INF)

func _clear_of_interactables(candidate:Vector3)->bool:
	if get_tree()==null:return true
	for node in get_tree().get_nodes_in_group("interactable"):
		if node==self or not is_instance_valid(node) or not node is Node3D:continue
		if candidate.distance_to((node as Node3D).global_position)<2.35:return false
	return true

func _clear_of_world(candidate:Vector3)->bool:
	if get_world_3d()==null:return false
	var shape:=ride_shape()
	if not ridden:shape.height=2.7 if companion_id=="cinder" else 1.65
	var query:=PhysicsShapeQueryParameters3D.new()
	query.shape=shape
	query.transform=Transform3D(Basis.IDENTITY,candidate+Vector3(0,shape.height/2.0,0))
	query.collision_mask=1
	query.collide_with_areas=false
	query.collide_with_bodies=true
	return get_world_3d().direct_space_state.intersect_shape(query,4).is_empty()

func set_summoned(value:bool,reposition:bool=true)->bool:
	if not value:return super.set_summoned(false,reposition)
	if ridden:return false
	if not reposition:return super.set_summoned(true,false)
	var safe:=safe_summon_position()
	if not safe.is_finite():
		super.set_summoned(false,false)
		if is_instance_valid(player):player.emit_status("No safe space to summon your companion here. Move into a clearer area.")
		return false
	if not super.set_summoned(true,false):return false
	global_position=safe
	_target_refresh=0.0
	return true
