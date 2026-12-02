import os,re,json,shutil,glob,subprocess
SRC="/tmp/aw/src"; OUT="/home/claude/key-chat/skills"
LIB=OUT+"/lib"; shutil.rmtree(LIB,ignore_errors=True); os.makedirs(LIB)
meta={}
for line in open("/tmp/aw/meta.txt"):
    pp=line.rstrip("\n").split("|")
    if len(pp)<3 or "_" not in pp[0] or not pp[1][:2].isdigit(): continue
    meta[pp[0]]={"date":pp[1],"lic":pp[2].strip()}
def licname(l):
    L=l.lower()
    if "mit" in L: return "MIT"
    if "cc0" in L or "publicdomain" in L or "unencumbered" in L: return "CC0 / public domain"
    if "noncommer" in L: return "CC BY-NC 4.0"
    if "sharealike" in L or "sa-3.0" in L: return "CC BY-SA"
    if "attribution 4.0" in L: return "CC BY 4.0"
    if "creative commons legal code" in L: return "Creative Commons"
    if "affero" in L: return "AGPL-3.0"
    if "copyright" in L: return "Copyright (no reuse grant)"
    if "©" in l or "awesome claude code" in L: return "CC BY-NC-ND 4.0 (per repo)"
    return None
for d in meta:
    fs=[x for x in os.listdir(f"{SRC}/{d}") if re.match(r"(?i)^(licen[cs]e|copying)",x)]
    full=open(f"{SRC}/{d}/{fs[0]}",errors="ignore").read()[:3000] if fs else ""
    meta[d]["lic"]=full or "NONE"
    if "CC0" in full or "publicdomain/zero" in full or "Unlicense" in full or "unencumbered" in full: meta[d]["licence"]="CC0 / public domain"
    elif "NonCommercial-NoDerivatives" in full or "NoDerivatives" in full: meta[d]["licence"]="CC BY-NC-ND 4.0"
    elif "NonCommercial" in full: meta[d]["licence"]="CC BY-NC 4.0"
    elif "ShareAlike" in full or "sharealike" in full.lower(): meta[d]["licence"]="CC BY-SA"
    elif "Attribution 4.0" in full: meta[d]["licence"]="CC BY 4.0"
    elif "MIT License" in full or "Permission is hereby granted, free of charge" in full: meta[d]["licence"]="MIT"
    elif "AFFERO" in full: meta[d]["licence"]="AGPL-3.0"
    elif full.strip(): meta[d]["licence"]=licname(full.split("\n")[0]) or "See repository"
    else: meta[d]["licence"]=None
# Creative Commons Legal Code first line is CC0 usually -> check file content
for d in []:
    if meta[d]["licence"]=="Creative Commons":
        f=[x for x in os.listdir(f"{SRC}/{d}") if re.match(r"(?i)^licen[cs]e",x)][0]; t=open(f"{SRC}/{d}/{f}",errors="ignore").read()
        meta[d]["licence"]="CC0 1.0" if "CC0" in t else ("CC BY-SA" if "ShareAlike" in t else ("CC BY-NC" if "NonCommercial" in t else "CC BY"))
# reuse of text allowed (descriptions / files) only for these
REUSE=lambda L: bool(L) and not any(k in L for k in ["no reuse","ND","AGPL","See repository"])
def fm(t):
    m=re.match(r"^---\s*\n(.*?)\n---",t,re.S); out={}
    if not m: return out
    lines=m.group(1).split("\n")
    for i,l in enumerate(lines):
        mm=re.match(r"^(name|description):\s*(.*)$",l)
        if mm:
            v=mm.group(2).strip()
            if v in (">","|",">-","|-",""):
                v=" ".join(x.strip() for x in lines[i+1:] if x.startswith((" ","\t")))  # rough
            out[mm.group(1)]=re.sub(r"\s+"," ",v.strip().strip("'\""))[:240]
    return out
