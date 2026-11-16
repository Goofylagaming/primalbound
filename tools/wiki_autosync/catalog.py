"""Wiki catalog v4: source-grounded section classification and conservative entity candidates."""
import csv, json, re, sqlite3
from pathlib import Path

ROOT=Path("wiki_database")
CATEGORIES={
 "dinosaurs":("dinosaur","species","roster","creature","incubation","hatchling"),
 "classes":("class","archetype","role"),
 "equipment":("equipment","gear","weapon","armor","armour","accessory"),
 "recipes":("recipe","crafting","craftable","blueprint"),
 "resources":("resource","material","gathering","ingredient"),
 "progression":("progression","level","tier","growth","mutation","upgrade"),
}
NAME_KEYS={"name","species","dinosaur","item","recipe","resource","class","equipment","material","creature","weapon","gear"}
def classify(heading):
    words=set(re.findall(r"[a-z]+",heading.casefold()))
    matches=[category for category,terms in CATEGORIES.items() if any(term in words or term+"s" in words for term in terms)]
    return matches[0] if len(matches)==1 else None
def key(value):return re.sub(r"[^a-z0-9]+","-",value.casefold()).strip("-")
def run():
    path=ROOT/"primalbound_wiki.sqlite"
    if not path.exists():raise SystemExit("Run sync.py first")
    db=sqlite3.connect(path)
    db.execute("DROP TABLE IF EXISTS catalog_entities")\n    db.execute("DROP TABLE IF EXISTS catalog_review")\n    db.execute("DROP TABLE IF EXISTS catalog_sections")\n    db.execute("""CREATE TABLE IF NOT EXISTS catalog_entities(
      category TEXT,entity_key TEXT,name TEXT,source_url TEXT,source_section TEXT,
      source_attributes TEXT,confidence TEXT,PRIMARY KEY(category,entity_key,source_url,source_section))""")
    db.execute("""CREATE TABLE IF NOT EXISTS catalog_review(
      source_url TEXT,source_section TEXT,record_type TEXT,source_data TEXT,reason TEXT)""")
    db.execute("""CREATE TABLE IF NOT EXISTS catalog_sections(
      source_url TEXT,ordinal INTEGER,category TEXT,heading TEXT,content TEXT,
      PRIMARY KEY(source_url,ordinal))""")
    for table in ("catalog_entities","catalog_review","catalog_sections"):db.execute("DELETE FROM "+table)
    for url,ordinal,heading,body in db.execute("SELECT url,ordinal,heading,content FROM sections").fetchall():
        category=classify(heading)
        if category:db.execute("INSERT INTO catalog_sections VALUES(?,?,?,?,?)",(url,ordinal,category,heading,body))
    for url,heading,kind,raw in db.execute("SELECT url,section,record_type,data_json FROM records").fetchall():
        category=classify(heading)
        try:payload=json.loads(raw)
        except ValueError:payload=None
        if not category:
            reason="ambiguous category"
        elif kind!="table_row" or not isinstance(payload,dict):
            reason="list or unsupported record; retained for review"
        else:
            candidates=[v.strip() for k,v in payload.items() if k.strip().casefold() in NAME_KEYS and isinstance(v,str) and v.strip()]
            if len(candidates)==1 and len(candidates[0])<=120 and key(candidates[0]):
                name=candidates[0]
                db.execute("INSERT OR REPLACE INTO catalog_entities VALUES(?,?,?,?,?,?,?)",
                    (category,key(name),name,url,heading,json.dumps(payload,ensure_ascii=False),"explicit name column"))
                continue
            reason="no unique explicit name column"
        db.execute("INSERT INTO catalog_review VALUES(?,?,?,?,?)",(url,heading,kind,raw,reason))
    db.commit()
    for table in ("catalog_entities","catalog_review","catalog_sections"):
        cur=db.execute("SELECT * FROM "+table)
        with (ROOT/(table+".csv")).open("w",newline="",encoding="utf-8-sig") as f:
            writer=csv.writer(f);writer.writerow([x[0] for x in cur.description]);writer.writerows(cur)
    for category in CATEGORIES:
        cur=db.execute("SELECT name,source_url,source_section,source_attributes,confidence FROM catalog_entities WHERE category=?",(category,))
        with (ROOT/(category+".csv")).open("w",newline="",encoding="utf-8-sig") as f:
            writer=csv.writer(f);writer.writerow(["name","source_url","source_section","source_attributes","confidence"]);writer.writerows(cur)
    print("V4 entities:",dict(db.execute("SELECT category,count(*) FROM catalog_entities GROUP BY category")))
    print("V4 classified sections:",dict(db.execute("SELECT category,count(*) FROM catalog_sections GROUP BY category")))
    print("V4 review rows:",db.execute("SELECT count(*) FROM catalog_review").fetchone()[0])
    db.close()
if __name__=="__main__":run()
