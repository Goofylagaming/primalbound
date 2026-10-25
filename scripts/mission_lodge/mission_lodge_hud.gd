class_name MissionLodgeHUD
extends WorldResourcesHUD
var lodge_view:=false
var selected_route:="fernwood"
var selected_crew:Array=[]
var lodge_refresh:=0.0
var job_rows:Array=[]
var lodge_notice:=""
func setup(world:Node)->void:
 super.setup(world)
 reset_confirm.title="Start a new M21 expedition?"
 reset_confirm.dialog_text="Reset M21 progress? Your M20.2/M20.3 source save remains unchanged. The previous valid M21 checkpoint is backed up."
 import_confirm.title="Import M20.2 / M20.3 progress?"
 import_confirm.dialog_text="Replace M21 with a copy of the schema-202 save? All inherited progress carries forward. The source save remains untouched."
 for c in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(c.callable)
 import_confirm.confirmed.connect(func():get_tree().paused=false;pause_panel.hide();adventure.import_m20_2())
 for b in pause_panel.find_children("*","Button",true,false):
  if b.text=="Import M20.1 progress...":b.text="Import M20.2 / M20.3 progress..."
 for l in root_control.find_children("*","Label",true,false):
  if l.text=="PRIMALBOUND / M20.2":l.text="PRIMALBOUND / M21"
 set_status("M21 / Expedition Lodge. Send reserve companions from the Board beside Mosswatch Sanctuary. J shows mission status anywhere.")
func _service_title(title:String)->VBoxContainer:
 lodge_view=false;job_rows.clear()
 return super._service_title(title)
func mission_summary()->String:
 var s:=adventure.fstate as MissionLodgeState
 if s==null:return ""
 var text:="\nEXPEDITION LODGE / %d of %d slots / %d Bones\n"%[s.mission_lodge.jobs.size(),s.mission_slots(),s.wallet_count("bones")]
 for job in s.mission_lodge.jobs:text+=MissionLodgeCatalog.route(job.route_id).name+" / "+_job_status(job)+"\n"
 return text+"Mosswatch Lodge / Need Bones? Fernwood Foraging pays 40 Bones after 15 minutes (frontier 1). Missions need reserve crew: leave one companion off your active team at the Armoury, then dispatch and collect here.\n"
func _guide_summary(s:FieldGuideState)->String:return super._guide_summary(s)+mission_summary()
func _job_status(job:Dictionary)->String:
 var left:=maxf(0,float(job.ready_at)-(adventure.fstate as MissionLodgeState).effective_now())
 return "READY — collect at Lodge" if left<=0 else "AWAY / %dh %02dm %02ds"%[int(left/3600000),int(left/60000)%60,int(left/1000)%60]
func _reward_text(reward:Dictionary)->String:
 var text:="%d Bones"%reward.bones
 for item in reward.cargo:text+="\n%s ×%d"%[item,reward.cargo[item]]
 return text
