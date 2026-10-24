class_name GrowthState
extends MutantState

const GROWTH_XP_CAP:=100000000
var growth_training_xp:Dictionary={}

func snapshot()->Dictionary:
	var data:=super.snapshot();var xp:Dictionary={}
	for id in creatures:xp[str(id)]=int(growth_training_xp.get(id,0))
	data.growth_training_xp=xp
	return data

func restore(data:Dictionary)->void:
	super.restore(data)
	growth_training_xp={}
	var raw:Variant=data.get("growth_training_xp",{})
	for id in creatures:
		var value:=int(raw.get(id,0)) if raw is Dictionary else 0
		growth_training_xp[id]=clampi(value,0,GROWTH_XP_CAP)

func growth_xp(id:String)->int:return int(growth_training_xp.get(id,0))

func quote_growth(id:String,amount:int)->Dictionary:
	if not creatures.has(id):return {"ok":false,"reason":"Choose a creature in your Sanctuary roster."}
	var record:Dictionary=creatures[id];var current:=int(record.get("growth",1))
	if amount<1 or amount>100-current:return {"ok":false,"reason":"That creature cannot gain the requested growth."}
	var cost:=0
	for step in amount:cost+=(current+step)*110
	if cost>MissionLodgeCatalog.WALLET_CAPS.bones:return {"ok":false,"reason":"That growth order exceeds the Bone stockpile cap."}
	var token:=_growth_token([id],amount,cost)
	return {"ok":true,"id":id,"growth":current,"amount":amount,"cost":cost,"token":token,"next_growth":current+amount}

func quote_upgrade_all(amount:int)->Dictionary:
	var ids:Array[String]=[];var costs:Dictionary={};var total:=0
	for id in owned_creature_ids():
		var growth:=int(creatures[id].get("growth",1))
		if growth>=100:continue
		var steps:=mini(amount,100-growth);var cost:=0
		for step in steps:cost+=(growth+step)*110
		ids.append(str(id));costs[id]=cost;total+=cost
	if amount<1 or ids.is_empty():return {"ok":false,"reason":"No eligible creatures can use this growth order."}
	if total>MissionLodgeCatalog.WALLET_CAPS.bones:return {"ok":false,"reason":"Upgrade All exceeds the Bone stockpile cap."}
	return {"ok":true,"ids":ids,"costs":costs,"amount":amount,"cost":total,"token":_growth_token(ids,amount,total)}

func _growth_token(ids:Array,amount:int,cost:int)->String:
	var records:Array=[]
	for id in ids:records.append([id,int(creatures.get(id,{}).get("growth",0)),growth_xp(str(id))])
	return JSON.stringify([records,amount,cost,wallet_count("bones"),frontier])

func apply_growth_quote(quote:Dictionary,expected_token:String)->Dictionary:
	if not quote.get("ok",false) or str(quote.get("token",""))!=expected_token:return {"ok":false,"reason":"Growth review expired. Reopen the review."}
	if quote.has("id"):
		var fresh:=quote_growth(str(quote.id),int(quote.amount))
		if not fresh.ok or fresh.token!=expected_token:return {"ok":false,"reason":"Growth review expired. Reopen the review."}
	else:
		var fresh:=quote_upgrade_all(int(quote.amount))
		if not fresh.ok or fresh.token!=expected_token:return {"ok":false,"reason":"Growth review expired. Reopen the review."}
	var cost:=int(quote.cost)
	if wallet_count("bones")<cost:return {"ok":false,"reason":"Not enough Bones for this growth order."}
	creature_wallet.bones-=cost
	var affected:Array=quote.get("ids",[str(quote.get("id",""))])
	for id in affected:
		var record:Dictionary=creatures[str(id)];var steps:=mini(int(quote.amount),100-int(record.growth))
		record.growth=int(record.growth)+steps;creatures[str(id)]=record
		growth_training_xp[str(id)]=0
	_sync_legacy_mirrors();changed.emit()
	return {"ok":true,"cost":cost,"reason":"Growth increased. %d Bones were spent; all changes were saved together."%cost}

func awaken_prime(id:String,expected_token:String)->Dictionary:
	if not creatures.has(id):return {"ok":false,"reason":"Choose a creature in your Sanctuary roster."}
	var record:Dictionary=creatures[id]
	var token:=JSON.stringify([id,int(record.get("growth",0)),bool(record.get("prime",false)),wallet_count("prime_essence")])
	if token!=expected_token:return {"ok":false,"reason":"Prime awakening review expired. Reopen the focus."}
	if int(record.get("growth",0))<75:return {"ok":false,"reason":"Prime awakening requires 75% growth."}
	if bool(record.get("prime",false)):return {"ok":false,"reason":"This creature has already awakened as Prime."}
	if wallet_count("prime_essence")<GrowthCatalog.PRIME_ESSENCE_COST:return {"ok":false,"reason":"Prime awakening needs 10 Prime Essence."}
	creature_wallet.prime_essence-=GrowthCatalog.PRIME_ESSENCE_COST;record.prime=true;creatures[id]=record
	_sync_legacy_mirrors();changed.emit()
	return {"ok":true,"reason":str(record.get("display_name",id))+" awakened as Prime. Genes, mutations and lineage are unchanged."}

func prime_review_token(id:String)->String:
	if not creatures.has(id):return ""
	var record:Dictionary=creatures[id]
	return JSON.stringify([id,int(record.get("growth",0)),bool(record.get("prime",false)),wallet_count("prime_essence")])

func award_growth_xp(kind:String,ids:Array=[])->Dictionary:
	var amount:=GrowthCatalog.xp_for_event(kind)
	if amount<=0:return {"ok":false,"reason":"Unknown growth training event."}
	var targets:Array=ids if not ids.is_empty() else active_party.duplicate(true)
	var advanced:Array[String]=[]
	for id_value in targets:
		var id:=str(id_value)
		if not creatures.has(id):continue
		var record:Dictionary=creatures[id]
		if int(record.get("growth",0))>=100:continue
		var xp:=growth_xp(id)+amount;var growth:=int(record.growth)
		while growth<100 and xp>=GrowthCatalog.next_growth_xp(growth):
			xp-=GrowthCatalog.next_growth_xp(growth);growth+=1
		if growth!=int(record.growth):record.growth=growth;creatures[id]=record;advanced.append(id)
		growth_training_xp[id]=0 if growth>=100 else xp
	if not targets.is_empty():_sync_legacy_mirrors();changed.emit()
	return {"ok":true,"xp":amount,"advanced":advanced}
