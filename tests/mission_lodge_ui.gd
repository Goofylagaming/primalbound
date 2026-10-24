extends Node
var failures:Array[String]=[]
var checks:=0
var world:Node
func check(ok:bool,message:String)->void:
 checks+=1
 if not ok:failures.append(message);push_error("FAIL: "+message)
func frames(n:int)->void:
 for i in range(n):await get_tree().physics_frame
func _ready()->void:call_deferred("run")
func run()->void:
 world=load("res://scenes/mission_lodge.tscn").instantiate();add_child(world)
 for i in range(900):
  if world.ready_for_play:break
  await frames(1)
 check(world.ready_for_play,"M21 world initializes")
 if not world.ready_for_play:get_tree().quit(1);return
 var s:=world.fstate as MissionLodgeState
 check(s!=null and world.hud is MissionLodgeHUD,"M21 State/HUD wiring")
 check(is_instance_valid(world.lodge_point) and is_instance_valid(world.lodge_art),"physical Board and shelter")
 var board:Vector3=world.lodge_point.global_position
 var nav:RID=world.player.get_world_3d().navigation_map
 var approach:=board+Vector3(0,0,-2)
 var closest:=NavigationServer3D.map_get_closest_point(nav,approach)
 check(Vector2(closest.x,closest.z).distance_to(Vector2(approach.x,approach.z))<1.0,"Board approach on navigation")
 var clear:=true
 for rect in world.scenery.obstacles:
  if rect.grow(0.6).has_point(Vector2(approach.x,approach.z)):clear=false
 for point in world.points:
  if point!=world.lodge_point and point.position.distance_to(board)<4:clear=false
 check(clear,"Lodge approach clears scenery and other services")
 s.frontier=10000;s.unlocked_companions=["ember","cinder","tide"];s.companion_xp={"ember":0,"cinder":0,"tide":0}
 s.map_visits=[0,1,2];s.map_landmarks=[0,1,2];s.map_dungeons=[0];s.visited=[0,1,2];s.landmarks=[0,1,2];s.dungeon_claims=[0]
 world.player.global_position=board+Vector3(0,0.2,-2);await frames(2)
 check(world.lodge_available(),"near Board actions permitted")
 world.lodge_point.interact(world.player)
 check(world.hud.lodge_view and world.hud.modal.visible,"Board opens physical UI")
 world.hud.selected_crew=["cinder","tide"];world.hud.open_mission_lodge()
 if OS.get_cmdline_user_args().has("--lodge-capture"):
  await frames(20);await RenderingServer.frame_post_draw
  get_viewport().get_texture().get_image().save_png("res://reports/M21-board.png")
 var q:=s.quote_mission("fernwood",["cinder","tide"])
 var result:Dictionary=world.lodge_action("dispatch","fernwood",["cinder","tide"],q.token)
 check(result.ok and s.mission_lodge.jobs.size()==1,"Board dispatch")
 var job:Dictionary=s.mission_lodge.jobs[0].duplicate(true)
 check(world.hud.mission_summary().contains("AWAY"),"Journal status")
 world.player.global_position=board+Vector3(10,0.2,0)
 check(not world.lodge_action("recall",job.id,[],s.mission_job_token(job)).ok,"remote recall rejected")
 s.effective_now(job.ready_at);world._lodge_tick();await frames(3)
 check(world.lodge_art.stage_signature.contains("cinder") and world.lodge_art.stage_signature.contains("tide"),"Ready companions physically stage")
 check(not world.lodge_action("collect",job.id,[],s.mission_job_token(job)).ok,"remote collect rejected")
 world.player.global_position=board+Vector3(0,0.2,-2)
 check(not world.lodge_action("collect",job.id,[],"stale").ok,"stale collection review rejected")
 world.hud.open_mission_lodge()
 check(world.hud.job_rows[0].button.text=="COLLECT","Ready collection card")
 check(world.lodge_action("collect",job.id,[],s.mission_job_token(job)).ok,"physical collection")
 check(s.mission_lodge.jobs.is_empty() and world.lodge_art.stage_signature=="[]","returned staging cleaned")
 world.hud.modal.hide();await frames(3)
 await world._switch_zone(1,false);await frames(5)
 check(not is_instance_valid(world.lodge_point) and not is_instance_valid(world.lodge_art),"one global Lodge only")
 check(world.hud.mission_summary().contains("Mosswatch"),"Journal available elsewhere")
 q=s.quote_mission("fernwood",["cinder"])
 check(not world.lodge_action("dispatch","fernwood",["cinder"],q.get("token","")).ok,"remote dispatch rejected")
 await world._switch_zone(0,false);await frames(5)
 check(is_instance_valid(world.lodge_point),"Lodge restored on return")
 var saved:Dictionary=world.snapshot()
 check(MissionLodgeSave.valid(saved),"live World snapshot passes complete inherited save validation")
 check(world.apply_snapshot(saved),"live M21 restore accepted")
 for i in range(900):
  await frames(1)
  if not world.transitioning:break
 check(not world.transitioning and world.hud.save_status.contains("M21"),"inherited restore chain returns to M21")
 world.player.global_position=world.lodge_point.global_position+Vector3(0,0.2,-2)
 # Simulated failing persistence must not leave an in-memory committed mission.
 world.testing=false;world.frontier_store=FailingSave.new()
 q=s.quote_mission("fernwood",["cinder"])
 var before:=s.snapshot()
 result=world.lodge_action("dispatch","fernwood",["cinder"],q.token)
 check(not result.ok and s.mission_lodge.jobs.is_empty() and s.mission_lodge.next_id==before.mission_lodge.next_id,"failed save rolls transaction back")
 world.testing=true
 world.queue_free();await frames(3)
 print("[Primalbound World] M21 UI PASS: %d checks"%checks if failures.is_empty() else "FAIL: M21 physical Lodge")
 get_tree().quit(0 if failures.is_empty() else 1)
class FailingSave extends MissionLodgeSave:
 func write_save(_data:Dictionary,_path:String=LODGE_PATH)->bool:
  last_error="test write failure";return false

