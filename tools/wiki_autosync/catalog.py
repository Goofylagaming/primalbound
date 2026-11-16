"""Build conservative, source-traceable game catalogs from Wiki section/table records.

No inferred statistics: unrecognized fields remain JSON in source_attributes.
"""
import csv, json, re, sqlite3
from pathlib import Path

ROOT=Path("wiki_database")
CATEGORIES={
 "dinosaurs":("dinosaur","species","roster","creature"),
 "classes":("class","archetype"),
 "equipment":("equipment","gear","weapon","armor","armour","accessor"),
 "recipes":("recipe","crafting","craftable"),
 "resources":("resource","material","gathering","ingredient"),
 "progression":("progression","level","tier","growth","mutation","upgrade"),
}
def classify(heading):
    h=heading.casefold()
    hits=[k for k,words in CATEGORIES.items() if any(re.search(r"\b"+re.escape(w)+r"s?\b",h) for w in words)]
    return hits[0] if len(hits)==1 else None
def normalized_key(name):
    return re.sub(r"[^a-z0-9]+","-",name.casefold()).strip("-")
def run():
    path=ROOT/"primalbound_wiki.sqlite"
    if not path.exists():raise SystemExit("Missing wiki database; run sync.py first")
    db=sqlite3.connect(path)
    db.execute("""CREATE TABLE IF NOT EXISTS catalog_entities (
       category TEXT NOT NULL, entity_key TEXT NOT NULL, name TEXT NOT NULL,
       source_url TEXT NOT NULL, source_section TEXT NOT NULL,
       source_attributes TEXT NOT NULL, PRIMARY KEY(category,entity_key,source_url,source_section)
    )""")
    db.execute("""CREATE TABLE IF NOT EXISTS catalog_review (
       source_url TEXT, source_section TEXT, record_type TEXT, source_data TEXT, reason TEXT
    )""")
    db.execute("DELETE FROM catalog_entities");db.execute("DELETE FROM catalog_review")
    rows=db.execute("SELECT url,section,record_type,data_json FROM records ORDER BY url,section,ordinal").fetchall()
    for url,heading,kind,raw in rows:
        category=classify(heading)
        try: payload=json.loads(raw)
        except json.JSONDecodeError:
            db.execute("INSERT INTO catalog_review VALUES(?,?,?,?,?)",(url,heading,kind,raw,"invalid JSON"));continue
        if not category:
            db.execute("INSERT INTO catalog_review VALUES(?,?,?,?,?)",(url,heading,kind,raw,"ambiguous or unclassified section"));continue
        if kind!="table_row" or not isinstance(payload,dict):
            db.execute("INSERT INTO catalog_review VALUES(?,?,?,?,?)",(url,heading,kind,raw,"not a typed table row"));continue
        candidates=[v.strip() for k,v in payload.items() if k.casefold().strip() in ("name","species","dinosaur","item","recipe","resource","class","equipment","material") and isinstance(v,str) and v.strip()]
        if len(candidates)!=1 or len(candidates[0])>120:
            db.execute("INSERT INTO catalog_review VALUES(?,?,?,?,?)",(url,heading,kind,raw,"missing or ambiguous name column"));continue
        name=candidates[0]; key=normalized_key(name)
        if not key:continue
        db.execute("INSERT OR REPLACE INTO catalog_entities VALUES(?,?,?,?,?,?)",(category,key,name,url,heading,json.dumps(payload,ensure_ascii=False)))
    db.commit()
    for category in CATEGORIES:
        cur=db.execute("SELECT name,source_url,source_section,source_attributes FROM catalog_entities WHERE category=? ORDER BY name",(category,))
        with (ROOT/(category+".csv")).open("w",newline="",encoding="utf-8-sig") as f:
            writer=csv.writer(f);writer.writerow(["name","source_url","source_section","source_attributes"]);writer.writerows(cur)
    for table in ("catalog_entities","catalog_review"):
        cur=db.execute("SELECT * FROM "+table)
        with (ROOT/(table+".csv")).open("w",newline="",encoding="utf-8-sig") as f:
            writer=csv.writer(f);writer.writerow([x[0] for x in cur.description]);writer.writerows(cur)
    counts=dict(db.execute("SELECT category,COUNT(*) FROM catalog_entities GROUP BY category"))
    review=db.execute("SELECT COUNT(*) FROM catalog_review").fetchone()[0]
    print("Catalog counts:",json.dumps(counts,sort_keys=True),"Review queue:",review)
    db.close()
if __name__=="__main__":run()