skills=[]
def add_lib(listkey,label,files,repo,kindword):
    L=meta[listkey]["licence"]; os.makedirs(f"{LIB}/{listkey}",exist_ok=True)
    for path,name in files:
        t=open(path,errors="ignore").read()
        if len(t)>200000: continue
        f=fm(t); nm=f.get("name") or name
        slug=re.sub(r"[^a-z0-9]+","-",name.lower()).strip("-")[:80]
        rel=f"skills/lib/{listkey}/{slug}.md"
        if os.path.exists("/home/claude/key-chat/"+rel): continue
        open("/home/claude/key-chat/"+rel,"w").write(t)
        first=next((x.strip("# ").strip() for x in t.split("\n") if x.strip() and not x.startswith("---") and ":" not in x[:20]),"")
        summ=f.get("description") or first[:200] or f"{kindword} from {repo}"
        skills.append({"id":f"lib-{listkey}-{slug}","name":nm.replace("-"," ").title() if nm==name else nm,"kind":"skill","category":label,"summary":summ,"source":repo.split("/")[0],
          "repository":f"https://github.com/{repo}/blob/HEAD/"+os.path.relpath(path,f"{SRC}/{listkey}"),"risk":"review-required","lib":rel,"licence":L,"updated":meta[listkey]["date"]})
cp="github_awesome-copilot"
add_lib(cp,"Copilot skills",[(p,p.split("/")[-2]) for p in sorted(glob.glob(f"{SRC}/{cp}/skills/*/SKILL.md"))],"github/awesome-copilot","Skill")
add_lib(cp,"Copilot agents",[(p,os.path.basename(p).split(".")[0]) for p in sorted(glob.glob(f"{SRC}/{cp}/agents/*.md"))],"github/awesome-copilot","Agent")
add_lib(cp,"Copilot instructions",[(p,os.path.basename(p).split(".")[0]) for p in sorted(glob.glob(f"{SRC}/{cp}/instructions/*.md"))],"github/awesome-copilot","Instructions")
cr="PatrickJS_awesome-cursorrules"
add_lib(cr,"Cursor rules",[(p,re.sub(r"-cursorrules-prompt-file$","",os.path.basename(p).rsplit(".",1)[0])) for p in sorted(glob.glob(f"{SRC}/{cr}/rules/*")) if os.path.isfile(p)],"PatrickJS/awesome-cursorrules","Coding rules")
va="VoltAgent_awesome-claude-code-subagents"
add_lib(va,"Claude subagents",[(p,os.path.basename(p)[:-3]) for p in sorted(glob.glob(f"{SRC}/{va}/categories/*/*.md")) if not os.path.basename(p).lower().startswith("readme")],"VoltAgent/awesome-claude-code-subagents","Subagent")
ls="lissy93_personal-security-checklist"
add_lib(ls,"Security checklist",[(f"{SRC}/{ls}/CHECKLIST.md","personal-security-checklist")],"lissy93/personal-security-checklist","Checklist")
# codex skills: no licence -> fetched from GitHub on demand, name only
cx="composio-community_awesome-codex-skills"
for p in sorted(glob.glob(f"{SRC}/{cx}/**/SKILL.md",recursive=True)):
    rel=os.path.relpath(p,f"{SRC}/{cx}"); k=p.split("/")[-2]
    skills.append({"id":"cx-"+rel.replace("/","-")[:-9],"name":k.replace("-"," ").title(),"kind":"skill","category":"Codex skills","summary":"Codex skill from composio-community/awesome-codex-skills ("+os.path.dirname(rel)+"). No licence file: Key Chat fetches it from GitHub when you add it, for your own use.","source":"composio-community","repository":f"https://github.com/composio-community/awesome-codex-skills/blob/HEAD/{rel}","risk":"review-required","ghFile":f"composio-community/awesome-codex-skills/{rel}"})
