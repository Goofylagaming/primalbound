class_name WorkshopState
extends MagicState

var workshop_meta:Dictionary={}

func _init()->void:
 super()
 for key in homesteads.keys():_ensure_workshop(str(key).to_int())

func _fresh_workshop()->Dictionary:
 return {"level":1,"jobs":[],"completed":[],"next_id":1}

func _ensure_workshop(map_id:int)->Dictionary:
 var key:=str(map_id)
 if not workshop_meta.has(key):workshop_meta[key]=_fresh_workshop()
 return workshop_meta[key]

func _bind_record(map_id:int)->bool:
 var ok:=super._bind_record(map_id)
 if ok:_ensure_workshop(map_id)
 return ok

func workshop(map_id:int=active_homestead)->Dictionary:return _ensure_workshop(map_id)
func workshop_level(map_id:int=active_homestead)->int:return int(workshop(map_id).level)
func workshop_jobs(map_id:int=active_homestead)->Array:return workshop(map_id).jobs as Array
func workshop_completed(map_id:int=active_homestead)->Array:return workshop(map_id).completed as Array
func workshop_capacity(map_id:int=active_homestead)->int:return WorkshopCatalog.queue_capacity(workshop_level(map_id))
func workshop_active_slots(map_id:int=active_homestead)->int:return WorkshopCatalog.active_slots(workshop_level(map_id))
func workshop_speed(map_id:int=active_homestead)->float:return WorkshopCatalog.speed(workshop_level(map_id))

func _workshop_spec(kind:String,item:String)->Dictionary:
 if kind=="gear":
  var data:=GearCatalog.item(item)
  if data.is_empty():return {}
  return {"kind":"gear","item":item,"label":str(data.name),"amount":1,"cost":(data.cost as Dictionary).duplicate(true),
   "duration":WorkshopCatalog.job_seconds("gear",data),"required":int(data.required)}
 if kind=="ammo":
  var data:=RangedCatalog.ammo_data(item)
  if data.is_empty():return {}
  return {"kind":"ammo","item":item,"label":str(data.name),"amount":int(data.count),"cost":(data.cost as Dictionary).duplicate(true),
   "duration":WorkshopCatalog.job_seconds("ammo",data),"required":int(data.required)}
 if kind=="dressing" and item=="dressing":
  var cost:Dictionary=(RECIPES["dressing"] as Dictionary).duplicate(true)
  return {"kind":"dressing","item":"dressing","label":"Field Dressing","amount":1,"cost":cost,
   "duration":WorkshopCatalog.job_seconds("dressing"),"required":0}
 return {}

func queue_workshop_job(kind:String,item:String,count:int=1)->bool:
 var meta:=workshop()
 var jobs:=meta.jobs as Array
 if count<1 or count>WorkshopCatalog.MAX_BATCH:return _fail("Choose a batch between 1 and %d work orders."%WorkshopCatalog.MAX_BATCH)
 if jobs.size()+count>workshop_capacity():return _fail("That batch needs %d free queue slots. The Lv.%d Workbench holds %d orders."%[count,workshop_level(),workshop_capacity()])
 var spec:=_workshop_spec(kind,item)
 if spec.is_empty():return _fail("Unknown Workshop recipe.")
 if frontier<=int(spec.required):return _fail("Clear campaign stage %d first."%int(spec.required))
 var unit_cost:=spec.cost as Dictionary
 var total_cost:Dictionary={}
 for material in unit_cost:total_cost[material]=int(unit_cost[material])*count
 for material in total_cost:
  if crafting_available(material)<int(total_cost[material]):return _fail("Need "+SettlementCatalog.cost_text(total_cost)+" across local stock + pack.")
 _spend_crafting(total_cost)
 var first_id:=int(meta.next_id)
 for n in range(count):
  var id:=int(meta.next_id);meta.next_id=id+1
  jobs.append({"id":id,"kind":kind,"item":item,"label":str(spec.label),"amount":int(spec.amount),
   "duration":float(spec.duration),"progress":0.0,"reserved":unit_cost.duplicate(true)})
 last_result="Queued %d x %s as work orders #%d–#%d. Materials reserved now."%[count,spec.label,first_id,int(meta.next_id)-1]
 changed.emit()
 return true

func upgrade_workbench()->bool:
 var meta:=workshop();var next:=int(meta.level)+1
 if next>WorkshopCatalog.MAX_LEVEL:return _fail("Workbench is already level 3.")
 var cost:=WorkshopCatalog.upgrade_cost(next);var coins_needed:=WorkshopCatalog.upgrade_coins(next)
 if coins<coins_needed:return _fail("Need %d expedition coins."%coins_needed)
 for material in cost:
  if crafting_available(material)<int(cost[material]):return _fail("Need "+SettlementCatalog.cost_text(cost)+" across local stock + pack.")
 _spend_crafting(cost);coins-=coins_needed;meta.level=next
 add_reputation(active_homestead,12*next)
 last_result="Workbench upgraded to Lv.%d / queue %d / active %d / speed x%.2f."%[next,workshop_capacity(),workshop_active_slots(),workshop_speed()]
 changed.emit()
 return true

