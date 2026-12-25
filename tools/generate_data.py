#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Générateur des données de démonstration pour PSYCHO HUB.

Ce script produit les fichiers JS (pas de JSON chargé en fetch, afin que le
site fonctionne en ouverture directe du fichier index.html, protocole
file://, sans serveur) :
  - assets/js/data/communes.js      → référentiel provinces/communes (officiel, tel que fourni)
  - assets/js/data/structures.js    → 420 profils fictifs (10 par commune) pour l'annuaire
  - assets/js/data/actualites.js    → 10 actualités fictives
  - assets/js/data/faq-data.js      → FAQ (écrite à la main, incluse séparément)

Toutes les données de l'annuaire sont explicitement fictives (champ "fictif": true)
et ne doivent JAMAIS être présentées comme des organisations réelles.
Le champ "coordonnees" est généré à null ; lancez ENSUITE tools/add_coordonnees.py pour ajouter des coordonnées d'exemple (Burundi),
ce qui désactive automatiquement le bouton « Itinéraire » côté interface.

Reproductibilité : seed fixe (42) afin que deux générations successives donnent
le même résultat (plus simple à relire / versionner).
"""
import json
import random
import unicodedata

random.seed(42)

# ---------------------------------------------------------------------------
# 1. Référentiel administratif officiel (fourni dans le cahier des charges)
# ---------------------------------------------------------------------------
REFERENTIEL = {
    "Buhumuza": ["Butaganzwa", "Butihinda", "Cankuzo", "Gisagara", "Gisuru", "Muyinga", "Ruyigi"],
    "Bujumbura": ["Bubanza", "Bukinanyana", "Cibitoke", "Isare", "Mpanda", "Mugere", "Mugina",
                  "Muhuta", "Mukaza", "Ntahangwa", "Rwibaga"],
    "Burunga": ["Bururi", "Makamba", "Matana", "Musongati", "Nyanza", "Rumonge", "Rutana"],
    "Butanyerera": ["Busoni", "Kayanza", "Kiremba", "Kirundo", "Matongo", "Muhanga", "Ngozi", "Tangara"],
    "Gitega": ["Bugendana", "Gishubi", "Gitega", "Karusi", "Kiganda", "Muramvya", "Mwaro",
               "Nyabihanga", "Shombo"],
}

def slugify(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii")
    return s.lower().replace(" ", "-").replace("'", "")

# ---------------------------------------------------------------------------
# 2. Vocabulaire pour générer des noms / descriptions variés mais cohérents
# ---------------------------------------------------------------------------
CATEGORIES = [
    "Centre d'écoute et de soutien psychologique",
    "Association d'accompagnement psychosocial",
    "Organisation communautaire",
    "Service d'orientation et d'information",
    "Cabinet de consultation psychologique",
]

QUALIFICATIFS = [
    "Espoir", "Lumière", "Solidarité", "Renouveau", "Sérénité", "Harmonie", "Entraide",
    "Dignité", "Avenir", "Résilience", "Bienveillance", "Unité", "Partage", "Confiance",
    "Équilibre", "Fraternité", "Horizon", "Paix", "Courage", "Racines",
]

PATRONS_NOM = {
    "Centre d'écoute et de soutien psychologique": "Centre d'Écoute {q} de {c}",
    "Association d'accompagnement psychosocial": "Association {q} de {c}",
    "Organisation communautaire": "Organisation Communautaire {q} — {c}",
    "Service d'orientation et d'information": "Service d'Orientation {q} de {c}",
    "Cabinet de consultation psychologique": "Cabinet de Consultation {q} de {c}",
}

SERVICES_POOL = [
    "Écoute et soutien psychologique",
    "Orientation vers des professionnels",
    "Groupes de parole",
    "Accompagnement psychosocial",
    "Sensibilisation communautaire",
    "Appui aux familles",
    "Soutien aux jeunes et étudiants",
    "Médiation et gestion de conflits",
    "Activités de reconstruction post-crise",
    "Accueil et information de premier niveau",
]

PUBLICS_CIBLES = [
    "Enfants",
    "Adolescents et jeunes",
    "Familles",
    "Femmes",
    "Personnes en situation de vulnérabilité",
    "Professionnels (santé, éducation, social)",
    "Personnes âgées",
    "Grand public",
]

COLLINES = [
    "Kivumu", "Nyagisozi", "Rugazi", "Kagera", "Mugano", "Kinyinya", "Rubira", "Nyakibande",
    "Musenyi", "Kiryama", "Gasave", "Nyamugari",
]

HORAIRES_OPTIONS = [
    "Lundi – Vendredi, 08h00 – 16h00 (exemple)",
    "Lundi – Samedi, 08h30 – 15h30 (exemple)",
    "Mardi, Jeudi, Samedi, 09h00 – 13h00 (exemple)",
]

COUT_OPTIONS = [
    "Service gratuit (exemple)",
    "Consultation à tarif solidaire (exemple)",
    "Participation symbolique demandée (exemple)",
]

RDV_OPTIONS = [
    "Sur rendez-vous, par téléphone ou e-mail (exemple)",
    "Accueil libre aux heures d'ouverture, rendez-vous conseillé (exemple)",
]

def make_description(categorie, qualificatif, commune, services):
    intros = {
        "Centre d'écoute et de soutien psychologique":
            f"Ce centre propose un espace d'écoute confidentiel pour les habitants de {commune} et des environs.",
        "Association d'accompagnement psychosocial":
            f"Cette association accompagne les familles et les individus de la commune de {commune} dans des parcours de soutien psychosocial.",
        "Organisation communautaire":
            f"Cette organisation mobilise la communauté de {commune} autour d'actions de sensibilisation à la santé mentale.",
        "Service d'orientation et d'information":
            f"Ce service aide les visiteurs à identifier la structure la plus adaptée à leur situation dans la commune de {commune}.",
        "Cabinet de consultation psychologique":
            f"Ce cabinet propose des consultations individuelles assurées par des intervenants formés, à {commune}.",
    }
    return (intros[categorie] +
            f" Les activités s'organisent notamment autour de : {', '.join(services[:-1])} et {services[-1]}.")

def gen_structures():
    structures = []
    counter = 1
    for province, communes in REFERENTIEL.items():
        for commune in communes:
            for i in range(10):
                categorie = CATEGORIES[(counter + i) % len(CATEGORIES)]
                qualificatif = QUALIFICATIFS[(counter * 3 + i * 7) % len(QUALIFICATIFS)]
                nom = PATRONS_NOM[categorie].format(q=qualificatif, c=commune)
                services = random.sample(SERVICES_POOL, 3)
                # Une structure peut couvrir PLUSIEURS publics cibles (liste, pas une
                # seule valeur) — le filtre de l'annuaire teste l'appartenance à cette
                # liste (voir page-annuaire.js). Rotation simple sur le compteur global
                # pour le public cible principal, puis quelques structures reçoivent un
                # 2e (environ 1 sur 6) et plus rarement un 3e (environ 1 sur 25) public
                # cible supplémentaire, de façon déterministe, pour illustrer des
                # structures qui ne se limitent pas à une seule catégorie.
                index_principal = (counter - 1) % len(PUBLICS_CIBLES)
                publics_cibles = [PUBLICS_CIBLES[index_principal]]
                if counter % 6 == 0:
                    index_secondaire = (index_principal + 3) % len(PUBLICS_CIBLES)
                    if PUBLICS_CIBLES[index_secondaire] not in publics_cibles:
                        publics_cibles.append(PUBLICS_CIBLES[index_secondaire])
                if counter % 25 == 0:
                    index_tertiaire = (index_principal + 5) % len(PUBLICS_CIBLES)
                    if PUBLICS_CIBLES[index_tertiaire] not in publics_cibles:
                        publics_cibles.append(PUBLICS_CIBLES[index_tertiaire])
                colline = COLLINES[(counter + i) % len(COLLINES)]
                sid = f"struct-{counter:04d}"
                slug_domain = slugify(f"{qualificatif}-{commune}-{i}")
                structures.append({
                    "id": sid,
                    "fictif": True,
                    "nom": nom,
                    "categorie": categorie,
                    "province": province,
                    "commune": commune,
                    "colline": colline,
                    "description": make_description(categorie, qualificatif, commune, services),
                    "services": services,
                    "publicsCibles": publics_cibles,
                    "adresse": f"Colline {colline}, Commune de {commune}, Province {province}, Burundi (exemple)",
                    "coordonnees": None,
                    "telephone": f"+257 00 0{(counter + i) % 10}{(counter * 2 + i) % 10} {(counter * 3 + i) % 10}{(counter + i * 5) % 10}{(counter * 7 + i) % 10}",
                    "whatsapp_valide": False,
                    "email": f"contact@exemple-{slug_domain}.test",
                    "site_web": None,
                    "horaires": HORAIRES_OPTIONS[(counter + i) % len(HORAIRES_OPTIONS)],
                    "cout": COUT_OPTIONS[(counter + i) % len(COUT_OPTIONS)],
                    "conditions_rdv": RDV_OPTIONS[(counter + i) % len(RDV_OPTIONS)],
                    # Avatar modèle généré par tools/generate_illustrations.py
                    # (voir docs/A-PERSONNALISER.md, section structures, pour
                    # le remplacer par une vraie photo).
                    "photo": f"assets/img/structures/{sid}.svg",
                })
                counter += 1
    return structures

STRUCTURES = gen_structures()

# ---------------------------------------------------------------------------
# 3. Actualités fictives (10)
# ---------------------------------------------------------------------------
ACTUALITES = [
    {
        "id": "actu-01", "categorie": "Sensibilisation", "date": "2026-11-10",
        "titre": "Pourquoi parler de santé mentale reste encore difficile",
        "resume": "Un tour d'horizon des freins culturels et sociaux qui empêchent encore d'aborder sereinement la santé mentale au quotidien.",
        "contenu": "De nombreuses personnes hésitent encore à évoquer leurs difficultés psychologiques, par crainte du jugement ou par méconnaissance des ressources disponibles. Cet article propose des pistes simples pour amorcer le dialogue, en famille comme entre collègues, et rappelle que demander de l'aide est une démarche de force, non de faiblesse. (Contenu d'exemple à remplacer.)",
    },
    {
        "id": "actu-02", "categorie": "Événement", "date": "2026-11-05",
        "titre": "Une conférence sur le stress étudiant annoncée à Gitega",
        "resume": "Un rendez-vous ouvert aux étudiants et à leurs encadrants pour mieux comprendre et gérer le stress académique.",
        "contenu": "Cette rencontre réunira des intervenants autour de la gestion du stress en période d'examens, avec des échanges pratiques et des outils simples à mobiliser au quotidien. Les modalités précises d'inscription seront communiquées ultérieurement. (Contenu d'exemple à remplacer.)",
    },
    {
        "id": "actu-03", "categorie": "Recherche", "date": "2026-10-28",
        "titre": "Ce que montrent les études récentes sur le soutien communautaire",
        "resume": "Les dispositifs d'entraide de proximité jouent un rôle démontré dans le mieux-être psychologique des populations.",
        "contenu": "Plusieurs travaux récents soulignent l'importance des réseaux de soutien de proximité pour prévenir l'isolement et favoriser le rétablissement après une période difficile. Ces résultats confirment l'intérêt d'initiatives communautaires accessibles et non stigmatisantes. (Contenu d'exemple à remplacer.)",
    },
    {
        "id": "actu-04", "categorie": "Communauté", "date": "2026-10-20",
        "titre": "Un atelier ciné-débat pour ouvrir la discussion autrement",
        "resume": "Le cinéma comme porte d'entrée vers des échanges libres sur des sujets parfois difficiles à verbaliser.",
        "contenu": "L'atelier combine la projection d'un court-métrage et un temps d'échange encadré, permettant à chacun de réagir à son rythme. Cette approche indirecte facilite souvent la prise de parole sur des sujets sensibles. (Contenu d'exemple à remplacer.)",
    },
    {
        "id": "actu-05", "categorie": "Santé mentale", "date": "2026-10-12",
        "titre": "Reconnaître les signes d'épuisement avant qu'ils ne s'installent",
        "resume": "Quelques repères simples pour identifier la fatigue psychologique chez soi ou chez un proche.",
        "contenu": "La fatigue mentale s'installe souvent progressivement : troubles du sommeil, irritabilité, perte de motivation. Savoir repérer ces signaux tôt permet d'agir avant l'épuisement complet, notamment en sollicitant un premier échange auprès d'une structure d'écoute. (Contenu d'exemple à remplacer.)",
    },
    {
        "id": "actu-06", "categorie": "Événement", "date": "2026-10-03",
        "titre": "Journée de sensibilisation prévue dans plusieurs communes",
        "resume": "Des activités de proximité organisées pour rapprocher l'information psychologique du grand public.",
        "contenu": "Stands d'information, échanges informels et supports pédagogiques seront proposés pour permettre à chacun de mieux connaître les ressources existantes près de chez lui. Le programme détaillé sera publié prochainement. (Contenu d'exemple à remplacer.)",
    },
    {
        "id": "actu-07", "categorie": "Communauté", "date": "2026-09-22",
        "titre": "Le rôle des pairs-aidants dans l'accompagnement psychosocial",
        "resume": "Des personnes ayant vécu une expérience similaire peuvent jouer un rôle précieux de soutien.",
        "contenu": "Le pair-aidance repose sur le partage d'expérience vécue plutôt que sur une expertise clinique seule. Ce modèle complémentaire gagne du terrain dans plusieurs initiatives communautaires, en renforçant le sentiment de ne pas être seul face à une difficulté. (Contenu d'exemple à remplacer.)",
    },
    {
        "id": "actu-08", "categorie": "Sensibilisation", "date": "2026-09-14",
        "titre": "Accompagner un proche sans se substituer à un professionnel",
        "resume": "Des conseils pour soutenir un proche en difficulté tout en reconnaissant les limites de son propre rôle.",
        "contenu": "Être présent, écouter sans juger et encourager la personne à consulter un professionnel compétent sont des gestes simples mais précieux. Cet article rappelle aussi l'importance de prendre soin de soi lorsqu'on accompagne un proche. (Contenu d'exemple à remplacer.)",
    },
    {
        "id": "actu-09", "categorie": "Recherche", "date": "2026-09-02",
        "titre": "Santé mentale et vie scolaire : des liens à mieux comprendre",
        "resume": "Un éclairage sur les interactions entre bien-être psychologique et réussite scolaire.",
        "contenu": "Le climat scolaire, les relations entre pairs et la charge de travail influencent directement le bien-être des élèves. Plusieurs pistes existent pour mieux outiller les établissements face à ces enjeux. (Contenu d'exemple à remplacer.)",
    },
    {
        "id": "actu-10", "categorie": "Événement", "date": "2026-08-25",
        "titre": "Retour sur les ateliers organisés au premier semestre",
        "resume": "Un bilan des activités d'échange organisées ces derniers mois et des enseignements à en tirer.",
        "contenu": "Ces ateliers ont permis à de nombreux participants d'échanger librement sur leurs expériences. Les retours recueillis orientent déjà la programmation des prochains mois. (Contenu d'exemple à remplacer.)",
    },
]

# ---------------------------------------------------------------------------
# 4. Écriture des fichiers JS (pas de JSON : chargement par <script src>,
#    ce qui fonctionne même ouvert en double-clic, sans serveur local)
# ---------------------------------------------------------------------------
def write_js(path, var_name, data):
    with open(path, "w", encoding="utf-8") as f:
        f.write("// Fichier généré — voir tools/generate_data.py pour régénérer ou modifier la logique.\n")
        f.write("// Pour personnaliser : éditez directement les objets ci-dessous (ou régénérez via le script).\n")
        f.write(f"const {var_name} = ")
        f.write(json.dumps(data, ensure_ascii=False, indent=2))
        f.write(";\n")

write_js("assets/js/data/communes.js", "PSYCHOHUB_REFERENTIEL", REFERENTIEL)
write_js("assets/js/data/structures.js", "PSYCHOHUB_STRUCTURES", STRUCTURES)
# actualites.js n'est plus régénéré : il est désormais édité à la main (voir son en-tête « À PERSONNALISER »)
# et ne doit pas être écrasé. Pour le régénérer malgré tout : décommentez la ligne ci-dessous.
# write_js("assets/js/data/actualites.js", "PSYCHOHUB_ACTUALITES", ACTUALITES)

print(f"Communes : {sum(len(v) for v in REFERENTIEL.values())} communes / {len(REFERENTIEL)} provinces")
print(f"Structures générées : {len(STRUCTURES)}")
print(f"Actualités générées : {len(ACTUALITES)}")