# ---- links from all 48 lists
LABEL={}
links=[]; seen=set()
LINK=re.compile(r"\[([^\]]{1,120})\]\((https://[^)\s]+)\)")
SKIPHOST=re.compile(r"(shields\.io|img\.|badge|awesome\.re|github\.com/[^/]+/[^/]+/(?:blob|tree)/[^/]+/(?:\.github|CONTRIBUTING|LICENSE)|/actions/|twitter\.com/intent|star-history)")
for d in sorted(meta):
    repo=d.replace("_","/",1); L=meta[d]["licence"]
    label=re.sub(r"(?i)^awesome[- _]?","",repo.split("/")[1]).replace("-"," ").replace("_"," ").strip().title() or repo
    skip=re.compile(r"(?i)(contributing|code[-_]of[-_]conduct|license|changelog|security|support|pull_request|issue_template|readme[-_.][a-z]{2}(?:[-_][a-z]{2})?\.md$|/\.github/|/node_modules/|/skills/|/agents/|/instructions/|/rules/|/categories/|/prompts/|/plugins/|/cookbook/|/website/|/docs/)")
    files=sorted([p for p in glob.glob(f"{SRC}/{d}/**/*.md",recursive=True) if not skip.search(p)], key=lambda p:(p.count("/"),p))
    if d==ls: files=[f"{SRC}/{d}/CHECKLIST.md"]
    if d==cx: files=[]
    if "BlackFriday" in d: files=[p for p in files if "jailbreak" not in p.lower()][:60]
    A=re.compile(r'<a [^>]*href="(https://[^"]+)"[^>]*>([^<]{1,120})</a>')
    n=0
    for f in files:
        sec=""
        for line in open(f,errors="ignore"):
            h=re.match(r"^#{1,4}\s+(.*)",line)
            if h: sec=re.sub(r"[\[\]\(\)#*`]|https?://\S+","",h.group(1)).strip()[:60]
            if "jailbreak" in (sec+line).lower(): continue
            m=LINK.search(line); name=url=None
            if m and not line[max(0,m.start()-1):m.start()]=="!": name,url=m.group(1).strip(),m.group(2).rstrip(".,"); end=m.end()
            else:
                a=A.search(line)
                if a: name,url=a.group(2).strip(),a.group(1); end=a.end()
            if url and name and line.lstrip().startswith("|") and re.match(r"(?i)^(link|website|site|repo|github|demo|source|url|visit)$",name):
                cells=[c.strip() for c in line.strip().strip("|").split("|")]
                if cells and not LINK.search(cells[0]): name=cells[0]; end=0; line="| "+(cells[1] if len(cells)>1 else "")
            if not url or not name or name.startswith("!") or SKIPHOST.search(url) or re.match(r"(?i)^\W*(back to top|top|⬆|contents|here|link|click|app store|google play|f-droid|screenshot|download|demo|website|docs?|source|github|npm|homepage)\W*$",name) or len(name)<2: continue
            if re.search(r"github\.com/"+re.escape(repo)+r"(/|$|#)",url,re.I): continue
            key=(d,url)
            if key in seen: continue
            seen.add(key)
            rest=line[end:]
            desc=re.sub(r"<[^>]+>"," ",rest); desc=re.sub(r"!\[[^\]]*\]\([^)]*\)","",desc); desc=re.sub(LINK,r"\1",desc)
            desc=re.sub(r"\s+"," ",desc).strip(" -–—:|*>").replace("|"," ").strip()
            nm=re.sub(r"[`*_]","",name)[:80].strip()
            it={"id":f"aw{len(links)}","name":nm,"kind":"directory","category":label,"source":repo,"repository":url}
            if sec: it["section"]=sec
            if REUSE(L) and len(desc)>3: it["summary"]=desc[:180]
            links.append(it); n+=1
    LABEL[repo]={"label":label,"links":n,"licence":L,"updated":meta[d]["date"]}

json.dump({"schemaVersion":1,"name":"Key Chat skill library","updated":"2026-12-02","note":"Skill, agent, rule and checklist texts copied into Key Chat from openly licensed lists (MIT, CC0, CC BY). Each keeps its licence. Codex skills have no licence file, so only their names are listed and the text is fetched from GitHub when you add one.","items":skills},open(OUT+"/lib-index.json","w"),separators=(",",":"))
json.dump({"schemaVersion":1,"name":"Awesome lists directory","updated":"2026-12-02","note":"Links from 48 lists Karan chose. Descriptions are kept only where the list's licence allows reuse; otherwise just the name and link.","lists":LABEL,"items":links},open(OUT+"/awesome.json","w"),separators=(",",":"))
print("skills",len(skills),"links",len(links))
for r,v in LABEL.items(): print(f"  {v['links']:5} {r} [{v['licence']}] {v['updated']}")