func _finish_job(meta:Dictionary,job:Dictionary)->void:
 var completed:=meta.completed as Array
 completed.append({"id":int(job.id),"kind":str(job.kind),"item":str(job.item),"label":str(job.label),"amount":int(job.amount)})
 award_xp("Crafting",10+int(float(job.duration)/8.0))

func _tick_workshop_record(meta:Dictionary,delta:float)->bool:
 var jobs:=meta.jobs as Array
 if jobs.is_empty():return false
 var completed:=meta.completed as Array
 var active:=mini(WorkshopCatalog.active_slots(int(meta.level)),jobs.size())
 var finished:Array[int]=[]
 for i in range(active):
  var job:=jobs[i] as Dictionary
  job.progress=minf(float(job.duration),float(job.progress)+delta*WorkshopCatalog.speed(int(meta.level)))
  if float(job.progress)>=float(job.duration) and completed.size()<WorkshopCatalog.COMPLETED_CAPACITY:
   _finish_job(meta,job);finished.append(i)
  jobs[i]=job
 for n in range(finished.size()-1,-1,-1):jobs.remove_at(finished[n])
 return not finished.is_empty()

func tick_workshops(delta:float)->void:
 if not is_finite(delta) or delta<=0 or delta>300:return
 var completed_any:=false
 for key in homesteads.keys():
  if _tick_workshop_record(_ensure_workshop(str(key).to_int()),delta):completed_any=true
 if completed_any:changed.emit()

func workshop_lock_reason(job:Dictionary)->String:
 if str(job.get("kind","")) not in ["gear","ammo"]:return ""
 var spec:=_workshop_spec(str(job.kind),str(job.item))
 if spec.is_empty():return "This work order is no longer valid."
 var required:=int(spec.required)
 return "" if frontier>required else "Clear campaign stage %d before collecting this item."%required

func workshop_output_amount(job:Dictionary)->int:
 return maxi(0,int(job.get("amount",0)))

func workshop_output_collected(_job:Dictionary,_output_amount:int)->void:
 pass

func collect_workshop(index:int)->bool:
 var completed:=workshop_completed()
 if index<0 or index>=completed.size():return _fail("Unknown completed work order.")
 var job:=completed[index] as Dictionary
 var lock_reason:=workshop_lock_reason(job)
 if not lock_reason.is_empty():return _fail(lock_reason)
 var output_amount:=workshop_output_amount(job)
 if output_amount<1:return _fail("This completed work order has no valid output.")
 match str(job.kind):
  "gear":
   if gear_used()>=GearCatalog.BAG_CAPACITY:return _fail("Gear bag full. Completed item remains safely at the Workbench.")
   if not obtain(str(job.item)):return _fail("Could not collect gear. Completed item remains safely at the Workbench.")
  "ammo":
   var current:=int(ammunition.get(str(job.item),0));var amount:=output_amount
   if current+amount>RangedCatalog.QUIVER_LIMIT:return _fail("Matching ammunition stack is full. Work order remains safely stored.")
   ammunition[str(job.item)]=current+amount
  "dressing":
   if used()+output_amount>capacity():return _fail("Material pack full. Completed dressing remains safely at the Workbench.")
   inventory["Field Dressing"]=count("Field Dressing")+output_amount
  _:
   return _fail("Unknown completed work order.")
 completed.remove_at(index)
 workshop_output_collected(job,output_amount)
 last_result="Collected %s from the Workbench."%str(job.label)
 changed.emit()
 return true

func workshop_summary(map_id:int=active_homestead)->Dictionary:
 var meta:=workshop(map_id);var jobs:=meta.jobs as Array
 return {"level":int(meta.level),"jobs":jobs.size(),"active":mini(WorkshopCatalog.active_slots(int(meta.level)),jobs.size()),
  "waiting":maxi(0,jobs.size()-WorkshopCatalog.active_slots(int(meta.level))),"completed":(meta.completed as Array).size(),
  "capacity":WorkshopCatalog.queue_capacity(int(meta.level)),"speed":WorkshopCatalog.speed(int(meta.level))}

func snapshot()->Dictionary:
 var data:=super.snapshot();data.workshop_meta=workshop_meta.duplicate(true);return data

func restore(data:Dictionary)->void:
 workshop_meta=data.get("workshop_meta",{}).duplicate(true)
 super.restore(data)
 for key in homesteads.keys():_ensure_workshop(str(key).to_int())
 changed.emit()
