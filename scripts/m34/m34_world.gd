class_name M34World
extends M33World
## M34 layers biome ambience and authored feedback over the verified M33 world.

var previous_completed_workorders:Dictionary={}
var workorder_audio_initialized:=false
var workorder_state_instance_id:=0

func _ready()->void:
	super._ready()
	name="PrimalboundWorldM34"

func _make_mission_hud()->MissionLodgeHUD:
	return M34HUD.new()

func _process(delta:float)->void:
	super._process(delta)
	if not ready_for_play:return
	_track_workshop_completions()
	M24Music.set_ambience(M34AudioCatalog.ambience_for_region(tier,region,in_dungeon))

func _track_workshop_completions()->void:
	if not fstate is WorkshopState:return
	var state:=fstate as WorkshopState
	var state_id:=state.get_instance_id()
	var current:Dictionary={}
	for map_key in state.workshop_meta:
		var record:Dictionary=state.workshop_meta[map_key]
		for job in record.get("completed",[]):
			if job is Dictionary:current["%s:%s"%[str(map_key),str(job.get("id",""))]]=true
	if not workorder_audio_initialized or state_id!=workorder_state_instance_id:
		workorder_audio_initialized=true;workorder_state_instance_id=state_id;previous_completed_workorders=current;return
	var has_new_completion:=false
	for marker in current:
		if not previous_completed_workorders.has(marker):has_new_completion=true
	previous_completed_workorders=current
	if has_new_completion and is_instance_valid(audio):audio.play("craft")

func nursery_action(action:String,first_id:String="",second_id:String="",token:String="")->Dictionary:
	var result:Dictionary=super.nursery_action(action,first_id,second_id,token)
	if bool(result.get("ok",false)) and action=="hatch" and is_instance_valid(audio):audio.play("hatch")
	return result

func lodge_action(action:String,id:String,members:Array,token:String)->Dictionary:
	var result:Dictionary=super.lodge_action(action,id,members,token)
	if bool(result.get("ok",false)) and action=="collect" and is_instance_valid(audio):audio.play("expedition_return")
	return result

func growth_action(action:String,id:String,amount:int,token:String)->Dictionary:
	var result:Dictionary=super.growth_action(action,id,amount,token)
	if bool(result.get("ok",false)) and action=="prime" and is_instance_valid(audio):audio.play("prime_awaken")
	return result
