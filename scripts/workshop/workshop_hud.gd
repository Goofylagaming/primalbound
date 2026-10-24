class_name WorkshopHUD
extends MagicHUD

var workshop_view:=false
var workshop_job_rows:Array[Label]=[]
var workshop_header:Label
var workshop_refresh_clock:=0.0
var summon_button:Button

func setup(world:Node)->void:
 super.setup(world)
 reset_confirm.title="Start a new M18 expedition?"
 reset_confirm.dialog_text="Reset M18 Workshop progress? M17 remains unchanged and the previous valid M18 checkpoint is backed up."
 import_confirm.title="Import M17 progress?"
 import_confirm.dialog_text="Replace M18 with a copy of M17? All Magic, Ranged, Melee, settlements and progression carry forward. M17 remains untouched. Workshops start at Level 1."
 for c in import_confirm.confirmed.get_connections():import_confirm.confirmed.disconnect(c.callable)
 import_confirm.confirmed.connect(func():get_tree().paused=false;pause_panel.hide();adventure.import_m17())
 for b in pause_panel.find_children("*","Button",true,false):
  if b.text=="Import M16 progress...":b.text="Import M17 progress..."
 for l in root_control.find_children("*","Label",true,false):
  if l.text=="PRIMALBOUND / M17":l.text="PRIMALBOUND / M18"
 target_text.text="G summon / X recall / Q skill / V stance"
 var rows:=command_panel.find_children("*","HBoxContainer",true,false)
 if not rows.is_empty():
  var command_row:=rows[0] as HBoxContainer
  summon_button=_button(command_row,"SUMMON [G]",func():adventure.toggle_companion_summon())
  summon_button.custom_minimum_size.x=145
  summon_button.focus_mode=Control.FOCUS_NONE
  command_panel.offset_left=-535;command_panel.offset_right=535
 set_status("M18 / Workshop Orders. G summons or dismisses your companion; summoned companions trail behind instead of standing on your clicks.")

func _workshop_note()->String:
 var s:=adventure.fstate as WorkshopState;var info:=s.workshop_summary()
 return "WORKBENCH LV.%d / queue %d/%d / active %d / waiting %d / ready %d / speed x%.2f"%[int(info.level),int(info.jobs),int(info.capacity),int(info.active),int(info.waiting),int(info.completed),float(info.speed)]

