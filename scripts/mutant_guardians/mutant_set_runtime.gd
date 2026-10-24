class_name MutantSetRuntime
extends RefCounted

static func two_piece_bonus(set_id:String,count:int)->Dictionary:
	if count<2:return {"attack_pct":0.0,"health_pct":0.0}
	match set_id:
		"twinfang":return {"attack_pct":12.0,"health_pct":0.0}
		"ironhide":return {"attack_pct":0.0,"health_pct":15.0}
		"venomheart":return {"attack_pct":8.0,"health_pct":8.0}
		"lifebloom":return {"attack_pct":0.0,"health_pct":12.0}
	return {"attack_pct":0.0,"health_pct":0.0}

static func direct_bonus(set_id:String,count:int,hit_index:int,current_attack:float)->float:
	if count<3:return 0.0
	if set_id=="venomheart":return current_attack*0.12
	if set_id=="twinfang" and hit_index%3==0:return current_attack*0.25
	return 0.0

static func incoming_multiplier(set_id:String,count:int,is_direct_enemy_attack:bool)->float:
	return 0.90 if set_id=="ironhide" and count>=3 and is_direct_enemy_attack else 1.0

static func lifebloom_heal(set_id:String,count:int,wearer_max_hp:float,cooldown_ready:bool)->int:
	if set_id!="lifebloom" or count<3 or not cooldown_ready:return 0
	return maxi(0,roundi(wearer_max_hp*0.02))
