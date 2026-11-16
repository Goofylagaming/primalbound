"""Archive the public Primalbound Wiki into SQLite and Access-compatible CSV."""
import csv, hashlib, sqlite3, urllib.request
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urldefrag
from html.parser import HTMLParser

BASE="https://primalboundgame.com/web/wiki/"
ROOT=Path("wiki_database")
class Reader(HTMLParser):
    def __init__(self):
        super().__init__(); self.parts=[]; self.links=[]; self.title=""; self.tag=None; self.skip=0; self.href=None
    def handle_starttag(self, tag, attrs):
        if tag in ("script","style","nav","footer"): self.skip+=1
        if self.skip:return
        if tag in ("h1","h2","h3","p","li","tr"):self.parts.append("\n")
        if tag=="a":self.href=dict(attrs).get("href")
        if tag=="title":self.tag="title"
    def handle_endtag(self,tag):
        if tag in ("script","style","nav","footer") and self.skip:self.skip-=1
        if tag=="a":self.href=None
        if tag=="title":self.tag=None
    def handle_data(self,data):
        if self.skip:return
        value=data.strip()
        if not value:return
        if self.tag=="title":self.title+=value+" "
        self.parts.append(value+" ")
        if self.href:self.links.append(self.href)

def allowed(url):
    p=urlsplit(urldefrag(url)[0])
    return p.scheme=="https" and p.netloc=="primalboundgame.com" and p.path.startswith("/web/wiki")

def run():
    ROOT.mkdir(exist_ok=True)
    con=sqlite3.connect(ROOT/"primalbound_wiki.sqlite")
    con.execute("CREATE TABLE IF NOT EXISTS pages (url TEXT PRIMARY KEY,title TEXT,content TEXT,sha256 TEXT,updated_utc TEXT)")
    con.execute("CREATE TABLE IF NOT EXISTS imports (run_utc TEXT,pages INTEGER,changed INTEGER)")
    queue=[BASE]; seen=set();changed=0
    while queue and len(seen)<200:
        url=queue.pop(0)
        if url in seen or not allowed(url):continue
        seen.add(url)
        req=urllib.request.Request(url,headers={"User-Agent":"PrimalboundWikiSync/1.0"})
        with urllib.request.urlopen(req,timeout=30) as response:
            html=response.read().decode("utf-8",errors="replace")
        reader=Reader();reader.feed(html)
        content=" ".join("".join(reader.parts).split())
        if len(content)<80:raise RuntimeError("Wiki content unexpectedly empty: "+url)
        digest=hashlib.sha256(content.encode()).hexdigest()
        old=con.execute("SELECT sha256 FROM pages WHERE url=?",(url,)).fetchone()
        if not old or old[0]!=digest:
            changed+=1
            con.execute("INSERT INTO pages VALUES(?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET title=excluded.title,content=excluded.content,sha256=excluded.sha256,updated_utc=excluded.updated_utc",(url,reader.title.strip(),content,digest,datetime.now(timezone.utc).isoformat()))
        for href in reader.links:
            target=urldefrag(urljoin(url,href))[0].split("?")[0]
            if allowed(target) and target not in seen and target not in queue:queue.append(target)
        con.commit()
    con.execute("INSERT INTO imports VALUES(?,?,?)",(datetime.now(timezone.utc).isoformat(),len(seen),changed));con.commit()
    for table in ("pages","imports"):
        cur=con.execute("SELECT * FROM "+table)
        with (ROOT/(table+".csv")).open("w",newline="",encoding="utf-8-sig") as f:
            writer=csv.writer(f);writer.writerow([c[0] for c in cur.description]);writer.writerows(cur)
    con.close()
    print(f"Archived {len(seen)} pages, {changed} changed")
if __name__=="__main__":run()
