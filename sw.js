/*
  PsychoHub — Fichiers gardés sur l'appareil (retour rapide, consultation hors connexion).
  • Pages, styles, scripts et données : le réseau d'abord (les mises à jour arrivent tout de suite) ;
    la copie gardée sert si la connexion est absente ou trop lente.
  • Images et polices : la copie gardée s'affiche aussitôt, puis se rafraîchit en arrière-plan.
  Après l'ajout d'un nouveau fichier de base, ajoutez-le à la liste et changez VERSION.
*/
"use strict";
const VERSION = "psychohub-v83";
const DELAI_RESEAU_MS = 4000;
const BASE = [
  "index.html",
  "pages/404.html",
  "pages/a-propos.html",
  "pages/actualite.html",
  "pages/actualites.html",
  "pages/annuaire.html",
  "pages/confidentialite.html",
  "pages/contact.html",
  "pages/evenement.html",
  "pages/evenements.html",
  "pages/faq.html",
  "pages/mentions.html",
  "pages/services.html",
  "pages/structure.html",
  "assets/css/animations.css",
  "assets/css/base.css",
  "assets/css/components.css",
  "assets/css/variables.css",
  "assets/js/animations.js",
  "assets/js/assistant.js",
  "assets/js/carousel-focus.js",
  "assets/js/config.js",
  "assets/js/contributeurs.js",
  "assets/js/evenements-commun.js",
  "assets/js/home.js",
  "assets/js/main.js",
  "assets/js/page-actualite.js",
  "assets/js/page-actualites.js",
  "assets/js/page-annuaire.js",
  "assets/js/page-contact.js",
  "assets/js/page-evenement.js",
  "assets/js/page-evenements.js",
  "assets/js/page-faq.js",
  "assets/js/page-structure.js",
  "assets/js/partials.js",
  "assets/js/scroll-motion.js",
  "assets/js/search.js",
  "assets/js/services.js",
  "assets/js/traduction.js",
  "assets/js/utils.js",
  "assets/js/visionneuse.js",
  "assets/js/data/publications.js",
  "assets/js/data/assistant-kb.js",
  "assets/js/data/communes.js",
  "assets/js/data/equipe.js",
  "assets/js/data/evenements.js",
  "assets/js/data/faq-data.js",
  "assets/js/data/partenaires.js",
  "assets/js/data/services-data.js",
  "assets/js/data/site-index.js",
  "assets/js/data/structures.js",
  "assets/img/favicon.svg",
  "assets/img/hero-accueil.jpg"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => Promise.all(BASE.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => null))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith("psychohub-") && n !== VERSION).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

async function garder(requete, reponse) {
  if (reponse && (reponse.ok || reponse.type === "opaque")) {
    try { await (await caches.open(VERSION)).put(requete, reponse.clone()); } catch (_) { /* espace insuffisant */ }
  }
  return reponse;
}

// Une fiche (structure.html?id=…) utilise la page gardée sans ses paramètres.
const copie = requete => caches.match(requete, { ignoreSearch: requete.mode === "navigate" });

async function reseauDabord(e) {
  const requete = e.request;
  // "no-cache" : demande toujours au serveur si le fichier a changé (pas d'attente de 10 minutes).
  const reseau = fetch(requete, { cache: "no-cache" }).then(r => garder(requete, r));
  e.waitUntil(reseau.catch(() => null));
  const gardee = await copie(requete);
  if (!gardee) {
    try { return await reseau; }
    catch (erreur) {
      if (requete.mode === "navigate") {
        const accueil = await caches.match("index.html");
        if (accueil) return Response.redirect(self.registration.scope + "index.html");
      }
      throw erreur;
    }
  }
  const attente = new Promise(ok => setTimeout(() => ok(gardee), DELAI_RESEAU_MS));
  return Promise.race([reseau.then(r => (r.status >= 500 ? gardee : r), () => gardee), attente]);
}

async function copieDabord(e) {
  const meme = new URL(e.request.url).origin === self.location.origin;
  const reseau = fetch(e.request, meme ? { cache: "no-cache" } : undefined).then(r => garder(e.request, r));
  e.waitUntil(reseau.catch(() => null));
  return (await caches.match(e.request)) || reseau;
}

self.addEventListener("fetch", e => {
  const requete = e.request;
  if (requete.method !== "GET") return;
  const url = new URL(requete.url);
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) { e.respondWith(copieDabord(e)); return; }
  if (url.origin !== self.location.origin || url.pathname.includes("/admin/")) return;
  if (/\.(jpe?g|png|svg|webp|gif|woff2?)$/i.test(url.pathname)) { e.respondWith(copieDabord(e)); return; }
  e.respondWith(reseauDabord(e));
});
