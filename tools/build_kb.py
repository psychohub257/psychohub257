#!/usr/bin/env python3
"""
PSYCHO HUB — Compilation de la base de connaissances de l'assistant.

Lit les fichiers sources tools/kb/*.txt et produit assets/js/data/assistant-kb.js.

Format d'une ligne :  Terme | synonyme1; synonyme2 | Définition courte. [| signes; séparés; par; point-virgule]
Une ligne « # Catégorie > Sous-catégorie » ouvre une nouvelle catégorie.
Le fichier tools/kb/conseils.txt (« Terme | conseil court ») ajoute un repère pratique à un concept.

Contrôles automatiques : doublons exacts, synonymes en collision avec un autre concept
(ils sont retirés du concept le plus récent), quasi-doublons (rapport imprimé pour relecture).
Usage : python3 tools/build_kb.py
"""
import glob, json, os, re, sys, unicodedata, itertools

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "kb")
OUT = os.path.join(ROOT, "assets", "js", "data", "assistant-kb.js")

def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"[’'`‐‑‒–—\-]", " ", s)
    s = re.sub(r"[^a-z0-9 ]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()

cats, items, conseils = [], [], {}
for path in sorted(glob.glob(os.path.join(SRC, "*.txt"))):
    if os.path.basename(path).startswith("fusions"):
        continue
    cat = None
    is_conseil = os.path.basename(path).startswith("conseils")
    for n, ligne in enumerate(open(path, encoding="utf8"), 1):
        ligne = ligne.rstrip("\n")
        if not ligne.strip():
            continue
        if ligne.startswith("#"):
            cat = ligne.lstrip("# ").strip()
            if cat not in cats:
                cats.append(cat)
            continue
        parts = [p.strip() for p in ligne.split(" | ")]
        if is_conseil:
            if len(parts) != 2:
                sys.exit(f"{path}:{n}: format conseil invalide")
            conseils[norm(parts[0])] = parts[1]
            continue
        if len(parts) < 3:
            sys.exit(f"{path}:{n}: au moins 3 champs attendus : {ligne[:60]}")
        terme, syn, definition = parts[0], parts[1], parts[2]
        signes = parts[3] if len(parts) > 3 else ""
        if cat is None:
            sys.exit(f"{path}:{n}: ligne avant toute catégorie")
        items.append({
            "cat": cats.index(cat), "terme": terme,
            "syn": [s.strip() for s in syn.split(";") if s.strip()],
            "def": definition, "signes": signes, "conseil": "",
        })

# --- fusions explicites (quasi-doublons) -------------------------------------
fusions = []
fp = os.path.join(SRC, "fusions.txt")
if os.path.exists(fp):
    for ligne in open(fp, encoding="utf8"):
        if ligne.startswith("#") or ">" not in ligne:
            continue
        a, b = [x.strip() for x in ligne.split(">", 1)]
        fusions.append((norm(a), norm(b)))
par_terme = {norm(it["terme"]): it for it in items}
fusionnes = set()
for a, b in fusions:
    src, dst = par_terme.get(a), par_terme.get(b)
    if src is None or dst is None:
        print("FUSION ignorée (terme introuvable) :", a, ">", b)
        continue
    if src is dst or id(src) in fusionnes:
        continue
    dst["syn"] += [src["terme"]] + src["syn"]
    if not dst["signes"] and src["signes"]:
        dst["signes"] = src["signes"]
    fusionnes.add(id(src))
items = [it for it in items if id(it) not in fusionnes]
print(f"{len(fusionnes)} quasi-doublons fusionnés")

# --- dédoublonnage ---------------------------------------------------------
vus_termes, final, logs = {}, [], []
for it in items:
    k = norm(it["terme"])
    if k in vus_termes:
        logs.append(f"DOUBLON terme ignoré : {it['terme']}")
        continue
    vus_termes[k] = it
    final.append(it)

index = {}  # forme normalisée -> concept propriétaire
for it in final:
    index[norm(it["terme"])] = it
retraits = 0
for it in final:
    propres = []
    for s in it["syn"]:
        k = norm(s)
        if not k or k == norm(it["terme"]):
            continue
        prop = index.get(k)
        if prop is not None and prop is not it:
            retraits += 1
            logs.append(f"synonyme « {s} » de « {it['terme']} » déjà pris par « {prop['terme']} » : retiré")
            continue
        index[k] = it
        propres.append(s)
    it["syn"] = propres

# --- conseils --------------------------------------------------------------
for k, texte in conseils.items():
    it = vus_termes.get(k)
    if it is None:
        # accepte aussi un synonyme
        it = index.get(k)
    if it is None:
        logs.append(f"conseil sans concept : {k}")
        continue
    it["conseil"] = texte

# --- quasi-doublons (relecture) -------------------------------------------
quasi = []
tok = [(it, set(norm(it["terme"]).split()) - {"de", "du", "des", "la", "le", "les", "d", "l", "et", "en", "a", "au", "aux", "un", "une"}) for it in final]
for (a, ta), (b, tb) in itertools.combinations(tok, 2):
    if ta and tb and ta == tb:
        quasi.append((a["terme"], b["terme"]))

data = {
    "version": "1.0",
    "cats": cats,
    "items": [[it["cat"], it["terme"], it["syn"], it["def"], it["signes"], it["conseil"]] for it in final],
}
with open(OUT, "w", encoding="utf8") as f:
    f.write("// Fichier généré par tools/build_kb.py à partir de tools/kb/*.txt — ne pas modifier à la main.\n")
    f.write("// Chaque concept : [catégorie, terme, synonymes[], définition courte, signes principaux, repère pratique]\n")
    f.write("const PSYCHOHUB_KB = ")
    json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    f.write(";\n")

nb_syn = sum(len(it["syn"]) for it in final)
print(f"{len(items)} lignes lues -> {len(final)} concepts uniques, {nb_syn} synonymes, {len(cats)} catégories")
print(f"{retraits} synonymes en collision retirés ; {sum(1 for it in final if it['signes'])} avec signes ; {sum(1 for it in final if it['conseil'])} avec repère")
print("quasi-doublons (mêmes mots) :", quasi or "aucun")
for l in logs[:60]:
    print(" -", l)
print(f"taille : {os.path.getsize(OUT)//1024} Ko")
