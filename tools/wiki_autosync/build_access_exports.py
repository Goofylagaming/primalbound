"""Build relational SQLite and Access-compatible exports from authoritative web source."""
import csv,json,sqlite3
from pathlib import Path
ROOT=Path("wiki_database")
def main():
    data=json.loads((ROOT/"source_game_data.json").read_text(encoding="utf-8"))
    db=sqlite3.connect(ROOT/"primalbound_wiki.sqlite")
    db.execute("PRAGMA foreign_keys=ON")
    schema={
      "game_species":"""id TEXT PRIMARY KEY,name TEXT,group_name TEXT,diet TEXT,role TEXT,skill TEXT,ability TEXT,hp INTEGER,attack INTEGER,unlock INTEGER,rarity TEXT,origin TEXT""",
      "game_equipment":"""id TEXT PRIMARY KEY,name TEXT,slot TEXT,rarity TEXT,attack INTEGER,hp INTEGER,unlock INTEGER,description TEXT""",
      "game_recipes":"""id TEXT PRIMARY KEY,name TEXT,level INTEGER,stage INTEGER,seconds INTEGER,xp INTEGER,output TEXT,gear_id TEXT,description TEXT""",
      "game_recipe_costs":"""recipe_id TEXT,resource TEXT,quantity INTEGER,PRIMARY KEY(recipe_id,resource),FOREIGN KEY(recipe_id) REFERENCES game_recipes(id)""",
    }
    with db:
        for table in reversed(list(schema)):
            db.execute(f"DROP TABLE IF EXISTS {table}")
        for table,ddl in schema.items():db.execute(f"CREATE TABLE {table} ({ddl})")
        for x in data["species"]:
            db.execute("INSERT INTO game_species VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
              tuple(x.get(k) for k in ("id","name","group","diet","role","skill","ability","hp","attack","unlock","rarity","origin")))
        for x in data["equipment"]:
            db.execute("INSERT INTO game_equipment VALUES (?,?,?,?,?,?,?,?)",
              tuple(x.get(k) for k in ("id","name","slot","rarity","attack","hp","unlock","description")))
        for x in data["recipes"]:
            db.execute("INSERT INTO game_recipes VALUES (?,?,?,?,?,?,?,?,?)",
              tuple(x.get(k) for k in ("id","name","level","stage","seconds","xp","output","gear","description")))
            for resource,qty in x["cost"].items():
                db.execute("INSERT INTO game_recipe_costs VALUES (?,?,?)",(x["id"],resource,qty))
    for table in schema:
        cur=db.execute("SELECT * FROM "+table)
        with (ROOT/(table+".csv")).open("w",newline="",encoding="utf-8-sig") as f:
            writer=csv.writer(f);writer.writerow([c[0] for c in cur.description]);writer.writerows(cur)
    integrity=db.execute("PRAGMA integrity_check").fetchone()[0]
    assert integrity=="ok",integrity
    print("V7 authoritative tables:",{t:db.execute("SELECT COUNT(*) FROM "+t).fetchone()[0] for t in schema})
    print("V7 SQLite integrity:",integrity)
    db.close()
if __name__=="__main__":main()
