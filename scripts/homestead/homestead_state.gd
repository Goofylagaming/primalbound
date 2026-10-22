class_name HomesteadState
extends RidingState
## Offline domain rules; all spending validates before mutation.
var buildings: Array = []
var villagers: Dictionary = {}
var village_stock: Dictionary = HomesteadCatalog.STARTER_STOCK.duplicate(true)
var loot_materials: Dictionary = {}
var loot_equipment: Dictionary = {}
var loot_coins := 0
var loot_seed := 1
var loot_rolls := 0
var loot_history: Array[String] = []
var last_result := ""

func _init() -> void:
	super()
	var rng := RandomNumberGenerator.new()
	loot_seed = rng.randi_range(1,2000000000)

func building_count(kind: String) -> int:
	var total := 0
	for building in buildings:
		if building.kind==kind: total+=1
	return total

func building_at(plot: int) -> Dictionary:
	for building in buildings:
		if int(building.plot)==plot: return building
	return {}

func beds() -> int:
	return mini(6,2*(building_count("home")+building_count("cottage")))

func stock_capacity() -> int:
	return 400+600*building_count("store")

func stock_used() -> int:
	var total := 0
	for n in village_stock.values(): total+=int(n)
	return total

func workers_in(job: String) -> int:
	var total := 0
	for resident in villagers.values():
		if resident.job==job: total+=1
	return total

func job_capacity(job: String) -> int:
	return 6 if job=="idle" else building_count(str(HomesteadCatalog.JOBS[job].building))*2

func available_material(item: String) -> int:
	return int(village_stock.get(item,0))+count(item)+int(bank.get(item,0))

func can_afford(kind: String) -> bool:
	if not HomesteadCatalog.BUILDINGS.has(kind): return false
	for item in HomesteadCatalog.BUILDINGS[kind].cost:
		if available_material(item)<int(HomesteadCatalog.BUILDINGS[kind].cost[item]): return false
	return true

func _spend_material(item: String, amount: int) -> void:
	# Call only after checking every cost. Construction uses stock, pack, then bank.
	for bag in [village_stock,inventory,bank]:
		var take := mini(amount,int(bag.get(item,0)))
		if take>0:
			bag[item]=int(bag[item])-take
			if int(bag[item])==0: bag.erase(item)
		amount-=take

func _fail(message: String) -> bool:
	last_result=message
	return false

func build(plot: Variant, kind: String) -> bool:
	if not plot is int or plot<0 or plot>=HomesteadCatalog.PLOTS or not HomesteadCatalog.BUILDINGS.has(kind): return _fail("Invalid plot or building.")
	if not building_at(plot).is_empty(): return _fail("That plot is already occupied.")
	if kind!="home" and building_count("home")==0: return _fail("Build your Hearth House first.")
	var spec: Dictionary=HomesteadCatalog.BUILDINGS[kind]
	if building_count(kind)>=int(spec.limit): return _fail("Building limit reached.")
	if not can_afford(kind): return _fail("Need "+HomesteadCatalog.cost_text(kind)+". Nothing was spent.")
	for item in spec.cost: _spend_material(item,int(spec.cost[item]))
	buildings.append({"plot":plot,"kind":kind})
	last_result="Built %s on plot %d." % [spec.name,plot+1]
	changed.emit()
	return true

func demolish(plot: int) -> bool:
	var building:=building_at(plot)
	if building.is_empty(): return _fail("There is no building on that plot.")
	var kind: String=building.kind
	var spec: Dictionary=HomesteadCatalog.BUILDINGS[kind]
	if kind=="home" and (buildings.size()>1 or not villagers.is_empty()): return _fail("Keep your Hearth House while buildings or residents depend on it.")
	if beds()-int(spec.beds)<villagers.size(): return _fail("Residents still need these beds. Build replacement housing first.")
	for job in HomesteadCatalog.JOB_ORDER:
		if HomesteadCatalog.JOBS[job].building==kind and workers_in(job)>(building_count(kind)-1)*2: return _fail("Reassign this workplace's workers before demolition.")
	var refund := 0
	for n in spec.cost.values(): refund+=int(n)/2
	var limit:=stock_capacity()-(600 if kind=="store" else 0)
	if stock_used()+refund>limit: return _fail("Make stockpile room for the half-material refund first.")
	buildings.erase(building)
	for item in spec.cost: village_stock[item]=int(village_stock.get(item,0))+int(spec.cost[item])/2
	last_result="Demolished %s; half its materials returned to village stock." % spec.name
	changed.emit()
	return true

func recruit_price() -> int:
	return 25+10*villagers.size()

func recruit(id: String) -> bool:
	if not HomesteadCatalog.PEOPLE.has(id) or villagers.has(id): return _fail("This resident cannot be recruited again.")
	if villagers.size()>=beds(): return _fail("Build housing for another resident first.")
	var price:=recruit_price()
	if coins<price: return _fail("Need %d coins to recruit this resident." % price)
	coins-=price
	villagers[id]={"job":"idle","progress":0.0}
	last_result="%s joined your village. Assign a gathering job." % id
	changed.emit()
	return true

