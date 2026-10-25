class_name GrowthCatalog
extends RefCounted

const PRIME_ESSENCE_COST:=10
const PRIME_ATTACK_BONUS:=0.15
const PRIME_HEALTH_BONUS:=0.20
const EVENT_XP:={"combat":2,"guardian":10,"mutant":15,"training":5,"lodge":6}
const MILESTONES:Array[Dictionary]=[
	{"growth":10,"name":"Young Hunter","attack":4,"health":0},
	{"growth":20,"name":"Hardened Scales","attack":0,"health":5},
	{"growth":25,"name":"Juvenile Resilience","attack":0,"health":12},
	{"growth":35,"name":"Refined Claws","attack":4,"health":0},
	{"growth":45,"name":"Vital Endurance","attack":0,"health":5},
	{"growth":50,"name":"Mature Ferocity","attack":12,"health":0},
	{"growth":60,"name":"Instinctive Precision","attack":4,"health":0},
	{"growth":70,"name":"Ancient Constitution","attack":0,"health":5},
	{"growth":75,"name":"Elder Instinct","attack":8,"health":8},
	{"growth":85,"name":"Apex Reflexes","attack":5,"health":0},
	{"growth":95,"name":"Titanic Vitality","attack":0,"health":6},
	{"growth":100,"name":"Fully Grown","attack":10,"health":10},
]

static func milestone_bonuses(growth:int)->Dictionary:
	var attack:=0;var health:=0;var earned:Array[String]=[]
	for milestone in MILESTONES:
		if growth>=int(milestone.growth):
			attack+=int(milestone.attack);health+=int(milestone.health);earned.append(str(milestone.name))
	return {"attack_pct":attack,"health_pct":health,"earned":earned}

static func next_milestone(growth:int)->Dictionary:
	for milestone in MILESTONES:
		if int(milestone.growth)>growth:return milestone.duplicate(true)
	return {}

static func next_growth_xp(growth:int)->int:return 100+growth*20
static func xp_for_event(kind:String)->int:return int(EVENT_XP.get(kind,0))

static func growth_band(growth:int,prime:bool=false)->String:
	if growth>=100:return "Fully grown"
	if growth>=75:return "Mature / Prime awakened" if prime else "Mature / Prime-capable"
	if growth>=50:return "Adult"
	if growth>=25:return "Adolescent"
	return "Juvenile"

static func body_scale(growth:int,prime:bool=false)->float:
	if growth>=100:return 1.25
	if growth>=75:return 1.18 if prime else 1.14
	if growth>=50:return 1.08
	if growth>=25:return 1.03
	return 0.96
