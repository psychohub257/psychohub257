#!/usr/bin/env python3
"""
PSYCHO HUB — Ajoute un site web D'EXEMPLE (domaine réservé « .test », jamais joignable) à chaque
structure de démonstration. Pour une vraie structure, remplacez-le dans assets/js/data/structures.js,
champ "site_web" (ex. "https://www.ma-structure.bi") ; laissez null pour ne rien afficher.
Usage : python3 tools/add_site_web.py
"""
import json, re, unicodedata, pathlib
p = pathlib.Path(__file__).resolve().parent.parent / "assets/js/data/structures.js"
src = p.read_text(encoding="utf8")
k = "const PSYCHOHUB_STRUCTURES = "
i = src.index(k)
data = json.loads(src[i + len(k):].rstrip().rstrip(";"))
def slug(t):
    t = unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode().lower()
    t = re.sub(r"[^a-z0-9]+", "-", t).strip("-")
    return t if len(t) <= 28 else t[:28].rsplit("-", 1)[0]  # coupe proprement entre deux mots
for s in data:
    if s.get("fictif"):
        s["site_web"] = f"https://www.exemple-{slug(s['nom'])}.test"
p.write_text(src[:i] + k + json.dumps(data, ensure_ascii=False, indent=2) + ";\n", encoding="utf8")
print(sum(1 for s in data if s.get("site_web")), "sites web ajoutés")
