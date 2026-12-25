#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PSYCHO HUB — Génère des illustrations vectorielles (SVG) de substitution :

  1. Une illustration par contenu de la page Services (articles, podcasts/
     vidéos, conférences, ateliers, événements) → assets/img/services/<id>.svg
  2. Une illustration par actualité → assets/img/actualites/<id>.svg
  3. Un avatar de profil par structure de l'annuaire (420 profils) →
     assets/img/structures/<id>.png (image PNG, rastérisée depuis un modèle
     SVG interne via l'outil "rsvg-convert" — voir generer_avatars_structures())

Ce sont des MODÈLES (placeholders) : des compositions géométriques simples,
aux couleurs de la charte du site, PAS des photographies. Ils tiennent lieu
de visuels tant que de vraies photos (dont vous détenez les droits) n'ont
pas été ajoutées. Voir docs/A-PERSONNALISER.md pour savoir comment les
remplacer (il suffit de remplacer le fichier .svg par une image de même nom,
ou de changer le chemin indiqué dans les données).

Déterministe (aucun hasard non reproductible) : relancer ce script régénère
exactement les mêmes fichiers tant que les données sources ne changent pas.

Usage : python3 tools/generate_illustrations.py
"""

import json
import os
import re
import shutil
import subprocess
import sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOSSIER_SERVICES = os.path.join(RACINE, "assets", "img", "services")
DOSSIER_STRUCTURES = os.path.join(RACINE, "assets", "img", "structures")
DOSSIER_ACTUALITES = os.path.join(RACINE, "assets", "img", "actualites")

# Couleurs reprises telles quelles de assets/css/variables.css : un fichier
# SVG externe (chargé via <img>) ne peut pas lire les variables CSS de la
# page qui l'affiche, elles sont donc recopiées ici en dur.
VERT = "#009B78"
VERT_FONCE = "#00765C"
ORANGE = "#F5A623"
ORANGE_FONCE = "#D98C0E"
ENCRE = "#152422"

PALETTE_AVATAR = [VERT, ORANGE, VERT_FONCE, ORANGE_FONCE, "#1C6E8C"]


def hash_string(s):
    """Reproduit exactement phHashString() de assets/js/utils.js : même
    formule (h = (h << 5) - h + code, ramené sur 32 bits signés à chaque
    étape) pour que les couleurs générées ici correspondent à celles
    calculées en JS si jamais les deux se retrouvent affichés ensemble."""
    h = 0
    for ch in s:
        h = (h << 5) - h + ord(ch)
        h &= 0xFFFFFFFF
        if h & 0x80000000:
            h -= 0x100000000
    return abs(h)


def initiales(nom):
    """Reproduit phInitiales() de assets/js/utils.js."""
    sans_prefixe = re.sub(
        r"^(Centre|Association|Organisation|Service|Cabinet)\s+(d'|de\s+)?",
        "", nom, flags=re.IGNORECASE
    ).strip()
    mots = sans_prefixe.split()
    lettres = "".join(m[0].upper() for m in mots[:2])
    return lettres or nom[0].upper()


def assombrir(hex_color, facteur=0.74):
    hex_color = hex_color.lstrip("#")
    r, g, b = int(hex_color[0:2], 16), int(hex_color[2:4], 16), int(hex_color[4:6], 16)
    r, g, b = (max(0, int(c * facteur)) for c in (r, g, b))
    return "#{:02X}{:02X}{:02X}".format(r, g, b)


def eclaircir(hex_color, facteur=0.35):
    hex_color = hex_color.lstrip("#")
    r, g, b = int(hex_color[0:2], 16), int(hex_color[2:4], 16), int(hex_color[4:6], 16)
    r, g, b = (min(255, int(c + (255 - c) * facteur)) for c in (r, g, b))
    return "#{:02X}{:02X}{:02X}".format(r, g, b)


def cercles_decoratifs(seed, largeur, hauteur, n=4):
    """Quelques cercles translucides en fond, positions/tailles déterministes
    (dépendantes de seed) pour que chaque visuel d'une même catégorie varie
    légèrement sans être aléatoire d'un lancement à l'autre du script."""
    elements = []
    for i in range(n):
        h = hash_string("{}-cercle-{}".format(seed, i))
        cx = (h % largeur)
        cy = ((h // 7) % hauteur)
        r = 18 + (h % 46)
        op = 0.06 + ((h % 10) / 100)
        elements.append(
            '<circle cx="{}" cy="{}" r="{}" fill="#ffffff" fill-opacity="{:.2f}"/>'.format(cx, cy, r, op)
        )
    return "\n    ".join(elements)


# ---------------------------------------------------------------------------
# Illustrations des contenus "Services" (une par catégorie de pictogramme)
# ---------------------------------------------------------------------------

def icone_article():
    return """
    <g transform="translate(200,125)">
      <rect x="-48" y="-62" width="96" height="124" rx="10" fill="#ffffff" fill-opacity="0.95"/>
      <path d="M 24 -62 L 48 -38 L 24 -38 Z" fill="#ffffff" fill-opacity="0.55"/>
      <rect x="-32" y="-34" width="64" height="8" rx="4" fill="{vert}"/>
      <rect x="-32" y="-14" width="64" height="6" rx="3" fill="{vertfonce}" fill-opacity="0.55"/>
      <rect x="-32" y="0" width="64" height="6" rx="3" fill="{vertfonce}" fill-opacity="0.55"/>
      <rect x="-32" y="14" width="40" height="6" rx="3" fill="{vertfonce}" fill-opacity="0.55"/>
      <rect x="-32" y="34" width="64" height="16" rx="8" fill="{orange}"/>
    </g>""".format(vert=VERT, vertfonce=VERT_FONCE, orange=ORANGE)


def icone_podcast():
    return """
    <g transform="translate(200,125)">
      <rect x="-20" y="-55" width="40" height="70" rx="20" fill="#ffffff" fill-opacity="0.95"/>
      <path d="M -36 -5 a 36 36 0 0 0 72 0" stroke="#ffffff" stroke-width="7" fill="none" stroke-linecap="round" stroke-opacity="0.9"/>
      <rect x="-4" y="30" width="8" height="18" fill="#ffffff" fill-opacity="0.9"/>
      <rect x="-22" y="48" width="44" height="8" rx="4" fill="#ffffff" fill-opacity="0.9"/>
      <path d="M -70 -5 q 10 -30 10 0 q 0 30 -10 0" fill="#ffffff" fill-opacity="0.4"/>
      <path d="M 70 -5 q -10 -30 -10 0 q 0 30 10 0" fill="#ffffff" fill-opacity="0.4"/>
    </g>"""


def icone_video():
    return """
    <g transform="translate(200,125)">
      <rect x="-70" y="-45" width="140" height="90" rx="14" fill="#ffffff" fill-opacity="0.95"/>
      <path d="M -14 -22 L 28 0 L -14 22 Z" fill="{vertfonce}"/>
      <circle cx="-54" cy="-30" r="5" fill="{orange}"/>
      <circle cx="54" cy="30" r="5" fill="{orange}"/>
    </g>""".format(vertfonce=VERT_FONCE, orange=ORANGE)


def icone_conference():
    return """
    <g transform="translate(200,125)">
      <rect x="-14" y="-10" width="28" height="60" fill="#ffffff" fill-opacity="0.95"/>
      <path d="M -34 -10 L 34 -10 L 22 -40 L -22 -40 Z" fill="#ffffff" fill-opacity="0.95"/>
      <circle cx="-56" cy="38" r="10" fill="#ffffff" fill-opacity="0.55"/>
      <circle cx="-30" cy="46" r="10" fill="#ffffff" fill-opacity="0.7"/>
      <circle cx="0" cy="50" r="10" fill="#ffffff" fill-opacity="0.85"/>
      <circle cx="30" cy="46" r="10" fill="#ffffff" fill-opacity="0.7"/>
      <circle cx="56" cy="38" r="10" fill="#ffffff" fill-opacity="0.55"/>
    </g>"""


def icone_atelier():
    return """
    <g transform="translate(200,125)">
      <path d="M -50 -10 h 30 a 14 14 0 0 1 0 28 h 30 v 30 h -60 z" fill="#ffffff" fill-opacity="0.95"/>
      <path d="M 50 10 h -30 a 14 14 0 0 0 0 -28 h -30 v -30 h 60 z" fill="#ffffff" fill-opacity="0.65" transform="translate(0,-2)"/>
    </g>"""


def icone_evenement():
    return """
    <g transform="translate(200,125)">
      <rect x="-55" y="-45" width="110" height="95" rx="12" fill="#ffffff" fill-opacity="0.95"/>
      <rect x="-55" y="-45" width="110" height="26" rx="12" fill="{vertfonce}"/>
      <rect x="-35" y="-55" width="10" height="24" rx="5" fill="{orange}"/>
      <rect x="25" y="-55" width="10" height="24" rx="5" fill="{orange}"/>
      <circle cx="-25" cy="5" r="7" fill="{vert}" fill-opacity="0.5"/>
      <circle cx="0" cy="5" r="7" fill="{orange}"/>
      <circle cx="25" cy="5" r="7" fill="{vert}" fill-opacity="0.5"/>
      <circle cx="-25" cy="28" r="7" fill="{orange}" fill-opacity="0.5"/>
      <circle cx="0" cy="28" r="7" fill="{vert}" fill-opacity="0.5"/>
      <circle cx="25" cy="28" r="7" fill="{orange}" fill-opacity="0.5"/>
    </g>""".format(vert=VERT, vertfonce=VERT_FONCE, orange=ORANGE)


ICONES = {
    "article": icone_article,
    "podcast": icone_podcast,
    "video": icone_video,
    "conference": icone_conference,
    "atelier": icone_atelier,
    "evenement": icone_evenement,
}

GRADIENTS = {
    "article": (VERT, VERT_FONCE),
    "podcast": (VERT, VERT_FONCE),
    "video": (ORANGE, ORANGE_FONCE),
    "conference": (ORANGE, ORANGE_FONCE),
    "atelier": (VERT_FONCE, ENCRE),
    "evenement": (VERT, ORANGE),
}


def svg_illustration_service(item_id, categorie):
    c1, c2 = GRADIENTS[categorie]
    icone = ICONES[categorie]()
    decor = cercles_decoratifs(item_id, 400, 250, n=5)
    return """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 250" role="img" aria-label="Illustration modèle">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{c1}"/>
      <stop offset="1" stop-color="{c2}"/>
    </linearGradient>
  </defs>
  <rect width="400" height="250" fill="url(#g)"/>
  <g>
    {decor}
  </g>
  {icone}
</svg>
""".format(c1=c1, c2=c2, decor=decor, icone=icone)


def generer_illustrations_services():
    os.makedirs(DOSSIER_SERVICES, exist_ok=True)
    chemin_data = os.path.join(RACINE, "assets", "js", "data", "services-data.js")
    with open(chemin_data, "r", encoding="utf-8") as f:
        contenu = f.read()

    # Catégorie de chaque item d'après le tableau JS qui le contient (le
    # champ "type" ne distingue que podcast/vidéo à l'intérieur d'un même
    # tableau ; les autres tableaux correspondent chacun à une seule
    # catégorie d'illustration).
    blocs = {
        "PSYCHOHUB_ARTICLES": "article",
        "PSYCHOHUB_CONFERENCES": "conference",
        "PSYCHOHUB_ATELIERS": "atelier",
        "PSYCHOHUB_EVENEMENTS": "evenement",
    }

    total = 0
    ids_et_categories = []

    for nom_tableau, categorie in blocs.items():
        m = re.search(r"const " + nom_tableau + r"\s*=\s*\[(.*?)\n\];", contenu, re.S)
        if not m:
            continue
        for item_id in re.findall(r'id:\s*"([^"]+)"', m.group(1)):
            ids_et_categories.append((item_id, categorie))

    # Podcasts / vidéos : catégorie dépend du champ "type" de chaque objet.
    m = re.search(r"const PSYCHOHUB_PODCASTS\s*=\s*\[(.*?)\n\];", contenu, re.S)
    if m:
        for ligne in re.findall(r"\{[^}]*\}", m.group(1)):
            id_m = re.search(r'id:\s*"([^"]+)"', ligne)
            type_m = re.search(r'type:\s*"([^"]+)"', ligne)
            if id_m and type_m:
                ids_et_categories.append((id_m.group(1), type_m.group(1)))

    for item_id, categorie in ids_et_categories:
        svg = svg_illustration_service(item_id, categorie)
        chemin = os.path.join(DOSSIER_SERVICES, "{}.svg".format(item_id))
        with open(chemin, "w", encoding="utf-8") as f:
            f.write(svg)
        total += 1

    print("Illustrations services générées :", total, "→", DOSSIER_SERVICES)
    return ids_et_categories


# ---------------------------------------------------------------------------
# Illustrations des actualités (une par publication)
# ---------------------------------------------------------------------------

def generer_illustrations_actualites():
    os.makedirs(DOSSIER_ACTUALITES, exist_ok=True)
    chemin_data = os.path.join(RACINE, "assets", "js", "data", "actualites.js")
    with open(chemin_data, "r", encoding="utf-8") as f:
        contenu = f.read()
    donnees = json.loads(contenu[contenu.index("["):contenu.rindex("]") + 1])

    total = 0
    for a in donnees:
        # La catégorie "Événement" reprend le pictogramme calendrier dédié ;
        # toutes les autres catégories d'actualités (Sensibilisation,
        # Recherche, Communauté, Santé mentale) partagent le pictogramme
        # "article" (page de texte), qui convient à toute publication écrite.
        categorie = "evenement" if a.get("categorie") == "Événement" else "article"
        svg = svg_illustration_service(a["id"], categorie)
        chemin = os.path.join(DOSSIER_ACTUALITES, "{}.svg".format(a["id"]))
        with open(chemin, "w", encoding="utf-8") as f:
            f.write(svg)
        total += 1

    print("Illustrations actualités générées :", total, "→", DOSSIER_ACTUALITES)


# ---------------------------------------------------------------------------
# Avatars de profil des structures de l'annuaire (420)
# ---------------------------------------------------------------------------

def svg_avatar_structure(struct_id, nom):
    base = PALETTE_AVATAR[hash_string(struct_id) % len(PALETTE_AVATAR)]
    c1 = eclaircir(base, 0.12)
    c2 = assombrir(base, 0.72)
    lettres = initiales(nom)
    # Anneau décoratif + petits points, position légèrement variable selon
    # l'identifiant pour que les 420 avatars ne soient pas rigoureusement
    # identiques au-delà de la couleur et des initiales.
    h = hash_string(struct_id + "-anneau")
    angle = h % 360
    taille_police = 62 if len(lettres) <= 2 else 46
    return """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-label="Photo de profil (exemple) de {nom_echappe}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{c1}"/>
      <stop offset="1" stop-color="{c2}"/>
    </linearGradient>
  </defs>
  <rect width="160" height="160" rx="28" fill="url(#g)"/>
  <circle cx="80" cy="80" r="70" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="2"
    transform="rotate({angle} 80 80)" stroke-dasharray="4 10"/>
  <circle cx="80" cy="80" r="52" fill="#ffffff" fill-opacity="0.12"/>
  <text x="80" y="80" dy="0.34em" font-family="'Poppins','Segoe UI',Arial,sans-serif" font-size="{taille}"
    font-weight="700" fill="#ffffff" text-anchor="middle">{lettres}</text>
</svg>
""".format(
        nom_echappe=nom.replace("&", "et").replace("<", "").replace(">", "").replace('"', "'"),
        c1=c1, c2=c2, angle=angle, taille=taille_police, lettres=lettres,
    )


def svg_vers_png(svg, taille_px=320):
    """Rastérise une chaîne SVG en PNG (octets) via l'utilitaire en ligne de
    commande "rsvg-convert" (librsvg), déjà requis par ce projet, puis
    compresse le résultat (palette réduite + dithering, via Pillow si
    disponible) : un dégradé à 2 couleurs + texte n'a besoin que de quelques
    dizaines de teintes, ce qui divise le poids du fichier par 3 environ sans
    différence visible. Les avatars de structures sont livrés en PNG (voir A4
    / docs/A-PERSONNALISER.md) ; rsvg-convert doit donc être installé pour
    régénérer ces fichiers — les autres illustrations (services, actualités)
    restent en SVG et n'en ont pas besoin."""
    if shutil.which("rsvg-convert") is None:
        raise RuntimeError(
            "rsvg-convert est introuvable. Installez librsvg2-bin (Debian/Ubuntu : "
            "apt-get install librsvg2-bin) ou l'équivalent de votre système pour "
            "régénérer les avatars PNG des structures."
        )
    resultat = subprocess.run(
        ["rsvg-convert", "--width", str(taille_px), "--height", str(taille_px), "--format", "png"],
        input=svg.encode("utf-8"), stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True,
    )
    brut = resultat.stdout
    try:
        import io
        from PIL import Image
        image = Image.open(io.BytesIO(brut))
        palette = image.convert("RGB").quantize(colors=64, method=Image.MEDIANCUT, dither=Image.FLOYDSTEINBERG)
        tampon = io.BytesIO()
        palette.save(tampon, format="PNG", optimize=True)
        return tampon.getvalue()
    except ImportError:
        # Pillow absent : le PNG de rsvg-convert (non compressé davantage)
        # reste parfaitement valide, simplement un peu plus volumineux.
        return brut


def generer_avatars_structures():
    os.makedirs(DOSSIER_STRUCTURES, exist_ok=True)
    chemin_data = os.path.join(RACINE, "assets", "js", "data", "structures.js")
    with open(chemin_data, "r", encoding="utf-8") as f:
        contenu = f.read()
    donnees = json.loads(contenu[contenu.index("["):contenu.rindex("]") + 1])

    for s in donnees:
        svg = svg_avatar_structure(s["id"], s["nom"])
        png = svg_vers_png(svg)
        chemin = os.path.join(DOSSIER_STRUCTURES, "{}.png".format(s["id"]))
        with open(chemin, "wb") as f:
            f.write(png)
        # Nettoyage d'un éventuel ancien fichier .svg du même profil (anciennes
        # générations de ce script, avant le passage au format PNG).
        ancien_svg = os.path.join(DOSSIER_STRUCTURES, "{}.svg".format(s["id"]))
        if os.path.exists(ancien_svg):
            os.remove(ancien_svg)

    print("Avatars de structures générés (PNG) :", len(donnees), "→", DOSSIER_STRUCTURES)


if __name__ == "__main__":
    generer_illustrations_services()
    generer_illustrations_actualites()
    try:
        generer_avatars_structures()
    except RuntimeError as erreur:
        print("ATTENTION :", erreur, file=sys.stderr)
        print("(les illustrations services/actualités ci-dessus ont bien été générées)", file=sys.stderr)
        sys.exit(1)