func open_upgrades()->void:
 workshop_view=false
 super.open_upgrades()
 if not is_instance_valid(modal_content):return
 var box:=VBoxContainer.new();modal_content.add_child(box);modal_content.move_child(box,1)
 _label(box,_workshop_note(),13,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 var row:=HBoxContainer.new();box.add_child(row)
 _button(row,"Work Orders",open_workshop)
 _button(row,"Queue Field Dressing",_queue_dressing)
 _add_order_batch_selector(box)
 _label(box,"CRAFT now creates a timed work order and reserves its materials immediately. BUY remains instant.",12).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART

func _queue_dressing()->void:
 adventure.workshop_queue("dressing","dressing",selected_order_count)
 open_workshop()

func open_workshop()->void:
 workshop_view=true
 var body:=_service_title("WORKSHOP JOB BOARD / PHYSICAL WORKBENCH")
 var s:=adventure.fstate as WorkshopState
 workshop_header=_label(body,_workshop_note(),14,PrimalPalette.AMBER_PALE)
 workshop_header.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 _add_order_batch_selector(body)
 var nav:=HBoxContainer.new();body.add_child(nav)
 _button(nav,"All Equipment",open_upgrades)
 _button(nav,"Ranged & Ammo",open_ranged_supply)
 _button(nav,"Magic & Arcanists",open_magic_supply)
 _button(nav,"Queue Dressing",_queue_dressing)
 var level:=s.workshop_level()
 if level<WorkshopCatalog.MAX_LEVEL:
  var next:=level+1;var cost:=WorkshopCatalog.upgrade_cost(next)
  var up:=_button(body,"Upgrade Workbench to Lv.%d / %dc + %s"%[next,WorkshopCatalog.upgrade_coins(next),SettlementCatalog.cost_text(cost)],_upgrade_workshop)
  up.disabled=not adventure.service_near("smith")
 else:_label(body,"Workbench fully upgraded: two simultaneous jobs, ten queued orders, x1.75 speed.",12)
 _label(body,"ACTIVE + WAITING WORK ORDERS",14,PrimalPalette.AMBER)
 workshop_job_rows.clear()
 var jobs:=s.workshop_jobs();var active:=s.workshop_active_slots()
 if jobs.is_empty():_label(body,"No work orders. Choose a recipe from Equipment, Ranged or Magic.",12)
 for i in range(jobs.size()):
  var job:=jobs[i] as Dictionary
  var label:=_label(body,"",13);label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;workshop_job_rows.append(label)
  _update_job_label(label,job,i<active,s.workshop_speed())
 _label(body,"COMPLETED / SAFE COLLECTION TRAY",14,PrimalPalette.AMBER)
 var completed:=s.workshop_completed()
 if completed.is_empty():_label(body,"Nothing waiting for collection.",12)
 for i in range(completed.size()):
  var job:=completed[i] as Dictionary
  var row:=HBoxContainer.new();body.add_child(row)
  var lock_reason:=s.workshop_lock_reason(job)
  var label:=_label(row,"#%d %s x%d%s"%[int(job.id),str(job.label),int(job.amount)," / "+lock_reason if not lock_reason.is_empty() else ""],13)
  label.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  var collect:=_button(row,"Collect",_collect_workshop.bind(i));collect.disabled=not lock_reason.is_empty()
 _label(body,"Completed items remain here if your gear bag, material pack or matching ammunition stack is full.",12,PrimalPalette.AMBER_PALE).autowrap_mode=TextServer.AUTOWRAP_WORD_SMART

func _update_job_label(label:Label,job:Dictionary,active:bool,speed:float)->void:
 if not is_instance_valid(label):return
 if active:
  var remain:=maxf(0,float(job.duration)-float(job.progress))/maxf(0.01,speed)
  label.text="#%d ACTIVE / %s / %d%% / ~%ds remaining"%[int(job.id),str(job.label),roundi(100.0*float(job.progress)/float(job.duration)),ceili(remain)]
 else:
  label.text="#%d WAITING / %s / materials reserved"%[int(job.id),str(job.label)]

func _upgrade_workshop()->void:
 adventure.workshop_upgrade();open_workshop()

func _collect_workshop(index:int)->void:
 adventure.workshop_collect(index);open_workshop()

func refresh()->void:
 super.refresh()
 if not is_instance_valid(adventure) or not is_instance_valid(summon_button):return
 var summoned:bool=bool(adventure.companion_is_summoned())
 summon_button.text="DISMISS [G]" if summoned else "SUMMON [G]"
 summon_button.disabled=adventure.is_riding() or adventure.transitioning or adventure.pending_spawn or get_tree().paused
 if not summoned and not adventure.is_riding():
  skill_button.disabled=true
  stance_button.disabled=true
  recall_button.disabled=false
  command_hint.text="COMPANION DISMISSED / G: summon / X: recall + summon in Passive mode"
 if is_instance_valid(companion_roster_text):
  companion_roster_text.text+="\nSUMMONING\nG: Summon / Dismiss active companion.\nX: Recall (also summons if dismissed).\n"

func _unhandled_input(event:InputEvent)->void:
 if event is InputEventKey and event.pressed and not event.echo:
  var code:int=event.physical_keycode if event.physical_keycode!=0 else event.keycode
  if code==KEY_G:
   adventure.toggle_companion_summon()
   get_viewport().set_input_as_handled()
   return
 super._unhandled_input(event)

func _process(delta:float)->void:
 super._process(delta)
 if not workshop_view or not is_instance_valid(modal) or not modal.visible:return
 workshop_refresh_clock-=delta
 if workshop_refresh_clock>0:return
 workshop_refresh_clock=0.25
 var s:=adventure.fstate as WorkshopState
 if workshop_job_rows.size()!=s.workshop_jobs().size():
  open_workshop();return
 if is_instance_valid(workshop_header):workshop_header.text=_workshop_note()
 var active:=s.workshop_active_slots();var jobs:=s.workshop_jobs()
 for i in range(workshop_job_rows.size()):_update_job_label(workshop_job_rows[i],jobs[i] as Dictionary,i<active,s.workshop_speed())
