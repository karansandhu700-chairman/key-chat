#!/usr/bin/env python3
"""Add one or more lists to Key Chat's skill library, without rebuilding it.

build-awesome.py regenerates awesome.json and lib-index.json from all 57 cloned
repositories at once. That is the right tool when every repository is present
and the wrong one when a handful of new lists arrive: a rebuild from a partial
checkout would silently drop the lists it could not see.

This script only appends. It reads the existing JSON, adds the lists named on
the command line, and refuses to write anything if a list is already indexed or
if the result would hold fewer lists than it started with.

Licence handling follows build-awesome.py exactly. A description from a list is
reused only where the licence allows it; where it does not, the entry keeps its
name and link and nothing else is copied.

Usage:
    python3 .github/add-lists.py <clone-dir> owner/repo [owner/repo ...]

where <clone-dir> holds one directory per repository, named owner_repo.
"""
import os, re, sys, json, glob, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILLS = os.path.join(ROOT, "skills")


def licence_of(path):
    """The repo's licence, named the way build-awesome.py names it."""
    files = [x for x in os.listdir(path) if re.match(r"(?i)^(licen[cs]e|copying)", x)]
    if not files:
        return None
    full = open(os.path.join(path, files[0]), errors="ignore").read()[:3000]
    # Order matters and mirrors build-awesome.py: the permission grant is what
    # makes a file MIT, not the copyright line it may open with.
    if "CC0" in full or "publicdomain/zero" in full or "Unlicense" in full or "unencumbered" in full:
        return "CC0 / public domain"
    if "NonCommercial-NoDerivatives" in full or "NoDerivatives" in full:
        return "CC BY-NC-ND 4.0"
    if "NonCommercial" in full:
        return "CC BY-NC 4.0"
    if "ShareAlike" in full or "sharealike" in full.lower():
        return "CC BY-SA"
    if "Attribution 4.0" in full:
        return "CC BY 4.0"
    if "MIT License" in full or "Permission is hereby granted, free of charge" in full:
        return "MIT"
    if "AFFERO" in full.upper():
        return "AGPL-3.0"
    if "Apache License" in full:
        return "Apache-2.0"
    return "See repository" if full.strip() else None


# Same rule as build-awesome.py: no reuse of description text under these.
def reuse_ok(lic):
    return bool(lic) and not any(k in lic for k in ["no reuse", "ND", "AGPL", "See repository"])


LINK = re.compile(r"\[([^\]]{1,120})\]\((https://[^)\s]+)\)")
A_TAG = re.compile(r'<a [^>]*href="(https://[^"]+)"[^>]*>([^<]{1,120})</a>')
SKIPHOST = re.compile(
    r"(shields\.io|img\.|badge|awesome\.re"
    r"|github\.com/[^/]+/[^/]+/(?:blob|tree)/[^/]+/(?:\.github|CONTRIBUTING|LICENSE)"
    r"|/actions/|twitter\.com/intent|star-history)")
SKIPFILE = re.compile(
    r"(?i)(contributing|code[-_]of[-_]conduct|license|changelog|security|support"
    r"|pull_request|issue_template|readme[-_.][a-z]{2}(?:[-_][a-z]{2})?\.md$"
    r"|/\.github/|/node_modules/|/tests?/|/fixtures/)")
SKIPNAME = re.compile(
    r"(?i)^\W*(back to top|top|⬆|contents|here|link|click|app store|google play"
    r"|f-droid|screenshot|download|demo|website|docs?|source|github|npm|homepage)\W*$")


def frontmatter(text):
    m = re.match(r"^---\s*\n(.*?)\n---", text, re.S)
    out = {}
    if not m:
        return out
    for line in m.group(1).split("\n"):
        mm = re.match(r"^(name|description):\s*(.*)$", line)
        if mm:
            out[mm.group(1)] = re.sub(r"\s+", " ", mm.group(2).strip().strip("'\""))[:240]
    return out


def harvest_links(src, repo, label, lic, start_id):
    """Every outbound link in the list's markdown, as directory entries."""
    items, seen = [], set()
    files = sorted(
        (p for p in glob.glob(f"{src}/**/*.md", recursive=True) if not SKIPFILE.search(p)),
        key=lambda p: (p.count("/"), p))
    for f in files:
        section = ""
        for line in open(f, errors="ignore"):
            h = re.match(r"^#{1,4}\s+(.*)", line)
            if h:
                section = re.sub(r"[\[\]\(\)#*`]|https?://\S+", "", h.group(1)).strip()[:60]
            name = url = None
            end = 0
            m = LINK.search(line)
            if m and line[max(0, m.start() - 1):m.start()] != "!":
                name, url, end = m.group(1).strip(), m.group(2).rstrip(".,"), m.end()
            else:
                a = A_TAG.search(line)
                if a:
                    name, url, end = a.group(2).strip(), a.group(1), a.end()
            if not url or not name or name.startswith("!"):
                continue
            if SKIPHOST.search(url) or SKIPNAME.match(name) or len(name) < 2:
                continue
            # a list linking to itself is noise, not a directory entry
            if re.search(r"github\.com/" + re.escape(repo) + r"(/|$|#)", url, re.I):
                continue
            if url in seen:
                continue
            seen.add(url)
            desc = re.sub(r"<[^>]+>", " ", line[end:])
            desc = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", desc)
            desc = re.sub(LINK, r"\1", desc)
            desc = re.sub(r"\s+", " ", desc).strip(" -–—:|*>").replace("|", " ").strip()
            it = {"id": f"aw{start_id + len(items)}",
                  "name": re.sub(r"[`*_]", "", name)[:80].strip(),
                  "kind": "directory", "category": label,
                  "source": repo, "repository": url}
            if section:
                it["section"] = section
            if reuse_ok(lic) and len(desc) > 3:
                it["summary"] = desc[:180]
            items.append(it)
    return items


