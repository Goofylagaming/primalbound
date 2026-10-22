class_name FrontierState
extends AdventureState
## Offline domain rules. Money is not an item; transactions validate before mutation.
const GOODS := ["Mosswood Fibre","Mosswood","Flint","Field Dressing","Amber Seal","Ash Ore","River Reed","Ancient Fragment"]
const BUY := {"Mosswood Fibre":4,"Mosswood":6,"Flint":6,"Field Dressing":18,"Ash Ore":10,"River Reed":8}
const SELL := {"Mosswood Fibre":1,"Mosswood":2,"Flint":2,"Field Dressing":6,"Ash Ore":4,"River Reed":3,"Ancient Fragment":15}
const BANK_CAPACITY := 2000
const MONEY_LIMIT := 10000000
var coins := 80
var pack_level := 0
var weapon_level := 0
var armour_level := 0
var bank: Dictionary = {}
var frontier := 1
var visited: Array[int] = [0]
var landmarks: Array[int] = []
var dungeon_claims: Array[int] = []
var contract_claimed := false

func _init() -> void:
	# A returning expedition scout starts equipped; M3's tutorial is preserved separately.
	spear = true
	quest = 3
	inventory = {"Field Dressing":5}

func capacity() -> int:
	return [160,320,640][pack_level]

func attack_damage() -> float:
	return [13.0,20.0,28.0][weapon_level] + minf(8.0,float(level("Combat")-1)*0.5)

func incoming_damage(amount: float) -> float:
	return amount * (1.0-0.15*armour_level)

func bank_used() -> int:
	var total := 0
	for n in bank.values(): total += int(n)
	return total

func add(item: String, amount: int) -> bool:
	if not GOODS.has(item) or amount <= 0 or used()+amount > capacity(): return false
	inventory[item] = count(item)+amount
	changed.emit()
	return true

static func quantity_ok(n: Variant) -> bool:
	return n is int and n > 0 and n <= 2000

func trade(item: String, quantity: Variant, buying: bool) -> String:
	if not quantity_ok(quantity): return "Invalid quantity."
	var prices: Dictionary = BUY if buying else SELL
	if not prices.has(item): return "This item is not traded."
	var n := int(quantity)
	var value := int(prices[item])*n
	if buying:
		if coins < value: return "Not enough expedition coins."
		if used()+n > capacity(): return "Your pack is full. Store items or upgrade your pack."
		coins -= value
		inventory[item] = count(item)+n
	else:
		if count(item) < n: return "Not enough items to sell."
		if coins+value > MONEY_LIMIT: return "Wallet limit reached."
		inventory[item] = count(item)-n
		coins += value
	changed.emit()
	return "%s %d %s for %d coins." % ["Bought" if buying else "Sold",n,item,value]

func transfer(item: String, quantity: Variant, deposit: bool) -> String:
	if not GOODS.has(item) or not quantity_ok(quantity): return "Invalid storage request."
	var n := int(quantity)
	var stored := int(bank.get(item,0))
	if deposit:
		if count(item) < n: return "Not enough items in your pack."
		if bank_used()+n > BANK_CAPACITY: return "Town storage is full."
		inventory[item] = count(item)-n
		bank[item] = stored+n
	else:
		if stored < n: return "Not enough items in storage."
		if used()+n > capacity(): return "Your pack is full."
		bank[item] = stored-n
		inventory[item] = count(item)+n
	changed.emit()
	return "%s %d %s." % ["Stored" if deposit else "Withdrew",n,item]

func upgrade(kind: String) -> String:
	if kind == "pack":
		if pack_level >= 2: return "Pack already at maximum capacity."
		var price: int = [60,180][pack_level]
		if coins < price: return "Not enough expedition coins."
		coins -= price
		pack_level += 1
		changed.emit()
		return "Pack upgraded: %d material units." % capacity()
	if kind not in ["weapon","armour"]: return "Unknown upgrade."
	var current := weapon_level if kind == "weapon" else armour_level
	if current >= 2: return "Equipment already fully upgraded."
	var price: int = [90,240][current]
	var required: int = [0,10][current]
	if frontier <= required: return "Clear campaign stage %d first." % required
	if coins < price: return "Not enough expedition coins."
	coins -= price
	if kind == "weapon": weapon_level += 1
	else: armour_level += 1
	changed.emit()
	return "%s upgraded to rank %d." % [kind.capitalize(),current+1]