func assign_job(id: String, job: String) -> bool:
	if not villagers.has(id) or not HomesteadCatalog.JOBS.has(job): return _fail("Unknown resident or job.")
	if villagers[id].job==job: return _fail("Already assigned to that job.")
	if workers_in(job)>=job_capacity(job): return _fail("No free workplace slot. Build the matching gathering site.")
	villagers[id]={"job":job,"progress":0.0}
	last_result="%s is now %s. A fresh work cycle starts." % [id,HomesteadCatalog.JOBS[job].name]
	changed.emit()
	return true

func tick_village(delta: float) -> void:
	if not is_finite(delta) or delta<=0 or delta>300: return
	# Simulation time only: runs on every map, never while paused/closed/loading.
	var produced:=false
	for id in HomesteadCatalog.PEOPLE:
		if not villagers.has(id): continue
		var resident: Dictionary=villagers[id]
		if resident.job=="idle" or stock_used()>=stock_capacity(): continue
		resident.progress=float(resident.progress)+delta
		var spec: Dictionary=HomesteadCatalog.JOBS[resident.job]
		while float(resident.progress)>=HomesteadCatalog.WORK_SECONDS:
			resident.progress-=HomesteadCatalog.WORK_SECONDS
			var amount:=mini(int(spec.amount),stock_capacity()-stock_used())
			village_stock[spec.item]=int(village_stock.get(spec.item,0))+amount
			produced=true
			if stock_used()>=stock_capacity():
				resident.progress=0.0
				break
	if produced: changed.emit()

func transfer_stock(item: String, quantity: int, deposit: bool) -> bool:
	if not HomesteadCatalog.GOODS.has(item) or quantity<1 or quantity>2000: return _fail("Invalid stock transfer.")
	if deposit:
		if count(item)<quantity or stock_used()+quantity>stock_capacity(): return _fail("Not enough carried materials or village storage space.")
		inventory[item]=count(item)-quantity
		village_stock[item]=int(village_stock.get(item,0))+quantity
	else:
		if int(village_stock.get(item,0))<quantity or used()+quantity>capacity(): return _fail("Not enough village stock or pack space.")
		village_stock[item]=int(village_stock[item])-quantity
		inventory[item]=count(item)+quantity
	if int(village_stock.get(item,0))==0: village_stock.erase(item)
	last_result=("Deposited" if deposit else "Withdrew")+" %d %s." % [quantity,item]
	changed.emit()
	return true

func obtain(id: String) -> bool:
	# The retained gear mail has a 10,000-item bound; never invalidate a long-running save.
	if not GearCatalog.item(id).is_empty() and gear_used()>=GearCatalog.BAG_CAPACITY and mail_used()>=10000:
		loot_equipment[id]=int(loot_equipment.get(id,0))+1
		changed.emit()
		return false
	return super.obtain(id)

func award_random_loot(t: int, r: int, boss: bool, dungeon: bool) -> Dictionary:
	if not ExpeditionCatalog.valid_map(t,r) or t>earned_tier() or loot_rolls>=100000000: return {}
	var drop:=HomesteadCatalog.roll(loot_seed,loot_rolls,t,r,boss,dungeon,frontier)
	loot_rolls+=1
	for item in drop.materials: loot_materials[item]=int(loot_materials.get(item,0))+int(drop.materials[item])
	loot_coins+=int(drop.coins)
	if not str(drop.gear).is_empty(): obtain(str(drop.gear))
	loot_history.push_front(HomesteadCatalog.describe(drop))
	while loot_history.size()>8: loot_history.pop_back()
	collect_loot()
	changed.emit()
	return drop

func collect_loot() -> int:
	var collected:=mini(loot_coins,MONEY_LIMIT-coins)
	coins+=collected;loot_coins-=collected
	for item in loot_materials.keys():
		var take:=mini(int(loot_materials[item]),capacity()-used())
		if take>0:
			inventory[item]=count(item)+take
			loot_materials[item]=int(loot_materials[item])-take
			collected+=take
		if int(loot_materials[item])==0: loot_materials.erase(item)
	for id in loot_equipment.keys():
		var take:=mini(int(loot_equipment[id]),GearCatalog.BAG_CAPACITY-gear_used())
		if take>0:
			gear[id]=owned(id)+take
			loot_equipment[id]=int(loot_equipment[id])-take
			collected+=take
		if int(loot_equipment[id])==0: loot_equipment.erase(id)
	if collected>0: changed.emit()
	return collected

func snapshot() -> Dictionary:
	var data:=super.snapshot()
	data.buildings=buildings.duplicate(true);data.villagers=villagers.duplicate(true)
	data.village_stock=village_stock.duplicate(true)
	data.loot_materials=loot_materials.duplicate(true);data.loot_equipment=loot_equipment.duplicate(true)
	data.loot_coins=loot_coins;data.loot_seed=loot_seed;data.loot_rolls=loot_rolls
	data.loot_history=loot_history.duplicate()
	return data

func restore(data: Dictionary) -> void:
	buildings=data.get("buildings",[]).duplicate(true);villagers=data.get("villagers",{}).duplicate(true)
	village_stock=data.get("village_stock",HomesteadCatalog.STARTER_STOCK).duplicate(true)
	loot_materials=data.get("loot_materials",{}).duplicate(true);loot_equipment=data.get("loot_equipment",{}).duplicate(true)
	loot_coins=int(data.get("loot_coins",0));loot_seed=int(data.get("loot_seed",1));loot_rolls=int(data.get("loot_rolls",0))
	loot_history.assign(data.get("loot_history",[]))
	super.restore(data)
