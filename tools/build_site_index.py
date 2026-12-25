#!/usr/bin/env python3
"""
PSYCHO HUB — Index des pages statiques pour l'assistant.

Les données dynamiques (FAQ, actualités, services, annuaire) sont déjà lues directement
par assistant.js. Ce script extrait en plus le texte des pages HTML rédigées à la main
(À propos, Mentions, Confidentialité, Services, Contact, Annuaire, Accueil…) afin que
l'assistant puisse retrouver ces informations, avec le lien exact de la page et de l'ancre.
Génère assets/js/data/site-index.js. À relancer après toute modification de ces pages.
Usage : python3 tools/build_site_index.py   (nécessite beautifulsoup4)
"""
import json, os, re
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ["index.html", "pages/a-propos.html", "pages/services.html", "pages/annuaire.html",
         "pages/actualites.html", "pages/evenements.html", "pages/faq.html", "pages/contact.html",
         "pages/mentions.html", "pages/confidentialite.html"]

def propre(t):
    return re.sub(r"\s+", " ", t or "").strip()

sections, pages = [], []
for rel in PAGES:
    chemin = os.path.join(ROOT, rel)
    if not os.path.exists(chemin):
        continue
    soup = BeautifulSoup(open(chemin, encoding="utf8"), "html.parser")
    for t in soup(["script", "style", "noscript", "form", "select", "option", "button"]):
        t.decompose()
    titre_page = propre(soup.title.get_text()) if soup.title else rel
    titre_page = re.sub(r"\s+—\s+PSYCHO HUB$", "", titre_page)
    desc = (soup.find("meta", attrs={"name": "description"}) or {}).get("content", "")
    fichier = os.path.basename(rel)
    pages.append({"fichier": fichier, "racine": rel == "index.html", "titre": titre_page, "description": propre(desc)})
    main = soup.find("main") or soup.body
    courant = None
    def ancre(el):
        if el.get("id") and not el["id"].endswith("-titre"):
            return el["id"]
        p = el.find_parent(attrs={"id": True})
        while p is not None and p["id"].endswith("-titre"):
            p = p.find_parent(attrs={"id": True})
        return p["id"] if p is not None and not p["id"].startswith("ph-") else ""
    for el in main.find_all(["h1", "h2", "h3", "p", "li"]):
        if el.name in ("h1", "h2", "h3"):
            if courant and courant["texte"]:
                sections.append(courant)
            courant = {"page": fichier, "racine": rel == "index.html", "pageTitre": titre_page,
                       "titre": propre(el.get_text(" ")), "ancre": ancre(el), "texte": ""}
        else:
            if courant is None:
                courant = {"page": fichier, "racine": rel == "index.html", "pageTitre": titre_page,
                           "titre": titre_page, "ancre": ancre(el), "texte": ""}
            t = propre(el.get_text(" "))
            if t and t not in courant["texte"]:
                courant["texte"] += (" " if courant["texte"] else "") + t
    if courant and courant["texte"]:
        sections.append(courant)

sections = [s for s in sections if len(s["texte"]) >= 25]
with open(os.path.join(ROOT, "assets", "js", "data", "site-index.js"), "w", encoding="utf8") as f:
    f.write("// Fichier généré par tools/build_site_index.py — ne pas modifier à la main.\n")
    f.write("const PSYCHOHUB_SITE_PAGES = " + json.dumps(pages, ensure_ascii=False, separators=(",", ":")) + ";\n")
    f.write("const PSYCHOHUB_SITE_INDEX = " + json.dumps(sections, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(pages), "pages,", len(sections), "sections indexées")
for s in sections:
    print(f"  {s['page']}#{s['ancre']} | {s['titre'][:50]} | {len(s['texte'])} car.")
