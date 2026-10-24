class_name ProfessionState
extends GrowthState
## M28 keeps the inherited XP curve and adds personal action mastery.

const PROFESSION_EDITION:=1
const PROFESSION_XP_CAP:=100000
var profession_meta:Dictionary=empty_profession_meta()

static func empty_profession_meta()->Dictionary:
	var actions:Dictionary={};var remainders:Dictionary={}
	for skill in ProfessionCatalog.PROFESSION_SKILLS:
		actions[skill]=0;remainders[skill]=0.0
	return {"edition":PROFESSION_EDITION,"actions":actions,"remainders":remainders}

static func normalize_profession_meta(raw:Variant)->Dictionary:
	var out:=empty_profession_meta()
	if not raw is Dictionary or raw.get("edition")!=PROFESSION_EDITION:return out
	var actions:Variant=raw.get("actions",{});var remainders:Variant=raw.get("remainders",{})
	if not actions is Dictionary or not remainders is Dictionary:return out
	for skill in ProfessionCatalog.PROFESSION_SKILLS:
		var count:Variant=actions.get(skill,0);var carry:Variant=remainders.get(skill,0.0)
		if MissionLodgeState.integer(count,0,ProfessionCatalog.MAX_ACTIONS):out.actions[skill]=int(count)
		if (carry is int or carry is float) and is_finite(float(carry)) and float(carry)>=0.0 and float(carry)<1.0:out.remainders[skill]=float(carry)
	return out

static func valid_profession_meta(raw:Variant)->bool:
	if not raw is Dictionary or raw.size()!=3 or raw.get("edition")!=PROFESSION_EDITION:return false
	var actions:Variant=raw.get("actions");var remainders:Variant=raw.get("remainders")
	if not actions is Dictionary or actions.size()!=ProfessionCatalog.PROFESSION_SKILLS.size():return false
	if not remainders is Dictionary or remainders.size()!=ProfessionCatalog.PROFESSION_SKILLS.size():return false
	for skill in ProfessionCatalog.PROFESSION_SKILLS:
		if not MissionLodgeState.integer(actions.get(skill),0,ProfessionCatalog.MAX_ACTIONS):return false
		var carry:Variant=remainders.get(skill)
		if not (carry is int or carry is float) or not is_finite(float(carry)) or float(carry)<0.0 or float(carry)>=1.0:return false
	return true

func snapshot()->Dictionary:
	var data:=super.snapshot();data.profession_meta=normalize_profession_meta(profession_meta);return data

func restore(data:Dictionary)->void:
	super.restore(data)
	profession_meta=normalize_profession_meta(data.get("profession_meta",{}))

func level(skill:String)->int:
	if ProfessionCatalog.SKILLS.has(skill):return mini(50,1+int(xp.get(skill,0))/50)
	return super.level(skill)

func award_xp(skill:String,amount:int)->void:
	if skill=="Fossil Excavation" and amount>0:
		xp[skill]=mini(PROFESSION_XP_CAP,int(xp.get(skill,0))+amount);changed.emit();return
	super.award_xp(skill,amount)

func action_count(skill:String)->int:
	return int(profession_meta.actions.get(skill,0)) if ProfessionCatalog.PROFESSION_SKILLS.has(skill) else 0

func mastery_rank(skill:String)->int:
	return ProfessionCatalog.mastery_rank(action_count(skill)) if ProfessionCatalog.PROFESSION_SKILLS.has(skill) else 0

func mastery_bonus_percent(skill:String)->int:
	return ProfessionCatalog.mastery_percent(skill,mastery_rank(skill)) if ProfessionCatalog.PROFESSION_SKILLS.has(skill) else 0

func record_profession_action(skill:String,amount:int=1)->bool:
	if not ProfessionCatalog.PROFESSION_SKILLS.has(skill) or amount<1 or amount>ProfessionCatalog.MAX_ACTIONS:return false
	var current:=action_count(skill)
	if current>=ProfessionCatalog.MAX_ACTIONS:return false
	profession_meta.actions[skill]=mini(ProfessionCatalog.MAX_ACTIONS,current+amount)
	changed.emit();return true

func _yield_preview(skill:String,base_amount:int,bonus_skill:String)->Dictionary:
	var base:=maxi(0,base_amount)
	if base==0 or skill!=bonus_skill:return {"amount":base,"remainder":float(profession_meta.remainders.get(skill,0.0))}
	var percent:=mastery_bonus_percent(skill)
	var carry:=float(profession_meta.remainders.get(skill,0.0))
	var fractional:=float(base)*float(percent)/100.0+carry
	var extra:=int(floor(fractional+0.0000001))
	return {"amount":base+extra,"remainder":clampf(fractional-extra,0.0,0.9999999)}

func preview_gather_yield(skill:String,base_amount:int)->Dictionary:
	if not ProfessionCatalog.PROFESSION_SKILLS.has(skill) or skill=="Crafting":return {"amount":maxi(0,base_amount),"remainder":0.0}
	return _yield_preview(skill,base_amount,skill)

func complete_gather(skill:String,base_amount:int)->int:
	if not ProfessionCatalog.PROFESSION_SKILLS.has(skill) or skill=="Crafting":return maxi(0,base_amount)
	var preview:=preview_gather_yield(skill,base_amount)
	profession_meta.remainders[skill]=float(preview.remainder)
	record_profession_action(skill)
	return int(preview.amount)

func workshop_output_amount(job:Dictionary)->int:
	var base:=maxi(0,int(job.get("amount",0)))
	if str(job.get("kind","")) not in ["ammo", "dressing"]:return base
	return int(_yield_preview("Crafting",base,"Crafting").amount)

func workshop_output_collected(job:Dictionary,_output_amount:int)->void:
	if str(job.get("kind","")) in ["ammo", "dressing"]:
		profession_meta.remainders.Crafting=float(_yield_preview("Crafting",int(job.get("amount",0)),"Crafting").remainder)
	record_profession_action("Crafting")

func offline_production_cap_seconds()->float:
	return 8.0*60.0*60.0

func stock_network_description()->String:
	return "Workers produce during active play and while you are away, up to 8 hours per offline period and never past shared stockpile capacity. Plots, housing and residents stay per map; their materials enter the shared stockpile."