func complete_stage(stage: int) -> bool:
	if stage < 1 or stage > CampaignCatalog.PLAYABLE_STAGES or stage > frontier: return false
	var info := CampaignCatalog.encounter(stage)
	var first := stage == frontier
	coins = mini(MONEY_LIMIT,coins+int(info.coins) if first else coins+maxi(1,int(info.coins)/4))
	if first:
		frontier += 1
		bond_xp = mini(100000,bond_xp+(12 if info.boss else 4))
		award_xp("Combat",30 if info.boss else 12)
	changed.emit()
	return true

func discover(index: int) -> bool:
	if not CampaignCatalog.town_open(index) or landmarks.has(index): return false
	landmarks.append(index)
	coins = mini(MONEY_LIMIT,coins+40)
	bond_xp = mini(100000,bond_xp+20)
	changed.emit()
	return true

func clear_dungeon(index: int) -> bool:
	if not CampaignCatalog.town_open(index): return false
	var first := not dungeon_claims.has(index)
	coins = mini(MONEY_LIMIT,coins+(150 if first else 20))
	if first:
		dungeon_claims.append(index)
		bond_xp = mini(100000,bond_xp+35)
		award_xp("Combat",60)
	changed.emit()
	return first

func visit(index: int) -> void:
	if CampaignCatalog.town_open(index) and not visited.has(index):
		visited.append(index)
		changed.emit()

func claim_contract() -> String:
	if contract_claimed: return "Cartographer contract already rewarded."
	if visited.size() < 3 or landmarks.size() < 3: return "Visit all three towns and their special landmarks. %d/3 towns; %d/3 landmarks." % [visited.size(),landmarks.size()]
	contract_claimed = true
	coins = mini(MONEY_LIMIT,coins+180)
	changed.emit()
	return "Cartographer contract complete. +180 expedition coins."

func objective() -> String:
	if frontier > CampaignCatalog.PLAYABLE_STAGES:
		return "FRONTIER SURVEY COMPLETE\n150 campaign stages cleared.\nLater regions are charted, not built yet."
	var info := CampaignCatalog.encounter(frontier)
	return "EXPEDITION TIER 1 / THE WILDLANDS\nNext: %s\n%s / stage %d of 50\nRoute: %s" % [info.name,CampaignCatalog.NAMES[int(info.biome)],int(info.level),CampaignCatalog.ROUTES[int(info.biome)][int(info.group)]]

func snapshot() -> Dictionary:
	return {"inventory":inventory.duplicate(true),"xp":xp.duplicate(true),"spear":true,"quest":3,"defeated":[],"bond_xp":bond_xp,
		"coins":coins,"pack_level":pack_level,"weapon_level":weapon_level,"armour_level":armour_level,"bank":bank.duplicate(true),"frontier":frontier,"visited":visited.duplicate(),"landmarks":landmarks.duplicate(),"dungeon_claims":dungeon_claims.duplicate(),"contract_claimed":contract_claimed}

func restore(data: Dictionary) -> void:
	inventory = data.inventory.duplicate(true)
	xp = data.xp.duplicate(true)
	spear = true
	quest = 3
	bond_xp = int(data.bond_xp)
	coins = int(data.coins)
	pack_level = int(data.pack_level)
	weapon_level = int(data.weapon_level)
	armour_level = int(data.armour_level)
	bank = data.bank.duplicate(true)
	frontier = int(data.frontier)
	visited.clear(); landmarks.clear(); dungeon_claims.clear()
	for value in data.visited: visited.append(int(value))
	for value in data.landmarks: landmarks.append(int(value))
	for value in data.dungeon_claims: dungeon_claims.append(int(value))
	contract_claimed = data.contract_claimed
	changed.emit()
