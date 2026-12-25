#!/usr/bin/env python3
"""
PSYCHO HUB — Régénération du manifeste de fichiers de l'administration.

Écrit admin/data/file-manifest.json : la liste de tous les fichiers du projet.
Il sert à l'export ZIP complet et à la détection des images orphelines (Médiathèque).
À relancer après avoir ajouté, supprimé ou renommé des fichiers en dehors de l'admin.

Usage (depuis n'importe où) :  python3 tools/build_manifest.py
"""
import json, os, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "admin", "data", "file-manifest.json")
NOTE = ("Liste de tous les fichiers du projet PSYCHO HUB (racine = dossier contenant index.html). "
        "Utilisée par l'administration pour : (1) l'export du site complet en .zip, "
        "(2) la détection des images orphelines dans la Médiathèque. "
        "Régénérée par tools/build_manifest.py — ne pas éditer à la main.")

fichiers = []
for dp, dn, fn in os.walk(ROOT):
    dn[:] = [d for d in dn if d not in (".git", "node_modules", "__pycache__")]
    for f in fn:
        if f in (".DS_Store", "Thumbs.db") or f.endswith(".pyc"):
            continue
        fichiers.append(os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, "/"))
fichiers.sort()

os.makedirs(os.path.dirname(OUT), exist_ok=True)
data = {
    "generatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z"),
    "note": NOTE,
    "count": len(fichiers),
    "files": fichiers,
}
with open(OUT, "w", encoding="utf8") as fh:
    json.dump(data, fh, ensure_ascii=False, indent=2)
    fh.write("\n")
print(f"{len(fichiers)} fichiers listés -> {os.path.relpath(OUT, ROOT)}")
