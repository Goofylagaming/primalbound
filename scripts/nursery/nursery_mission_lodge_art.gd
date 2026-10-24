class_name NurseryMissionLodgeArt
extends MissionLodgeArt

var adventure:Node

func _role_for(id:String,state:MissionLodgeState)->String:
	if state is CompanionPartyState:
		var record:Dictionary=(state as CompanionPartyState).creature(id)
		return str(WorldCreatureRegistry.profile(str(record.get("species_id",""))).get("visual","raptor"))
	return str(CompanionCatalog.profile(id).visual_role)

func refresh_staging(state:MissionLodgeState)->void:
	var ready:Array=[]
	for job in state.mission_lodge.jobs:
		if state.effective_now()>=job.ready_at:ready.append_array(job.members)
	ready.sort();var signature:=str(ready)
	if signature==stage_signature:return
	stage_signature=signature
	for child in staging.get_children():child.hide()
	for i in ready.size():
		var id:=str(ready[i]);var visual:=staging.get_node_or_null("Returned_"+id) as ActorVisual
		if visual==null:
			visual=ActorVisual.new();visual.name="Returned_"+id;staging.add_child(visual);visual.configure(_role_for(id,state));_retain_materials(visual)
		visual.position=Vector3(-2.2+i*2.2,0,4.5);visual.show()

func depart(members:Array)->void:
	for i in members.size():
		var id:=str(members[i]);var visual:=departing.get(id) as ActorVisual
		if visual==null:
			visual=ActorVisual.new();add_child(visual);visual.configure(_role_for(id,adventure.fstate as MissionLodgeState));_retain_materials(visual);departing[id]=visual
		if departure_tweens.has(id):departure_tweens[id].kill()
		visual.position=Vector3(-1.5+i*3,0,3.5);visual.show();visual.locomotion(3.0)
		var tween:=create_tween();departure_tweens[id]=tween
		tween.tween_property(visual,"position",visual.position+Vector3(0,0,9),2.0);tween.tween_callback(visual.hide)
