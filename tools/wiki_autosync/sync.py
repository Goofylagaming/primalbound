"""Primalbound Wiki sync: preserve source pages and extract structured sections, lists and tables."""
import csv, hashlib, json, re, sqlite3, urllib.request
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urldefrag
from bs4 import BeautifulSoup

BASE="https://primalboundgame.com/web/wiki/"
ROOT=Path("wiki_database")
HEADINGS={"h1","h2","h3","h4"}
def clean(node): return " ".join(node.stripped_strings)
def allowed(url):
    p=urlsplit(urldefrag(url)[0])
    return p.scheme=="https" and p.netloc=="primalboundgame.com" and p.path.startswith("/web/wiki")
def get(url):
    req=urllib.request.Request(url,headers={"User-Agent":"PrimalboundWikiSync/2.0"})
    with urllib.request.urlopen(req,timeout=30) as res:return res.read().decode("utf-8",errors="replace")
def extract(html,url):
    soup=BeautifulSoup(html,"html.parser")
    for tag in soup(["script","style","nav","footer","noscript","svg"]):tag.decompose()
    root=soup.select_one("main") or soup.select_one("article") or soup.body or soup
    title=clean(soup.title) if soup.title else url
    sections=[]; records=[]; heading="Overview"; level=1; buffer=[]; ordinal=0
    def flush():
        nonlocal ordinal,buffer
        body="\n".join(buffer).strip()
        if body:
            ordinal+=1
            sections.append((url,ordinal,heading,level,body,hashlib.sha256(body.encode()).hexdigest()))
        buffer=[]
    # Walk top-level content blocks, including nested headings and tables.
    for node in root.descendants:
        if not getattr(node,"name",None):continue
        if node.name in HEADINGS:
            flush();heading=clean(node) or "Untitled";level=int(node.name[1])
        elif node.name=="table":
            headers=[clean(x) for x in node.select("thead th")]
            for row_index,tr in enumerate(node.select("tr")):
                cells=[clean(x) for x in tr.find_all(["th","td"],recursive=False)]
                if not cells or (headers and cells==headers):continue
                if not headers:headers=[f"column_{i+1}" for i in range(len(cells))]
                payload=dict(zip(headers,cells))
                records.append((url,heading,"table_row",row_index,json.dumps(payload,ensure_ascii=False)))
                buffer.append(" | ".join(cells))
        elif node.name=="li" and not node.find_parent("table"):
            if node.find_parent("li"):continue
            value=clean(node)
            if value:
                records.append((url,heading,"list_item",len(records),json.dumps({"text":value},ensure_ascii=False)))
                buffer.append(value)
        elif node.name=="p" and not node.find_parent(["li","table"]):
            value=clean(node)
            if value:buffer.append(value)
    flush()
    content="\n\n".join(s[4] for s in sections)
    links=[]
    for a in root.select("a[href]"):
        target=urldefrag(urljoin(url,a["href"]))[0].split("?")[0]
        if allowed(target) and target not in links:links.append(target)
    return title,content,sections,records,links
def run():
    ROOT.mkdir(exist_ok=True)
    con=sqlite3.connect(ROOT/"primalbound_wiki.sqlite")
    con.execute("CREATE TABLE IF NOT EXISTS pages (url TEXT PRIMARY KEY,title TEXT,content TEXT,sha256 TEXT,updated_utc TEXT)")
    con.execute("CREATE TABLE IF NOT EXISTS imports (run_utc TEXT,pages INTEGER,changed INTEGER)")
    con.execute("CREATE TABLE IF NOT EXISTS sections (url TEXT,ordinal INTEGER,heading TEXT,level INTEGER,content TEXT,sha256 TEXT,PRIMARY KEY(url,ordinal))")
    con.execute("CREATE TABLE IF NOT EXISTS records (url TEXT,section TEXT,record_type TEXT,ordinal INTEGER,data_json TEXT,PRIMARY KEY(url,section,record_type,ordinal))")
    queue=[BASE];seen=set();changed=0
    while queue and len(seen)<200:
        url=queue.pop(0)
        if url in seen or not allowed(url):continue
        title,content,sections,records,links=extract(get(url),url)
        if len(content)<80:raise RuntimeError("Extracted content too short: "+url)
        digest=hashlib.sha256(content.encode()).hexdigest()
        old=con.execute("SELECT sha256 FROM pages WHERE url=?",(url,)).fetchone()
        if not old or old[0]!=digest:
            changed+=1
            with con:
                con.execute("INSERT INTO pages VALUES(?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET title=excluded.title,content=excluded.content,sha256=excluded.sha256,updated_utc=excluded.updated_utc",(url,title,content,digest,datetime.now(timezone.utc).isoformat()))
                con.execute("DELETE FROM sections WHERE url=?",(url,))
                con.execute("DELETE FROM records WHERE url=?",(url,))
                con.executemany("INSERT INTO sections VALUES(?,?,?,?,?,?)",sections)
                con.executemany("INSERT OR REPLACE INTO records VALUES(?,?,?,?,?)",records)
        seen.add(url)
        queue.extend(x for x in links if x not in seen and x not in queue)
    if not seen:raise RuntimeError("No Wiki pages retrieved")
    con.execute("INSERT INTO imports VALUES(?,?,?)",(datetime.now(timezone.utc).isoformat(),len(seen),changed));con.commit()
    for table in ("pages","sections","records","imports"):
        cur=con.execute("SELECT * FROM "+table)
        with (ROOT/(table+".csv")).open("w",newline="",encoding="utf-8-sig") as f:
            writer=csv.writer(f);writer.writerow([x[0] for x in cur.description]);writer.writerows(cur)
    print(f"Archived {len(seen)} pages, {changed} changed; {con.execute('SELECT COUNT(*) FROM sections').fetchone()[0]} sections; {con.execute('SELECT COUNT(*) FROM records').fetchone()[0]} structured rows")
    con.close()
if __name__=="__main__":run()
