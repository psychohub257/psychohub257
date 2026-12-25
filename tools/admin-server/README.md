# Serveur local de l'Administration (optionnel)

Ce dossier contient un tout petit serveur local, écrit en Node.js pur
(**aucune dépendance à installer**, aucun `npm install` nécessaire),
qui permet à l'Administration (`admin/index.html`) d'enregistrer ses
modifications **directement dans les fichiers de code du projet**,
en plus du bouton « Télécharger » déjà présent.

## Est-ce obligatoire ?

**Non.** Le site et l'Administration fonctionnent très bien sans ce
serveur :
- vous pouvez toujours ouvrir `admin/index.html` directement (double-clic)
  ou via n'importe quel serveur statique (ex. `python3 -m http.server`) ;
- dans ce cas, l'écran *Export & sauvegarde* de l'Administration
  continue de proposer le téléchargement des fichiers régénérés
  (ou du ZIP complet), exactement comme avant — à vous de remplacer
  ensuite les fichiers dans votre copie du projet.

Ce serveur ajoute simplement une option **supplémentaire**, détectée
automatiquement : si l'Administration constate qu'il tourne, elle
affiche en plus un bouton « Enregistrer directement dans le projet »
qui écrit le fichier sur disque pour vous, sans téléchargement ni
copier-coller.

## Démarrage

Prérequis : [Node.js](https://nodejs.org/) installé (version 14 ou plus récente).

Depuis la racine du projet :

```bash
node tools/admin-server/server.js
```

Vous devriez voir :

```
  PSYCHO HUB — serveur local démarré
  ----------------------------------------------------
  Site public     : http://localhost:8787/
  Administration  : http://localhost:8787/admin/
```

Ouvrez ensuite `http://localhost:8787/admin/` dans votre navigateur
(au lieu d'ouvrir le fichier directement) : l'Administration détecte
le serveur et affiche l'option d'enregistrement direct.

Pour arrêter le serveur : `Ctrl+C` dans le terminal.

### Changer de port

Par défaut : port **8787**. Pour en utiliser un autre (si celui-ci
est déjà occupé par un autre programme) :

```bash
# via un argument :
node tools/admin-server/server.js 4000

# ou via une variable d'environnement :
PORT=4000 node tools/admin-server/server.js
```

## Que fait exactement ce serveur ?

Deux choses, rien de plus :

1. **Il sert les fichiers du site** (comme n'importe quel serveur web
   statique) — utile aussi pour la fonctionnalité « Exporter le site
   complet (.zip) » de l'écran *Export & sauvegarde*, qui a besoin
   d'un vrai serveur (`http://` ou `https://`) pour fonctionner, et
   ne fonctionne pas si vous ouvrez juste le fichier (`file://`).
2. **Il expose une seule route d'écriture**, `POST /__admin_api__/save`,
   utilisée uniquement par l'Administration pour enregistrer les
   9 fichiers de données du site (structures, actualités, événements,
   services, FAQ, communes, index de recherche, base de connaissances
   de l'assistant, configuration). **Aucun autre fichier ne peut être
   créé, modifié ou supprimé** par cette route : toute autre demande
   est automatiquement refusée (erreur 403), quelle que soit son
   origine.

## Sécurité

- Le serveur n'écoute **que sur `127.0.0.1`** (votre propre ordinateur) :
  il n'est **jamais accessible depuis Internet ni depuis votre réseau
  local**, même par erreur.
- La liste des fichiers autorisés en écriture est codée en dur dans
  `server.js` (constante `ALLOWLIST`) : il est impossible, même en
  modifiant l'interface d'administration dans le navigateur, d'écrire
  ailleurs que dans ces 9 fichiers précis.
- Ce serveur est prévu pour un usage **local, pendant que vous
  travaillez sur le contenu du site**. Il n'est **pas destiné à
  héberger le site public en production** (pour la mise en ligne
  réelle, voir `docs/A-PERSONNALISER.md`, qui recommande un
  hébergement statique classique).

## Personnaliser la liste des fichiers autorisés

Si vous ajoutez un nouveau type de contenu côté Administration et
qu'il doit, lui aussi, pouvoir s'enregistrer directement sur disque,
ajoutez son chemin de fichier à la constante `ALLOWLIST` en haut de
`server.js`, en la gardant synchronisée avec le registre `PHA.FILES`
du fichier `admin/assets/js/admin-schema.js`.

## En cas de problème

- **« Erreur : le port est déjà utilisé »** : un autre programme
  (ou une instance précédente de ce même serveur) occupe déjà le
  port 8787. Relancez avec un autre port (voir ci-dessus) ou fermez
  l'autre programme.
- **Le bouton « Enregistrer directement » n'apparaît pas dans
  l'Administration** : vérifiez que vous avez bien ouvert
  `http://localhost:8787/admin/` (et non le fichier directement), et
  que le serveur tourne toujours dans son terminal.
- **« node : commande introuvable »** : Node.js n'est pas installé sur
  cet ordinateur. Téléchargez-le sur https://nodejs.org/ (version LTS
  recommandée), ou continuez à utiliser le bouton « Télécharger »
  habituel de l'Administration, qui ne nécessite rien d'autre qu'un
  navigateur.

## Sécurité (renforcée en v4.1.2)

Le serveur n'écoute que sur `127.0.0.1` et applique ces protections :

- **Hôte** : seules les requêtes adressées à `localhost:<port>` ou `127.0.0.1:<port>` sont acceptées
  (protection contre le « DNS rebinding »).
- **Écriture** (`/__admin_api__/save`) : l'origine de la requête doit être ce même serveur et le contenu
  doit être du JSON ; un site étranger ouvert dans votre navigateur ne peut donc pas modifier vos fichiers.
- **Liste blanche** de 9 fichiers de données ; tout autre chemin est refusé (403).
- Une URL mal formée renvoie une erreur 400 au lieu d'arrêter le serveur (bug corrigé en v4.1.2).

Vérification automatique : `node tools/admin-server/test_server.js` (n'écrit aucun fichier du projet).
Si vous ajoutez un fichier modifiable depuis l'admin, ajoutez-le à `ALLOWLIST` dans `server.js`.
