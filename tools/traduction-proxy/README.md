# Relais de traduction PSYCHO HUB (Google Cloud Translation)

Pourquoi : le widget Google « Traduction de sites web » n'est plus supporté (01/10/2026) et traduisait mot à mot.
Ici le site utilise l'API officielle Google Cloud Translation (v3, neuronale), langues : en, rn (Ikirundi), rw (Ikinyarwanda), sw.

## Mise en place (≈10 min)
1. Google Cloud : créer un projet, activer **Cloud Translation API**, créer une **clé API restreinte** à cette API. Activer la facturation (500 000 caractères/mois gratuits, ensuite ≈ 20 $ / million ; le cache limite fortement la consommation).
2. Cloudflare (compte gratuit) : `npm i -g wrangler`, puis dans ce dossier :
   - `npx wrangler kv namespace create TRADUCTIONS` → coller l'id dans wrangler.toml (décommenter)
   - modifier `GOOGLE_PROJECT` et `ORIGINES` (adresse de votre site) dans wrangler.toml
   - `npx wrangler secret put GOOGLE_API_KEY` puis `npx wrangler deploy`
3. Copier l'adresse du Worker dans `TRADUCTION_URL` de `assets/js/config.js`.

## Qualité et mises à jour
- Les traductions suivent Google : le cache expire après 90 jours ; un texte français modifié est retraduit aussitôt.
- Corrections manuelles : `TRADUCTIONS_FORCEES` (config.js). Faire relire kirundi et kinyarwanda par des locuteurs natifs.
- `MODELES_LLM` : si votre projet Google a accès au modèle génératif de traduction, indiquez les langues concernées (ex. `en,sw`) ; kirundi et kinyarwanda restent en modèle neuronal NMT. Vérifiez la disponibilité dans la documentation Google avant de l'activer.

## Option la plus simple : sans relais (mode direct)
Dans `assets/js/config.js`, renseignez seulement `TRADUCTION_CLE_GOOGLE` (clé API Cloud Translation). Dans Google Cloud, restreignez la clé aux « sites Web » (adresse de votre site, ex. `https://psychohub.bi/*`) et à l'API Cloud Translation, et créez une alerte de budget.
Limites : la clé est visible dans le code (la restriction par site la protège), pas de cache partagé, et elle ne fonctionne pas en `file://` ni dans l'APK (pas d'adresse de site) → utiliser alors le relais.
