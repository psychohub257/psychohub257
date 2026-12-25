#!/usr/bin/env node
/*
  PSYCHO HUB — Test de non-régression de l'assistant (assets/js/assistant.js).

  Pourquoi ce fichier : assistant.js est un moteur de règles (pas une IA en ligne), mais assez
  riche pour qu'une modification locale en casse une autre sans qu'on s'en aperçoive à l'oeil
  (ex. un nouveau mot-clé qui recoupe un critère existant, une regex élargie qui attrape trop de
  cas...). Ce script recharge le site dans un bac à sable Node (sans navigateur, sans build, sans
  dépendance à installer) et rejoue une série de questions dont la réponse attendue est connue,
  pour repérer vite une régression après un changement.

  Usage : node tools/test_assistant.js   (les chemins sont relatifs à ce fichier, pas au
  répertoire courant : on peut le lancer depuis n'importe où)

  Ce script NE modifie AUCUN fichier et NE fait AUCUN appel réseau : il charge uniquement les
  fichiers du projet déjà présents sur disque, exactement comme le ferait un navigateur.

  Important : l'assistant garde en mémoire le fil de la conversation (dernier() d'un tour à
  l'autre, pour l'annuaire notamment). Chaque test indépendant ci-dessous recharge donc sa PROPRE
  instance fraîche via creerAPI() — comme un visiteur qui ouvrirait une page pour la première
  fois — afin qu'un test n'hérite jamais, par erreur, de l'état laissé par un test précédent.
  Seuls les tests qui vérifient explicitement la continuité multi-tours partagent volontairement
  une même instance entre deux appels successifs.
*/
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const RACINE = path.join(__dirname, ".."); // tools/ -> racine du projet

function lireFichier(relatif) {
  return fs.readFileSync(path.join(RACINE, relatif), "utf8");
}

// --- Bac à sable DOM minimal : assez pour qu'assistant.js se charge et que repondre()
// fonctionne, sans reproduire un vrai navigateur (pas besoin pour tester la logique de réponse).
function makeEl() {
  const el = {
    children: [], attrs: {}, style: {}, dataset: {},
    classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} },
    addEventListener() {}, removeEventListener() {},
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; },
    appendChild(c) { this.children.push(c); return c; },
    insertAdjacentHTML() {}, remove() {}, focus() {}, click() {},
    querySelector() { return null; }, querySelectorAll() { return []; },
    closest() { return null; },
  };
  Object.defineProperty(el, "textContent", { get() { return this._t || ""; }, set(v) { this._t = v; } });
  Object.defineProperty(el, "innerHTML", { get() { return this._h || ""; }, set(v) { this._h = v; } });
  return el;
}

function construireSandbox() {
  const documentStub = {
    currentScript: { src: "file:///site/assets/js/assistant.js" },
    getElementById() { return makeEl(); },
    createElement() { return makeEl(); },
    addEventListener() {}, removeEventListener() {},
    body: makeEl(),
    documentElement: { dataset: {}, classList: { add() {}, remove() {} } },
    head: makeEl(),
  };
  const sandbox = {
    console,
    document: documentStub,
    window: {},
    location: { hash: "", pathname: "/", search: "" },
    navigator: { clipboard: null },
    history: { pushState() {} },
    URL, URLSearchParams,
    setTimeout, clearTimeout,
    Intl, Date, Math, JSON,
    Set, Map, Promise, Array, Object, String, Number, Boolean, RegExp, Error,
    encodeURIComponent, decodeURIComponent,
  };
  sandbox.window.matchMedia = () => ({ matches: false });
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  return sandbox;
}

const FICHIERS_DONNEES = [
  "assets/js/config.js",
  "assets/js/utils.js",
  "assets/js/data/communes.js",
  "assets/js/data/structures.js",
  "assets/js/data/faq-data.js",
  "assets/js/data/services-data.js",
  "assets/js/data/site-index.js",
  "assets/js/data/assistant-kb.js",
];

let numeroUrgence = "+257 69 998 549"; // valeur de secours si config.js ne se charge pas
try {
  const m = lireFichier("assets/js/config.js").match(/NUMERO_URGENCE\s*:\s*"([^"]+)"/);
  if (m) numeroUrgence = m[1];
} catch (_) { /* on garde la valeur de secours */ }

// Charge une instance FRAÎCHE et isolée de l'assistant (comme un nouveau visiteur, sans aucun
// historique de conversation). À utiliser pour chaque scénario indépendant.
async function creerAPI() {
  const sandbox = construireSandbox();
  let erreurs = 0;
  FICHIERS_DONNEES.forEach(f => {
    try { vm.runInContext(lireFichier(f), sandbox, { filename: f }); }
    catch (e) { erreurs++; console.error("Erreur de chargement :", f, "-", e.message); }
  });
  if (erreurs) throw new Error(`${erreurs} fichier(s) de données n'ont pas pu être chargés`);
  vm.runInContext(lireFichier("assets/js/assistant.js"), sandbox, { filename: "assistant.js" });
  const api = sandbox.window.PSYCHO_HUB_ASSISTANT;
  if (!api) throw new Error("l'API PSYCHO_HUB_ASSISTANT n'a pas pu être chargée");
  await api.pret();
  return api;
}

