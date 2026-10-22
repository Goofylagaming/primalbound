class_name ExpeditionState
extends SanctuaryState
## M6 keeps legacy M5 fields for companions while tracking each tier/biome separately.
var map_visits: Array[int] = [0]
var map_landmarks: Array[int] = []
var map_dungeons: Array[int] = []
var tier_claims: Array[int] = []

func earned_tier() -> int:
	return mini(10, 1 + (frontier - 1) / 1000)

func power_scale() -> float:
	return 1.0 + (earned_tier() - 1) * 0.65

func attack_damage() -> float:
	return super.attack_damage() * power_scale()

func active_profile() -> Dictionary:
	var profile := super.active_profile()
	profile.damage = float(profile.damage) * power_scale()
	return profile

func companion_damage(id: String = active_companion) -> float:
	# Scaling is applied by active_profile, once, for the runtime actor.
	return super.companion_damage(id)

func complete_stage(stage: int) -> bool:
	if stage < 1 or stage > ExpeditionCatalog.TOTAL_STAGES or stage > frontier: return false
	var info := ExpeditionCatalog.encounter(stage)
	var first := stage == frontier
	coins = mini(MONEY_LIMIT, coins + (int(info.coins) if first else maxi(1, int(info.coins) / 4)))
	if first:
		frontier += 1
		bond_xp = mini(100000, bond_xp + (12 if info.boss else 4))
		award_xp("Combat", 30 if info.boss else 12)
		award_active_companion_xp(20 if info.boss else 8)
	changed.emit()
	return true

func visit_map(tier: int, region: int) -> void:
	var id := ExpeditionCatalog.map_id(tier, region)
	if id < 0: return
	if not map_visits.has(id): map_visits.append(id)
	if tier == 1 and region < 3: visit(region)
	changed.emit()

func discover_map(tier: int, region: int) -> bool:
	var id := ExpeditionCatalog.map_id(tier, region)
	if id < 0 or not map_visits.has(id) or map_landmarks.has(id): return false
	map_landmarks.append(id)
	# Touring later tiers never grants campaign power or higher-tier reward farming.
	if tier <= earned_tier():
		coins = mini(MONEY_LIMIT, coins + 40 * tier)
		award_active_companion_xp(15)
	if tier == 1 and region < 3 and not landmarks.has(region): landmarks.append(region)
	changed.emit()
	return true

func clear_map_dungeon(tier: int, region: int) -> bool:
	var id := ExpeditionCatalog.map_id(tier, region)
	if id < 0 or tier > earned_tier() or not map_visits.has(id): return false
	var first := not map_dungeons.has(id)
	coins = mini(MONEY_LIMIT, coins + (150 if first else 20) * tier)
	if first:
		map_dungeons.append(id)
		award_active_companion_xp(50)
		award_xp("Combat", 60)
		if tier == 1 and region < 3 and not dungeon_claims.has(region): dungeon_claims.append(region)
	changed.emit()
	return first

func claim_tier(tier: int) -> String:
	if tier < 1 or tier > 10 or frontier <= tier * 1000: return "Clear every encounter in that tier first."
	if tier_claims.has(tier): return "Tier completion cache already claimed."
	tier_claims.append(tier)
	coins = mini(MONEY_LIMIT, coins + tier * 1000)
	changed.emit()
	return "Tier %d completion cache: +%d coins." % [tier, tier * 1000]

func objective() -> String:
	if frontier > ExpeditionCatalog.TOTAL_STAGES: return "ALL TEN EXPEDITIONS COMPLETE
10,000 encounters cleared."
	var info := ExpeditionCatalog.encounter(frontier)
	return "TIER %d / %s
Stage %d / 10,000
%s / %d of 50
%s" % [info.tier, ExpeditionCatalog.TIER_NAMES[int(info.tier)-1], frontier, ExpeditionCatalog.NAMES[int(info.biome)], info.level, info.name]

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.map_visits = map_visits.duplicate()
	data.map_landmarks = map_landmarks.duplicate()
	data.map_dungeons = map_dungeons.duplicate()
	data.tier_claims = tier_claims.duplicate()
	return data

func restore(data: Dictionary) -> void:
	super.restore(data)
	map_visits.clear(); map_landmarks.clear(); map_dungeons.clear(); tier_claims.clear()
	for id in data.get("map_visits", [0]): map_visits.append(int(id))
	for id in data.get("map_landmarks", []): map_landmarks.append(int(id))
	for id in data.get("map_dungeons", []): map_dungeons.append(int(id))
	for id in data.get("tier_claims", []): tier_claims.append(int(id))
	changed.emit()