def harvest_skills(src, key, repo, label, lic, updated):
    """SKILL.md texts, copied in only where the licence permits reuse.

    Test fixtures are excluded: a repository's own test data is not a skill, and
    indexing it would put placeholder text in front of a person looking for one.
    """
    if not reuse_ok(lic):
        return []
    out = []
    libdir = os.path.join(SKILLS, "lib", key)
    for path in sorted(glob.glob(f"{src}/skills/*/SKILL.md")):
        if SKIPFILE.search(path):
            continue
        text = open(path, errors="ignore").read()
        if len(text) > 200000:
            continue
        folder = os.path.basename(os.path.dirname(path))
        slug = re.sub(r"[^a-z0-9]+", "-", folder.lower()).strip("-")[:80]
        fm = frontmatter(text)
        os.makedirs(libdir, exist_ok=True)
        rel = f"skills/lib/{key}/{slug}.md"
        with open(os.path.join(ROOT, rel), "w") as fh:
            fh.write(text)
        first = next((x.strip("# ").strip() for x in text.split("\n")
                      if x.strip() and not x.startswith("---") and ":" not in x[:20]), "")
        out.append({
            "id": f"lib-{key}-{slug}",
            "name": fm.get("name") or folder.replace("-", " ").title(),
            "kind": "skill", "category": label,
            "summary": fm.get("description") or first[:200] or f"Skill from {repo}",
            "source": repo.split("/")[0],
            "repository": f"https://github.com/{repo}/blob/HEAD/" + os.path.relpath(path, src),
            "risk": "review-required", "lib": rel, "licence": lic, "updated": updated})
    return out


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return 1
    clones, repos = sys.argv[1], sys.argv[2:]

    aw = json.load(open(os.path.join(SKILLS, "awesome.json")))
    lib = json.load(open(os.path.join(SKILLS, "lib-index.json")))
    before_lists, before_links = len(aw["lists"]), len(aw["items"])
    before_skills = len(lib["items"])

    next_id = 1 + max((int(m.group(1)) for m in
                       (re.match(r"aw(\d+)$", i["id"]) for i in aw["items"]) if m), default=-1)

    for repo in repos:
        key = repo.replace("/", "_", 1)
        src = os.path.join(clones, key)
        if not os.path.isdir(src):
            print(f"  SKIP {repo}: not cloned at {src}")
            continue
        if repo in aw["lists"]:
            print(f"  SKIP {repo}: already indexed")
            continue
        lic = licence_of(src)
        updated = subprocess.run(["git", "-C", src, "log", "-1", "--format=%ad", "--date=short"],
                                 capture_output=True, text=True).stdout.strip()
        label = (re.sub(r"(?i)^awesome[- _]?", "", repo.split("/")[1])
                 .replace("-", " ").replace("_", " ").strip().title()) or repo

        links = harvest_links(src, repo, label, lic, next_id)
        next_id += len(links)
        skills = harvest_skills(src, key, repo, label, lic, updated)

        aw["items"].extend(links)
        lib["items"].extend(skills)
        aw["lists"][repo] = {"label": label, "links": len(links),
                             "licence": lic, "updated": updated}
        note = "descriptions kept" if reuse_ok(lic) else "name and link only (licence forbids reuse)"
        print(f"  ADD  {repo:46} [{lic}] {len(links):5} links, {len(skills)} skills — {note}")

    # Append-only: never write a result that lost anything.
    assert len(aw["lists"]) >= before_lists, "lists went backwards"
    assert len(aw["items"]) >= before_links, "links went backwards"
    assert len(lib["items"]) >= before_skills, "skills went backwards"
    ids = [i["id"] for i in aw["items"]]
    assert len(set(ids)) == len(ids), "duplicate link ids"
    sids = [i["id"] for i in lib["items"]]
    assert len(set(sids)) == len(sids), "duplicate skill ids"

    aw["note"] = (f"Links from {len(aw['lists'])} lists Karan chose. Descriptions are kept only "
                  "where the list's licence allows reuse; otherwise just the name and link.")
    json.dump(aw, open(os.path.join(SKILLS, "awesome.json"), "w"), separators=(",", ":"))
    json.dump(lib, open(os.path.join(SKILLS, "lib-index.json"), "w"), separators=(",", ":"))

    print(f"\nlists  {before_lists} -> {len(aw['lists'])}")
    print(f"links  {before_links} -> {len(aw['items'])}")
    print(f"skills {before_skills} -> {len(lib['items'])}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