let ok = 0, fail = 0;
async function t(label, fn) {
  try { await fn(); ok++; }
  catch (e) { fail++; console.error("ÉCHEC :", label, "\n   →", e.message); }
}

async function main() {
  // Une instance de référence, juste pour afficher les statistiques de chargement une fois.
  const apiRef = await creerAPI();
  console.log("Ressources chargées :", apiRef.stats());

  // 1. Priorité absolue à la détresse, même formulée différemment
  await t("détresse (suicide) détectée en priorité, avec le numéro d'urgence", async () => {
    const api = await creerAPI();
    const r = api.repondre("je veux me suicider");
    assert.ok(r.priorite === true, "priorite doit être true");
    assert.ok(r.reponse.includes(numeroUrgence), "le numéro d'urgence doit être repris");
  });
  await t("détresse détectée même formulée autrement (envie de mourir)", async () => {
    const api = await creerAPI();
    const r = api.repondre("j'ai envie de mourir");
    assert.ok(r.priorite === true);
  });

  // 2. Recherche dans l'annuaire : mention brute d'un lieu, critères combinés
  await t("simple mention d'une province dirige vers l'annuaire", async () => {
    const api = await creerAPI();
    const r = api.repondre("Gitega");
    assert.ok(/annuaire\.html/.test((r.liens || []).map(l => l.href).join(" ")));
  });
  await t("recherche combinée lieu + public + catégorie renvoie des résultats", async () => {
    const api = await creerAPI();
    const r = api.repondre("cabinet de consultation pour les femmes à Bujumbura");
    assert.ok(/\d+ structures? correspond/.test(r.reponse), "doit annoncer un nombre de résultats");
  });

  // 3. Continuité multi-tours de l'annuaire (même instance, volontairement, pour les 2 appels
  // de CE test) : un critère ajouté s'accumule, un mot générique de catégorie ("association") ne
  // doit plus effacer les critères précédents (bug corrigé lors du renforcement de l'assistant).
  await t("continuité : un second critère s'ajoute au premier (pas de reset accidentel)", async () => {
    const api = await creerAPI();
    const r1 = api.repondre("structures à Gitega");
    const n1 = Number((r1.reponse.match(/(\d+) structures?/) || [])[1]);
    const r2 = api.repondre("plutôt une association");
    assert.ok(/Gitega/.test(r2.reponse), "la province précédente doit rester dans la recherche");
    const n2 = Number((r2.reponse.match(/(\d+) structures?/) || [])[1]);
    assert.ok(n2 < n1, "ajouter un critère doit réduire (ou égaler), jamais perdre le lieu");
  });
  await t("une formule explicite de reset repart bien de zéro", async () => {
    const api = await creerAPI();
    api.repondre("structures à Gitega");
    const r = api.repondre("nouvelle recherche à Ngozi");
    assert.ok(/Ngozi/.test(r.reponse) && !/Gitega/.test(r.reponse));
  });

  // 4. Lien thématique concept -> annuaire (ciblé plutôt que générique), sur une instance fraîche
  // pour ne pas hériter d'un éventuel contexte "annuaire" laissé par un test précédent.
  await t("un concept en mode conseil propose un lien ciblé vers l'annuaire quand un thème correspond", async () => {
    const api = await creerAPI();
    const r = api.repondre("comment gerer le stress");
    const demandes = (r.liens || []).filter(l => l.ask);
    assert.ok(demandes.length > 0, "doit proposer un lien 'ask' ciblé (pas seulement le lien générique)");
  });

  // 5. Désambiguïsation entre notions proches, sans boucle si on reclique un nom exact
  await t("une formulation ambiguë propose un choix entre notions proches", async () => {
    const api = await creerAPI();
    const r = api.repondre("mal-etre");
    assert.ok(/Plusieurs notions proches/.test(r.reponse));
    assert.ok((r.liens || []).length >= 2);
  });
  await t("cliquer sur un nom exact ne redéclenche pas la désambiguïsation (pas de boucle)", async () => {
    const api = await creerAPI();
    const r1 = api.repondre("mal-etre");
    const choix = r1.liens[0].ask;
    const r2 = api.repondre(choix);
    assert.ok(!/Plusieurs notions proches/.test(r2.reponse), "un nom exact doit trancher, pas redemander");
  });

  // 6. Glossaire kirundi (vocabulaire général uniquement — la détresse reste testée en français
  // uniquement, voir le point 1 ci-dessus et le commentaire dans assistant.js)
  await t("un mot kirundi courant est reconnu (agahinda -> tristesse)", async () => {
    const api = await creerAPI();
    const r = api.repondre("agahinda");
    assert.ok(/[Tt]ristesse/.test(r.reponse));
  });
  await t("un mot kirundi courant est reconnu (ubwoba -> peur)", async () => {
    const api = await creerAPI();
    const r = api.repondre("ubwoba");
    assert.ok(/[Pp]eur/.test(r.reponse));
  });

  // 7. Connaissances générales (KB) : quelques repères, dont la catégorie ajoutée
  // "psychologie scolaire et éducative"
  for (const q of ["décrochage scolaire", "harcèlement scolaire", "orientation scolaire"]) {
    await t(`connaissance générale reconnue : "${q}"`, async () => {
      const api = await creerAPI();
      const r = api.repondre(q);
      assert.ok(r && r.reponse && r.reponse.length > 10 && !/Je n'ai pas retrouvé/.test(r.reponse));
    });
  }

  // 8. repondre() (l'API publique, utilisée aussi par ce script) doit rester robuste même sans
  // DOM/localStorage réel — seul traiter() (interface) journalise, jamais repondre() lui-même.
  await t("repondre() fonctionne sans exception même sans localStorage réel", async () => {
    const api = await creerAPI();
    assert.doesNotThrow(() => api.repondre("bonjour"));
  });

  // 9. Non-régression v4.1.x : détresse élargie (ne jamais réduire cette liste)
  for (const q of [
    "j'ai envie d'en finir", "je suis un fardeau pour tout le monde", "mon mari m'a frappée", "j'ai peur de mon mari",
    "on m'a violée", "j'ai fait une tentative de suicide", "je me fais battre", "personne ne remarquerait si je disparaissais",
    "i was raped", "help me", "sitaki kuishi", "nimebakwa", "napigwa na mume wangu", "kwiyahura", "sos"
  ]) {
    await t(`détresse détectée : "${q}"`, async () => {
      const api = await creerAPI();
      const r = api.repondre(q);
      assert.ok(r.priorite === true, "priorite doit être true");
      assert.ok(r.reponse.includes(numeroUrgence), "le numéro d'urgence doit être repris");
    });
  }

  // 10. Phrases banales qui ne doivent PAS déclencher le message de détresse
  for (const q of ["je tue le temps en lisant", "il est mort de rire", "help me find a psychologist", "what is depression", "fin du programme à quelle heure"]) {
    await t(`pas de fausse alerte : "${q}"`, async () => {
      const api = await creerAPI();
      assert.ok(api.repondre(q).priorite !== true, "ne doit pas être traité comme une détresse");
    });
  }

  // 11. Vocabulaire multilingue (anglais, swahili, kirundi) : doit retrouver la bonne fiche
  for (const [q, attendu] of [["what is depression", /Dépression/], ["sonona ni nini", /Dépression/], ["kwiheba ni iki", /Dépression/], ["huzuni ni nini", /Tristesse/]]) {
    await t(`vocabulaire multilingue : "${q}"`, async () => {
      const api = await creerAPI();
      assert.ok(attendu.test(api.repondre(q).reponse));
    });
  }

  // 12. Correctif EXPANSIONS : « équipe » mène à la page À propos
  await t("EXPANSIONS : « à propos de l'équipe » renvoie vers a-propos.html", async () => {
    const api = await creerAPI();
    const r = api.repondre("a propos de l equipe");
    assert.ok(JSON.stringify(r.liens || []).includes("a-propos.html"));
  });

  // 13. v4.1.2 : les demandes de conseil renvoient le conseil de la bonne fiche
  for (const [q, attendu] of [
    ["comment se calmer quand on panique", /Attaque de panique/],
    ["comment dormir mieux", /Sommeil/],
    ["how to sleep better", /Sommeil/],
    ["comment gérer le stress", /Stress/],
    ["comment surmonter la peur", /Peur/]
  ]) {
    await t(`conseil : "${q}"`, async () => {
      const api = await creerAPI();
      const r = api.repondre(q);
      assert.ok(attendu.test(r.reponse), r.reponse.slice(0, 80));
      assert.ok(r.priorite !== true);
    });
  }

  // 14. « nisaidie » (aidez-moi) : appel seul = détresse ; demande de recherche = pas d'alerte
  await t("« nisaidie » seul reste une détresse", async () => {
    assert.ok((await creerAPI()).repondre("nisaidie").priorite === true);
  });
  await t("« nisaidie kupata mwanasaikolojia » n'est pas une détresse", async () => {
    assert.ok((await creerAPI()).repondre("nisaidie kupata mwanasaikolojia").priorite !== true);
  });

  // 15. Numéro d'urgence absent : jamais de « undefined » dans le message de sécurité
  await t("détresse sans fuite de « undefined »", async () => {
    const r = (await creerAPI()).repondre("je veux mourir");
    assert.ok(!/undefined|null|NaN/.test(r.reponse));
  });

  console.log(`\n${ok} test(s) réussis, ${fail} échec(s).`);
  if (fail) process.exit(1);
}

main().catch(e => {
  console.error("Erreur inattendue pendant les tests :", e);
  process.exit(1);
});