func open_mission_lodge()->void:
 var body:=_service_title("EXPEDITION LODGE / MOSSWATCH")
 lodge_view=true
 var s:=adventure.fstate as MissionLodgeState
 _label(body,"%d / %d slots occupied · %d completed · %d Bones"%[s.mission_lodge.jobs.size(),s.mission_slots(),s.mission_lodge.completed_total,s.wallet_count("bones")],14)
 _label(body,"Need Bones? Fernwood Foraging gives 40 Bones after 15 minutes (frontier 1). Missions only use reserve companions: at the Armoury, uncheck one starter and press APPLY TEAM, then select that reserve here. Collect ready missions at this Board.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 _label(body,"Slots unlock at 0 / 5 / 20 collections. Dispatched crew stays Away until collected or recalled.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 if not lodge_notice.is_empty():_label(body,lodge_notice,13,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 for job in s.mission_lodge.jobs:
  var names:Array[String]=[]
  for id in job.members:names.append(CompanionCatalog.profile(id).name)
  _label(body,MissionLodgeCatalog.route(job.route_id).name+" / "+", ".join(names),15)
  var status:=_label(body,_job_status(job),13)
  _label(body,_reward_text(job.reward_snapshot),12)
  var ready:bool=s.effective_now()>=job.ready_at
  var button:=_button(body,"COLLECT" if ready else "RECALL (no reward)",func():_lodge_act("collect" if ready else "recall",job.id,s.mission_job_token(job)))
  job_rows.append({"label":status,"job":job,"ready":ready,"button":button})
 var columns:=HBoxContainer.new();columns.add_theme_constant_override("separation",12);body.add_child(columns)
 var routes:=VBoxContainer.new();routes.custom_minimum_size.x=205;columns.add_child(routes)
 var crew:=VBoxContainer.new();crew.custom_minimum_size.x=190;columns.add_child(crew)
 var details:=VBoxContainer.new();details.custom_minimum_size.x=230;details.size_flags_horizontal=Control.SIZE_EXPAND_FILL;columns.add_child(details)
 _label(routes,"ROUTES",15);_label(crew,"RESERVE CREW (1–2)",15);_label(details,"DISPATCH REVIEW",15)
 for route in MissionLodgeCatalog.all_routes():
  var button:=_button(routes,route.name,func():selected_route=route.id;lodge_notice="";open_mission_lodge())
  button.add_theme_font_size_override("font_size",12)
  button.disabled=not MissionLodgeCatalog.route_unlocked(s,route.id)
  button.tooltip_text="Frontier %d · %d completed missions"%[route.frontier,route.completed]
 for id in CompanionCatalog.ORDER:
  var reason:=s.mission_crew_reason(id)
  var button:=CheckBox.new();button.text=CompanionCatalog.profile(id).name;button.button_pressed=id in selected_crew;button.disabled=not reason.is_empty();crew.add_child(button)
  button.toggled.connect(func(on:bool):
   if on and not id in selected_crew:selected_crew.append(id)
   elif not on:selected_crew.erase(id)
   open_mission_lodge())
  _label(crew," / ".join(MissionLodgeCatalog.LEGACY_TAGS[id]),11)
  _label(crew,"Growth %d%%"%int(s.companion_level(id)/20.0*100),11)
  if not reason.is_empty():_label(crew,reason,11).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 var r:=MissionLodgeCatalog.route(selected_route)
 _label(details,r.name,14).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 _label(details,"%d minutes · frontier %d\n%d completed required"%[r.duration_seconds/60,r.frontier,r.completed],12)
 _label(details,"BASE REWARD\n"+_reward_text(r.reward),12)
 var quote:=s.quote_mission(selected_route,selected_crew)
 if quote.ok:
  _label(details,"Growth +%d%%\nRoles +%d%%\nTwo-member team +%d%%\nMastery +%d%%\nTOTAL +%d%%"%[quote.bonus.growth,quote.bonus.role,quote.bonus.team,quote.bonus.mastery,quote.bonus.total],12)
  _label(details,"FROZEN REWARD\n"+_reward_text(quote.reward),13,PrimalPalette.AMBER_PALE)
 else:_label(details,quote.reason,12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 var dispatch:=_button(details,"DISPATCH",func():_lodge_act("dispatch",selected_route,quote.get("token","")))
 dispatch.disabled=not quote.ok or not adventure.lodge_available()
func _lodge_act(action:String,id:String,token:String)->void:
 var result:Dictionary=adventure.lodge_action(action,id,selected_crew.duplicate(),token)
 lodge_notice=result.reason
 if result.ok and action=="dispatch":selected_crew.clear()
 open_mission_lodge()
func _process(delta:float)->void:
 super._process(delta)
 if not lodge_view or not is_instance_valid(modal) or not modal.visible:return
 lodge_refresh-=delta
 if lodge_refresh>0:return
 lodge_refresh=0.5
 for row in job_rows:
  if not is_instance_valid(row.label):continue
  var ready:bool=(adventure.fstate as MissionLodgeState).effective_now()>=row.job.ready_at
  if ready!=row.ready:open_mission_lodge();return
  row.label.text=_job_status(row.job)
  row.button.disabled=not adventure.lodge_available()

