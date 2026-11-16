"""V6 audit: identify actual entity evidence and reject generic Wiki headings.

This is a quality gate, not a claim that a heading is a game entity.
"""
import csv, json, re, sqlite3
from collections import Counter
from pathlib import Path

ROOT=Path("wiki_database")
GENERIC=re.compile(r"\b(overview|guide|system|mechanic|progression|how to|tips|faq|notes|introduction|basics|summary|examples|reference|crafting|equipment|dinosaurs|species|classes|resources|recipes|upgrades|levels|tiers|rewards|world|gameplay|features|changes|updates|balance|patch)\b",re.I)
def assess(category,name,method,evidence):
    name=" ".join(name.split())
    if not name or len(name)>100:return "rejected","invalid name"
    if method=="section_heading":
        return "needs_review","heading alone is not evidence of an individual game entity"
    if GENERIC.search(name):
        return "needs_review","generic or ambiguous terminology"
    if method in ("explicit_label","labeled_list_item") and re.search(r"(?i)\b(species|dinosaur|class|equipment|recipe|material|resource)\s*:",evidence):
        return "strong_candidate","explicit labeled source text; requires human or authoritative roster verification"
    return "needs_review","insufficient entity-specific evidence"
def run():
    db=sqlite3.connect(ROOT/"primalbound_wiki.sqlite")
    db.execute("""CREATE TABLE IF NOT EXISTS entity_evidence_audit(
       category TEXT,candidate_name TEXT,source_url TEXT,source_heading TEXT,
       extraction_method TEXT,decision TEXT,reason TEXT,evidence TEXT,
       PRIMARY KEY(category,candidate_name,source_url,source_heading,extraction_method))""")
    db.execute("DELETE FROM entity_evidence_audit")
    candidates=db.execute("SELECT category,candidate_name,source_url,source_heading,evidence,extraction_method FROM entity_candidates").fetchall()
    for category,name,url,heading,evidence,method in candidates:
        decision,reason=assess(category,name,method,evidence)
        db.execute("INSERT OR REPLACE INTO entity_evidence_audit VALUES(?,?,?,?,?,?,?,?)",
                   (category,name,url,heading,method,decision,reason,evidence))
    db.commit()
    cur=db.execute("SELECT * FROM entity_evidence_audit ORDER BY category,candidate_name")
    with (ROOT/"entity_evidence_audit.csv").open("w",encoding="utf-8-sig",newline="") as f:
        w=csv.writer(f);w.writerow([x[0] for x in cur.description]);w.writerows(cur)
    summary=Counter((r[0],r[1]) for r in db.execute("SELECT category,decision FROM entity_evidence_audit"))
    with (ROOT/"entity_audit_summary.csv").open("w",encoding="utf-8-sig",newline="") as f:
        w=csv.writer(f);w.writerow(["category","decision","count"])
        for (category,decision),count in sorted(summary.items()):w.writerow([category,decision,count])
    print("V6 evidence audit:",json.dumps({f"{c}/{s}":n for (c,s),n in sorted(summary.items())}))
    db.close()
if __name__=="__main__":run()
