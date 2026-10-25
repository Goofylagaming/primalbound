class_name M33State
extends M32State
## Permanent palaeontology collection; independent of campaign reset and active play clocks.

const M33_META_KEYS := ["edition", "specimens", "researched", "site_visits"]
const MAX_SITE_RECORDS := 200

var m33_meta:Dictionary=empty_m33_meta()

# M32World's campaign-reset transaction uses the serialized M30.1 field name.
# M301State stores that data in herbal_meta, so expose a schema-compatible alias.
var m301_meta:Dictionary:
	get:return herbal_meta
	set(value):herbal_meta=M301State.normalize_herbal_meta(value)

func _init()->void:
	super()
	m33_meta=empty_m33_meta()

static func empty_m33_meta()->Dictionary:
	return {"edition":M33Catalog.EDITION,"specimens":{},"researched":[],"site_visits":{}}

static func normalize_m33_meta(raw:Variant)->Dictionary:
	var out:=empty_m33_meta()
	if not raw is Dictionary or raw.get("edition")!=M33Catalog.EDITION:return out
	var specimens:Variant=raw.get("specimens",{})
	if specimens is Dictionary:
		for id in FieldGuideCatalog.ORDER:
			var count:Variant=specimens.get(id,0)
			if MissionLodgeState.integer(count,1,M33Catalog.MAX_SPECIMENS):out.specimens[id]=int(count)
	var researched:Variant=raw.get("researched",[])
	if researched is Array:
		for id in researched:
			if M33Catalog.valid_species(str(id)) and int(out.specimens.get(str(id),0))>0 and str(id) not in out.researched:
				out.researched.append(str(id))
	var visits:Variant=raw.get("site_visits",{})
	if visits is Dictionary:
		for map_key in visits:
			if not WorldResourceCatalog.valid_map_key(map_key) or out.site_visits.size()>=MAX_SITE_RECORDS or not visits[map_key] is Array:continue
			var sites:Array=[]
			for site_id in visits[map_key]:
				if site_id in M33Catalog.FOSSIL_SITES and site_id not in sites:sites.append(str(site_id))
			sites.sort()
			if not sites.is_empty():out.site_visits[str(map_key)]=sites
	return out

static func valid_m33_meta(raw:Variant)->bool:
	if not raw is Dictionary or raw.size()!=M33_META_KEYS.size() or raw.get("edition")!=M33Catalog.EDITION:return false
	var specimens:Variant=raw.get("specimens")
	if not specimens is Dictionary or specimens.size()>FieldGuideCatalog.ORDER.size():return false
	for id in specimens:
		if not M33Catalog.valid_species(str(id)) or not MissionLodgeState.integer(specimens[id],1,M33Catalog.MAX_SPECIMENS):return false
	var researched:Variant=raw.get("researched")
	if not researched is Array or researched.size()>FieldGuideCatalog.ORDER.size():return false
	var unique:Array=[]
	for id in researched:
		if not id is String or not M33Catalog.valid_species(id) or id in unique or int(specimens.get(id,0))<1:return false
		unique.append(id)
	var visits:Variant=raw.get("site_visits")
	if not visits is Dictionary or visits.size()>MAX_SITE_RECORDS:return false
	for map_key in visits:
		if not WorldResourceCatalog.valid_map_key(map_key) or not visits[map_key] is Array or visits[map_key].is_empty() or visits[map_key].size()>M33Catalog.FOSSIL_SITES.size():return false
		var sites:Array=[]
		for site_id in visits[map_key]:
			if not site_id is String or site_id not in M33Catalog.FOSSIL_SITES or site_id in sites:return false
			sites.append(site_id)
	return true

func snapshot()->Dictionary:
	var data:=super.snapshot()
	data.m33_meta=normalize_m33_meta(m33_meta)
	return data

func restore(data:Dictionary)->void:
	super.restore(data)
	m33_meta=normalize_m33_meta(data.get("m33_meta",{}))

func record_fossil_sample(site_id:String,map_key:String,node_id:String)->Dictionary:
	if not WorldResourceCatalog.valid_map_key(map_key):return {"ok":false,"reason":"Excavation map identity is invalid."}
	var species_id:=M33Catalog.specimen_for_excavation(site_id,int(map_key)-1,node_id)
	if species_id.is_empty():return {"ok":false,"reason":"This is not a registered palaeontology dig site."}
	var count:=mini(M33Catalog.MAX_SPECIMENS,int(m33_meta.specimens.get(species_id,0))+1)
	if count==int(m33_meta.specimens.get(species_id,0)):return {"ok":false,"reason":"This specimen record has reached its safe storage cap."}
	m33_meta.specimens[species_id]=count
	if not m33_meta.site_visits.has(map_key):m33_meta.site_visits[map_key]=[]
	if site_id not in m33_meta.site_visits[map_key]:m33_meta.site_visits[map_key].append(site_id);m33_meta.site_visits[map_key].sort()
	changed.emit()
	return {"ok":true,"species_id":species_id,"count":count}

func specimen_count(species_id:String)->int:
	return int(m33_meta.specimens.get(species_id,0))

func researched(species_id:String)->bool:
	return species_id in m33_meta.researched

func specimen_species()->Array[String]:
	var out:Array[String]=[]
	for id in FieldGuideCatalog.ORDER:
		if specimen_count(id)>0:out.append(id)
	return out

func research_token(species_id:String,archive_level:int)->String:
	return JSON.stringify(["m33-fossil-research",species_id,specimen_count(species_id),researched(species_id),archive_level,m33_meta.researched.size()]).sha256_text()

func fossil_research_quote(species_id:String,archive_level:int=-1)->Dictionary:
	if archive_level<0:archive_level=facility_level("archive")
	if not M33Catalog.valid_species(species_id):return {"ok":false,"reason":"Choose a registered Field Guide species."}
	if archive_level<1:return {"ok":false,"reason":"Build the physical Fossil Archive before starting research."}
	if researched(species_id):return {"ok":false,"reason":"This species is already documented in the Palaeontology Index."}
	var count:=specimen_count(species_id)
	if count<3:return {"ok":false,"reason":"Recover at least three matching specimens. Research uses two and leaves one on display."}
	return {"ok":true,"species_id":species_id,"available":count,"cost":2,"token":research_token(species_id,archive_level)}

func research_fossil_species(species_id:String,expected_token:String,archive_level:int=-1)->Dictionary:
	var quote:=fossil_research_quote(species_id,archive_level)
	if not bool(quote.get("ok",false)):return {"ok":false,"reason":str(quote.get("reason","Research is unavailable."))}
	if expected_token.is_empty() or expected_token!=str(quote.token):return {"ok":false,"reason":"Research review changed. Reopen the Palaeontology Index."}
	m33_meta.specimens[species_id]=int(m33_meta.specimens[species_id])-2
	m33_meta.researched.append(species_id)
	var trophies:=trophy_count()
	changed.emit()
	return {"ok":true,"reason":"%s is now documented. Two duplicates were studied; one specimen remains in the collection."%M33Catalog.species_name(species_id),"species_id":species_id,"specimens_remaining":specimen_count(species_id),"trophies":trophies}

func trophy_count()->int:
	return M33Catalog.trophy_count(m33_meta.researched.size())

func collection_summary()->Dictionary:
	return {"species":specimen_species().size(),"researched":m33_meta.researched.size(),"trophies":trophy_count(),"sites":m33_meta.site_visits.size()}
