"""V5: discover entity candidates from classified Wiki prose without inventing game facts.

Candidates are reviewable, NOT automatically promoted into authoritative game catalogs.
"""
import csv, json, re, sqlite3
from pathlib import Path

ROOT=Path("wiki_database")
def compact(s): return " ".join(s.split())
def valid(s):
    return 2 <= len(s) <= 100 and len(s.split()) <= 12 and not re.search(r"https?://|[.!?]$",s)
def main():
    db=sqlite3.connect(ROOT/"primalbound_wiki.sqlite")
    db.execute("""CREATE TABLE IF NOT EXISTS entity_candidates (
       category TEXT, candidate_name TEXT, source_url TEXT, source_heading TEXT,
       evidence TEXT, extraction_method TEXT, review_status TEXT,
       PRIMARY KEY(category,candidate_name,source_url,source_heading,extraction_method))""")
    db.execute("DELETE FROM entity_candidates")
    sections=db.execute("SELECT source_url,category,heading,content FROM catalog_sections").fetchall()
    for url,category,heading,content in sections:
        # Heading candidates are useful for subsections, but generic headings must stay in review.
        heading_name=compact(re.sub(r"^(?:the|about|guide to)\s+","",heading,flags=re.I))
        if valid(heading_name):
            db.execute("INSERT OR IGNORE INTO entity_candidates VALUES(?,?,?,?,?,?,?)",
                       (category,heading_name,url,heading,content[:300],"section_heading","needs_review"))
        # Explicit name labels inside prose: "Species: Foo", "Recipe: Bar", etc.
        for match in re.finditer(r"(?im)(?:^|\n)\s*(species|dinosaur|class|item|equipment|recipe|material|resource)\s*:\s*([^\n;|]{2,100})",content):
            label,name=match.group(1).lower(),compact(match.group(2))
            expected={"species":"dinosaurs","dinosaur":"dinosaurs","class":"classes",
                      "item":"equipment","equipment":"equipment","recipe":"recipes",
                      "material":"resources","resource":"resources"}[label]
            if expected==category and valid(name):
                db.execute("INSERT OR IGNORE INTO entity_candidates VALUES(?,?,?,?,?,?,?)",
                           (category,name,url,heading,match.group(0).strip(),"explicit_label","needs_review"))
    # List items are preserved as evidence, but only explicit labels can yield candidates.
    for url,heading,kind,raw in db.execute("SELECT source_url,source_section,record_type,source_data FROM catalog_review").fetchall():
        if kind!="list_item":continue
        category_row=db.execute("SELECT category FROM catalog_sections WHERE source_url=? AND heading=? LIMIT 1",(url,heading)).fetchone()
        if not category_row:continue
        try: value=json.loads(raw).get("text","")
        except (ValueError,AttributeError):continue
        m=re.match(r"^(Species|Dinosaur|Class|Equipment|Recipe|Material|Resource):\s*(.+)$",value,re.I)
        if not m:continue
        category={"species":"dinosaurs","dinosaur":"dinosaurs","class":"classes",
                  "equipment":"equipment","recipe":"recipes","material":"resources",
                  "resource":"resources"}[m.group(1).lower()]
        name=compact(m.group(2))
        if category==category_row[0] and valid(name):
            db.execute("INSERT OR IGNORE INTO entity_candidates VALUES(?,?,?,?,?,?,?)",
                       (category,name,url,heading,value,"labeled_list_item","needs_review"))
    db.commit()
    cur=db.execute("SELECT * FROM entity_candidates ORDER BY category,candidate_name")
    with (ROOT/"entity_candidates.csv").open("w",encoding="utf-8-sig",newline="") as f:
        w=csv.writer(f);w.writerow([c[0] for c in cur.description]);w.writerows(cur)
    counts=dict(db.execute("SELECT category,COUNT(*) FROM entity_candidates GROUP BY category"))
    print("V5 candidate counts (unverified):",json.dumps(counts,sort_keys=True))
    print("V5 candidates requiring review:",db.execute("SELECT COUNT(*) FROM entity_candidates").fetchone()[0])
    db.close()
if __name__=="__main__":main()
