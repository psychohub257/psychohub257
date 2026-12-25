#!/usr/bin/env python3
"""
PSYCHO HUB — Ajoute des coordonnées GPS INDICATIVES (au Burundi) aux structures d'exemple.

Chaque structure reçoit {"lat": ..., "lng": ...} : le centre approximatif de sa commune
+ un léger décalage aléatoire reproductible (±0,02°, soit ~2 km) pour que les points
ne se superposent pas. Ce sont des coordonnées D'EXEMPLE, à remplacer par les vraies
(clic droit sur Google Maps → copier les coordonnées) dans assets/js/data/structures.js,
champ "coordonnees": { "lat": -3.4271, "lng": 29.9246 }.

Usage : python3 tools/add_coordonnees.py   (sans danger si relancé : écrase les coordonnées d'exemple)
"""
import json, re, zlib, pathlib

CENTRES = {  # commune : (latitude, longitude) approximatives
 "Butaganzwa": (-2.95, 30.30), "Butihinda": (-2.85, 30.15), "Cankuzo": (-3.22, 30.55), "Gisagara": (-3.35, 30.45),
 "Gisuru": (-3.40, 30.35), "Muyinga": (-2.85, 30.34), "Ruyigi": (-3.48, 30.25),
 "Bubanza": (-3.08, 29.39), "Bukinanyana": (-2.90, 29.35), "Cibitoke": (-2.89, 29.12), "Isare": (-3.35, 29.50),
 "Mpanda": (-3.15, 29.40), "Mugere": (-3.40, 29.45), "Mugina": (-3.20, 29.30), "Muhuta": (-3.55, 29.45),
 "Mukaza": (-3.38, 29.36), "Ntahangwa": (-3.33, 29.37), "Rwibaga": (-3.00, 29.20),
 "Bururi": (-3.95, 29.62), "Makamba": (-4.13, 29.80), "Matana": (-3.80, 29.80), "Musongati": (-3.90, 30.00),
 "Nyanza": (-4.35, 29.60), "Rumonge": (-3.97, 29.44), "Rutana": (-3.93, 29.99),
 "Busoni": (-2.62, 30.05), "Kayanza": (-2.92, 29.63), "Kiremba": (-2.75, 29.85), "Kirundo": (-2.58, 30.10),
 "Matongo": (-2.97, 29.70), "Muhanga": (-2.95, 29.50), "Ngozi": (-2.91, 29.83), "Tangara": (-2.80, 29.90),
 "Bugendana": (-3.30, 29.85), "Gishubi": (-3.55, 29.95), "Gitega": (-3.43, 29.92), "Karusi": (-3.10, 30.17),
 "Kiganda": (-3.10, 29.65), "Muramvya": (-3.27, 29.60), "Mwaro": (-3.52, 29.70), "Nyabihanga": (-3.40, 29.75),
 "Shombo": (-3.20, 29.95),
}
CENTRE_BURUNDI = (-3.38, 29.90)
p = pathlib.Path(__file__).resolve().parent.parent / "assets/js/data/structures.js"
src = p.read_text(encoding="utf8")
i = src.index("const PSYCHOHUB_STRUCTURES = ") + len("const PSYCHOHUB_STRUCTURES = ")
data = json.loads(src[i:].rstrip().rstrip(";"))
for s in data:
    la, lo = CENTRES.get(s["commune"], CENTRE_BURUNDI)
    h = zlib.crc32(s["id"].encode())
    dx = ((h & 0xFFFF) / 0xFFFF - 0.5) * 0.04
    dy = (((h >> 16) & 0xFFFF) / 0xFFFF - 0.5) * 0.04
    s["coordonnees"] = {"lat": round(max(-4.4, min(-2.4, la + dy)), 5), "lng": round(max(29.05, min(30.8, lo + dx)), 5)}
head = src[:src.index("const PSYCHOHUB_STRUCTURES")]
head = head.replace("// Pour personnaliser", "// COORDONNÉES : champ \"coordonnees\" {lat, lng} de chaque structure = valeurs D'EXEMPLE (voir tools/add_coordonnees.py) à remplacer.\n// Pour personnaliser")
p.write_text(head + "const PSYCHOHUB_STRUCTURES = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n", encoding="utf8")
print(len(data), "structures géolocalisées ; communes sans centre connu :", sorted({s['commune'] for s in data if s['commune'] not in CENTRES}))
