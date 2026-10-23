class_name FieldGuideState
extends WorkshopState
## M19: sparse Explorer Field Guide progress keyed by stable Web species IDs.

var codex:Dictionary={}

func _init()->void:
 super()
 codex={}
 sync_companion_codex(false)

func _fresh_codex_entry()->Dictionary:
 return {
  "seen":false,"tracks":false,"nest":false,"fought":false,"defeated":false,
  "recruited":false,"hatched":false,"mutant":false,
  "best_level":0,"best_growth":0,"encounters":0
 }

func _ensure_codex(id:String)->Dictionary:
 if not FieldGuideCatalog.valid_id(id):return {}
 if not codex.has(id):codex[id]=_fresh_codex_entry()
 return codex[id] as Dictionary

func codex_entry(id:String)->Dictionary:
 if not FieldGuideCatalog.valid_id(id):return {}
 var result:=_fresh_codex_entry()
 if codex.has(id):
  for key in (codex[id] as Dictionary):result[key]=(codex[id] as Dictionary)[key]
 result["mastered"]=bool(result.tracks) and bool(result.nest) and bool(result.fought) and bool(result.defeated) and bool(result.recruited) and bool(result.hatched) and bool(result.mutant)
 result["owned"]=bool(result.recruited) or bool(result.hatched)
 return result

func record_codex_event(id:String,event:String)->bool:
 if not FieldGuideCatalog.valid_id(id) or event not in FieldGuideCatalog.RESEARCH_EVENTS:return false
 var entry:=_ensure_codex(id)
 if entry.is_empty():return false
 var before:=entry.duplicate(true)
 match event:
  "seen":
   entry.seen=true
  "tracks":
   entry.seen=true;entry.tracks=true
  "nest":
   entry.seen=true;entry.nest=true
  "fought":
   entry.seen=true;entry.fought=true;entry.encounters=mini(1000000,int(entry.encounters)+1)
  "defeated":
   entry.seen=true;entry.fought=true;entry.defeated=true;entry.encounters=mini(1000000,int(entry.encounters)+1)
  "recruited":
   entry.seen=true;entry.recruited=true
  "hatched":
   entry.seen=true;entry.recruited=true;entry.hatched=true
  "mutant":
   entry.seen=true;entry.fought=true;entry.defeated=true;entry.mutant=true;entry.encounters=mini(1000000,int(entry.encounters)+1)
 if entry==before:return false
 codex[id]=entry
 changed.emit()
 return true

func sync_companion_codex(emit_change:bool=true)->bool:
 var changed_any:=false
 for companion_id in unlocked_companions:
  var species_id:=FieldGuideCatalog.companion_species(str(companion_id))
  if species_id.is_empty():continue
  var entry:=_ensure_codex(species_id)
  if entry.is_empty():continue
  var before:=entry.duplicate(true)
  entry.seen=true;entry.recruited=true
  var level:=companion_level(str(companion_id))
  var growth:=clampi(roundi(100.0*float(level)/float(CompanionCatalog.MAX_LEVEL)),0,100)
  entry.best_level=maxi(int(entry.best_level),level)
  entry.best_growth=maxi(int(entry.best_growth),growth)
  if entry!=before:
   codex[species_id]=entry
   changed_any=true
 if changed_any and emit_change:changed.emit()
 return changed_any

func discovered_species()->Array[String]:
 var out:Array[String]=[]
 for id in FieldGuideCatalog.ORDER:
  var entry:=codex_entry(id)
  if bool(entry.seen) or bool(entry.tracks) or bool(entry.nest) or bool(entry.fought) or bool(entry.recruited) or bool(entry.hatched) or bool(entry.mutant):out.append(id)
 return out

func owned_species()->Array[String]:
 var out:Array[String]=[]
 for id in FieldGuideCatalog.ORDER:
  if bool(codex_entry(id).owned):out.append(id)
 return out

func mastered_species()->Array[String]:
 var out:Array[String]=[]
 for id in FieldGuideCatalog.ORDER:
  if bool(codex_entry(id).mastered):out.append(id)
 return out

func codex_summary()->Dictionary:
 return {"total":FieldGuideCatalog.ORDER.size(),"discovered":discovered_species().size(),"owned":owned_species().size(),"mastered":mastered_species().size()}

func unmapped_companions()->Array[Dictionary]:
 var out:Array[Dictionary]=[]
 for id in unlocked_companions:
  if not FieldGuideCatalog.companion_species(str(id)).is_empty():continue
  var profile:=CompanionCatalog.profile(str(id))
  if profile.is_empty():continue
  out.append({"id":str(id),"name":str(profile.name),"species":str(profile.species),"level":companion_level(str(id))})
 return out

func claim_companion(id:String)->String:
 var result:=super.claim_companion(id)
 if unlocked_companions.has(id):sync_companion_codex()
 return result

func select_companion(id:String)->String:
 var result:=super.select_companion(id)
 sync_companion_codex()
 return result

func award_active_companion_xp(amount:int)->void:
 super.award_active_companion_xp(amount)
 sync_companion_codex(false)

func snapshot()->Dictionary:
 sync_companion_codex(false)
 var data:=super.snapshot()
 data["codex"]=codex.duplicate(true)
 return data

func restore(data:Dictionary)->void:
 var incoming:Dictionary=data.get("codex",{}).duplicate(true)
 super.restore(data)
 codex=incoming
 sync_companion_codex(false)
 changed.emit()
