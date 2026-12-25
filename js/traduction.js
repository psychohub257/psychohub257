/*
  PSYCHO HUB — Traduction de TOUTE la page (EN / Ikirundi / Ikinyarwanda / Kiswahili)
  =====================================================================
  Pourquoi ce module : le widget « Google Traduction pour sites web » (element.js) utilisé
  auparavant n'est plus supporté par Google depuis le 1er octobre 2026. Il est remplacé par
  l'API officielle Google Cloud Translation, appelée via un petit relais sécurisé avec
  cache (dossier tools/traduction-proxy/). Résultat : qualité actuelle de Google Traduction
  (le kirundi « rn » et le kiswahili « sw » sont supportés), mises à jour automatiques, et
  aucune clé secrète dans le site.

  Fonctionnement :
   • le texte de la page est découpé en BLOCS (paragraphes, titres, éléments de liste…) traduits
     avec leur contexte, balises incluses (liens, gras…), et non plus mot à mot ;
   • les noms propres et termes protégés ne sont pas traduits ; les corrections manuelles
     (TRADUCTIONS_FORCEES) s'appliquent en priorité ;
   • le contenu ajouté après coup (cartes, filtres, pagination, assistant…) est traduit
     automatiquement (surveillance du DOM) ;
   • chaque texte n'est traduit qu'une fois (cache navigateur + cache du relais) ; si le texte
     français change, il est retraduit automatiquement : la traduction suit les mises à jour ;
   • aucun rechargement de page, retour au français instantané ;
   • si le relais est injoignable : la page reste en français et un message le signale.

  À PERSONNALISER : bloc TRADUCTION de assets/js/config.js
    TRADUCTION_CLE_GOOGLE ou TRADUCTION_URL, TRADUCTION_TERMES_PROTEGES, TRADUCTIONS_FORCEES.
  Pour exclure un élément de la traduction : lui ajouter translate="no" (ou class="notranslate").
*/
(function () {
  "use strict";

  const LANGUES = ["en", "rn", "rw", "sw"];
  const CLE_STOCKAGE = "ph-lang";
  const BLOCS = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "LI", "TD", "TH", "DT", "DD", "FIGCAPTION", "LABEL", "SUMMARY", "BLOCKQUOTE", "LEGEND", "CAPTION"]);
  const INLINES = new Set(["A", "STRONG", "EM", "B", "I", "SPAN", "BR", "SMALL", "MARK", "ABBR", "SUP", "SUB", "U", "TIME", "BDI"]);
  const IGNORES = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "SVG", "IFRAME", "TEXTAREA", "INPUT", "CANVAS", "VIDEO", "AUDIO", "OBJECT"]);
  const ATTRIBUTS = ["placeholder", "title", "aria-label", "alt"];
  const TAILLE_LOT = 40, CARACTERES_LOT = 8000;

  const cfg = () => (typeof PH_CONFIG !== "undefined" ? PH_CONFIG : {});
  const urlApi = () => String(cfg().TRADUCTION_URL || "").trim();           // mode A : relais sécurisé (recommandé)
  const cleGoogle = () => String(cfg().TRADUCTION_CLE_GOOGLE || "").trim();  // mode B : appel direct Google (le plus simple)
  const modeActif = () => true;              // sans clé ni relais : mode C (service gratuit)

  const etat = { lang: "fr", registre: new Set(), memoire: new Map(), observateur: null, minuteur: null, enCours: false, attente: null, essais: 0, rebalayer: false, ecouteurs: [] };

  // ---------- Utilitaires ----------
  const echapper = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function enTexte(html) { return new DOMParser().parseFromString(html, "text/html").body.textContent; }
  function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + "." + s.length; }
  function traduisible(t) {
    const s = t.trim();
    if (!/\p{L}/u.test(s)) return false;                       // pas de lettres (nombres, ponctuation, emoji)
    if (/^[\w.+-]+@[\w.-]+\.\w+$/.test(s) || /^(https?:\/\/|www\.)\S+$/i.test(s)) return false;   // e-mail, adresse web
    return true;
  }
  function protegerTermes(html) {
    const termes = cfg().TRADUCTION_TERMES_PROTEGES || [];
    // Uniquement dans le texte : jamais à l'intérieur d'une balise (lien, attribut).
    return html.split(/(<[^>]*>)/).map((m, i) => i % 2 ? m : termes.reduce((h, t) => t ? h.split(t).join(`<span translate="no">${t}</span>`) : h, m)).join("");
  }

  // ---------- Cache navigateur (localStorage) ----------
  const cleCache = lang => `phtr:v2:${lang}`;
  function lireCache(lang) { try { return JSON.parse(localStorage.getItem(cleCache(lang)) || "{}"); } catch (e) { return {}; } }
  const caches = {}; let sauvegardeEnAttente = null;
  const cacheDe = lang => caches[lang] || (caches[lang] = lireCache(lang));   // un cache distinct PAR langue
  function sauverCache(lang) {
    clearTimeout(sauvegardeEnAttente);
    sauvegardeEnAttente = setTimeout(() => {
      try {
        const c = cacheDe(lang); let t = JSON.stringify(c);
        if (t.length > 1500000) { const cles = Object.keys(c); cles.slice(0, Math.floor(cles.length / 2)).forEach(k => delete c[k]); t = JSON.stringify(c); }
        localStorage.setItem(cleCache(lang), t);
      } catch (e) { /* stockage plein ou indisponible : on continue sans cache local */ }
    }, 500);
  }

  // ---------- Appel du relais ----------
  // Erreur avec un code précis → message précis pour l'utilisateur (voir MESSAGES_ERREUR).
  function erreurTrad(code, detail) { const e = new Error(code + (detail ? " : " + detail : "")); e.code = code; return e; }
  const MESSAGES_ERREUR = {
    hors_ligne: "Pas de connexion Internet : la traduction est impossible pour le moment.",
    non_configure: "La traduction n'est pas encore configurée sur ce site (adresse du relais manquante).",
    delai: "Le serveur de traduction met trop de temps à répondre. Réessayez dans un instant.",
    reseau: "Le serveur de traduction est injoignable (réseau ou bloqueur de contenu).",
    acces: "Accès refusé par le serveur de traduction : l'adresse de ce site n'est pas autorisée.",
    cle: "Le service Google refuse la requête (clé API ou facturation à vérifier).",
    quota: "Limite de traduction atteinte pour le moment. Réessayez plus tard.",
    service: "Le service Google Traduction a rencontré une erreur. Réessayez plus tard.",
    reponse: "Réponse inattendue du serveur de traduction.",
    widget: "Si le service de traduction n'est pas disponible, veuillez utiliser la traduction directe de votre navigateur.",
    inconnue: "Erreur inattendue de traduction."
  };
  // Mode C (aucune clé ni relais) : adresse gratuite de Google Traduction, NON OFFICIELLE et sans
  // garantie. Seul le texte est envoyé, morceau par morceau ; les balises et les noms protégés restent ici.
  async function traduireTexte(lang, texte) {
    if (etat.memoire.has("m:" + lang + texte)) return etat.memoire.get("m:" + lang + texte);
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
    try {
      const base = "https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=fr&tl=" + lang;
      let r = null;
      try { r = await fetch(base, { method: "POST", body: new URLSearchParams({ q: texte }), signal: ctl.signal }); } catch (e) { if (e.name === "AbortError") throw e; }
      if (!r || (!r.ok && r.status !== 429)) r = await fetch(base + "&q=" + encodeURIComponent(texte), { signal: ctl.signal });   // second essai
      if (!r.ok) throw erreurTrad(r.status === 429 ? "quota" : "service", "HTTP " + r.status);
      const j = await r.json();
      if (!Array.isArray(j) || !Array.isArray(j[0])) throw erreurTrad("reponse", "format inconnu");
      const sortie = j[0].map(x => x[0] || "").join("");
      etat.memoire.set("m:" + lang + texte, sortie);
      return sortie;
    } catch (e) { throw e.code && typeof e.code === "string" ? e : erreurTrad(e.name === "AbortError" ? "delai" : "reseau", e.message); }
    finally { clearTimeout(t); }
  }
  async function appelerLibre(lang, sources) {
    const taches = [];
    const docs = sources.map(src => {
      const corps = new DOMParser().parseFromString(protegerTermes(src), "text/html").body;
      const marcheur = document.createTreeWalker(corps, NodeFilter.SHOW_TEXT);
      while (marcheur.nextNode()) {
        const n = marcheur.currentNode;
        if (traduisible(n.nodeValue) && !n.parentElement.closest("[translate=no], .notranslate")) taches.push(n);
      }
      return corps;
    });
    let i = 0;
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (i < taches.length) {
        const n = taches[i++];
        if (etat.lang !== lang) throw erreurTrad("annule");
        const m = n.nodeValue.match(/^(\s*)([\s\S]*?)(\s*)$/);
        n.nodeValue = m[1] + await traduireTexte(lang, m[2].replace(/\s+/g, " ")) + m[3];
      }
    }));
    return docs.map(d => d.innerHTML);
  }

  async function appelerRelais(lang, sources) {
    if (navigator.onLine === false) throw erreurTrad("hors_ligne");
    if (!urlApi() && !cleGoogle()) return appelerLibre(lang, sources);
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 25000);
    const direct = !urlApi();
    const adresse = direct ? "https://translation.googleapis.com/language/translate/v2?key=" + encodeURIComponent(cleGoogle()) : urlApi();
    const corps = direct ? { q: sources.map(protegerTermes), source: "fr", target: lang, format: "html" } : { target: lang, q: sources.map(protegerTermes) };
    let r;
    try {
      r = await fetch(adresse, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps), signal: ctl.signal });
    } catch (e) { throw erreurTrad(e.name === "AbortError" ? "delai" : "reseau", e.message); }
    finally { clearTimeout(t); }
    if (!r.ok) {
      let d = {}; try { d = await r.json(); } catch (e) {}
      if (direct) {                                                 // erreurs renvoyées directement par Google
        if (r.status === 429) throw erreurTrad("quota", "HTTP 429");
        if (r.status === 400 || r.status === 401 || r.status === 403) throw erreurTrad("cle", "Google HTTP " + r.status + (d.error && d.error.message ? " — " + d.error.message : ""));
        throw erreurTrad("service", "HTTP " + r.status);
      }
      if (r.status === 403) throw erreurTrad("acces", "HTTP 403");
      if (r.status === 429 || d.http === 429) throw erreurTrad("quota", "HTTP " + r.status);
      if (d.http === 400 || d.http === 401 || d.http === 403) throw erreurTrad("cle", "Google HTTP " + d.http);
      throw erreurTrad("service", "HTTP " + r.status);
    }
    let j; try { j = await r.json(); } catch (e) { throw erreurTrad("reponse", "JSON illisible"); }
    if (direct && j.data && Array.isArray(j.data.translations)) j = { t: j.data.translations.map(x => x.translatedText) };
    if (!Array.isArray(j.t) || j.t.length !== sources.length) throw erreurTrad("reponse", "nombre de textes différent");
    return j.t;
  }

  // Traduit une liste de chaînes HTML sources ; retourne une table source → traduction.
  async function traduireLot(lang, sources) {
    const forcees = (cfg().TRADUCTIONS_FORCEES || {})[lang] || {};
    const resultat = new Map(), aTraduire = [];
    for (const src of new Set(sources)) {
      const brut = enTexte(src).trim();
      const cle = hash(src);
      if (forcees[brut] !== undefined) resultat.set(src, echapper(forcees[brut]));
      else if (etat.memoire.has(lang + cle)) resultat.set(src, etat.memoire.get(lang + cle));
      else if (cacheDe(lang)[cle] !== undefined) { etat.memoire.set(lang + cle, cacheDe(lang)[cle]); resultat.set(src, cacheDe(lang)[cle]); }
      else aTraduire.push(src);
    }
    for (let i = 0; i < aTraduire.length;) {
      const lot = []; let n = 0;
      while (i < aTraduire.length && lot.length < TAILLE_LOT && n + aTraduire[i].length <= CARACTERES_LOT) { n += aTraduire[i].length; lot.push(aTraduire[i++]); }
      if (!lot.length) lot.push(aTraduire[i++]);                   // texte très long : envoyé seul
      if (etat.lang !== lang) throw erreurTrad("annule");        // langue changée : inutile de continuer (économise l'API)
      const sorties = await appelerRelais(lang, lot);
      lot.forEach((src, k) => { resultat.set(src, sorties[k]); cacheDe(lang)[hash(src)] = sorties[k]; etat.memoire.set(lang + hash(src), sorties[k]); });
      sauverCache(lang);
    }
    return resultat;
  }

  // ---------- Collecte des textes à traduire ----------
  function estBlocTraduisible(el) {
    if (!BLOCS.has(el.tagName)) return false;
    for (const d of el.querySelectorAll("*")) { if (!INLINES.has(d.tagName) || d.id) return false; }
    return true;
  }
  function collecter(el, unites) {
    if (el.nodeType !== 1 || IGNORES.has(el.tagName) || el.getAttribute("translate") === "no" || el.classList.contains("notranslate") || el.classList.contains("ph-langue")) return;
    for (const a of ATTRIBUTS) { const v = el.getAttribute(a); if (v && traduisible(v) && !(el.__phAttr && el.__phAttr[a] && el.__phAttr[a].sortie === v)) unites.push({ type: "attr", el, nom: a, src: echapper(v) }); }
    if (estBlocTraduisible(el)) {
      if (traduisible(el.textContent) && !(el.__phSortie !== undefined && el.__phSortie === el.innerHTML)) unites.push({ type: "html", el, src: el.innerHTML });
      return;
    }
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { if (traduisible(n.nodeValue) && !(n.__phSortie !== undefined && n.__phSortie === n.nodeValue)) unites.push({ type: "texte", n, src: echapper(n.nodeValue.trim()) }); }
      else collecter(n, unites);
    }
  }

  // ---------- Application / restauration ----------
  function appliquer(u, sortie) {
    if (u.type === "html") { if (u.el.__phSource === undefined || u.el.__phSortie !== u.el.innerHTML) u.el.__phSource = u.el.innerHTML; u.el.innerHTML = sortie; u.el.__phSortie = u.el.innerHTML; etat.registre.add(u.el); }
    else if (u.type === "texte") {
      const orig = u.n.nodeValue, lead = orig.match(/^\s*/)[0], trail = orig.match(/\s*$/)[0];
      u.n.__phSource = orig; u.n.nodeValue = lead + enTexte(sortie) + trail; u.n.__phSortie = u.n.nodeValue; etat.registre.add(u.n);
    } else {
      u.el.__phAttr = u.el.__phAttr || {}; const prec = u.el.__phAttr[u.nom];
      const val = enTexte(sortie); u.el.__phAttr[u.nom] = { source: prec && prec.sortie === u.el.getAttribute(u.nom) ? prec.source : u.el.getAttribute(u.nom), sortie: val };
      u.el.setAttribute(u.nom, val); etat.registre.add(u.el);
    }
  }
  function restaurer() {
    for (const o of etat.registre) {
      if (o.nodeType === 3) { if (o.__phSortie === o.nodeValue && o.__phSource !== undefined) o.nodeValue = o.__phSource; delete o.__phSource; delete o.__phSortie; continue; }
      if (o.__phSource !== undefined && o.__phSortie === o.innerHTML) o.innerHTML = o.__phSource;
      delete o.__phSource; delete o.__phSortie;
      if (o.__phAttr) { for (const [nom, v] of Object.entries(o.__phAttr)) if (o.getAttribute(nom) === v.sortie) o.setAttribute(nom, v.source); delete o.__phAttr; }
    }
    etat.registre.clear();
    if (document.__phTitre !== undefined) { document.title = document.__phTitre; delete document.__phTitre; }
  }

  function indicateur(actif) { document.documentElement.classList.toggle("ph-trad-en-cours", actif); }
  function message(texte) {
    let m = document.getElementById("ph-trad-message");
    if (!m) { m = document.createElement("div"); m.id = "ph-trad-message"; m.setAttribute("role", "status"); m.className = "ph-trad-message notranslate"; m.setAttribute("translate", "no"); document.body.appendChild(m); }
    m.textContent = texte; clearTimeout(m.__t); clearTimeout(m.__t2); m.classList.remove("ph-sortie"); m.hidden = false;
    // Disparition animée (animations.css : .ph-sortie, 260 ms) avant le masquage réel.
    m.__t = setTimeout(() => { m.classList.add("ph-sortie"); m.__t2 = setTimeout(() => { m.hidden = true; m.classList.remove("ph-sortie"); }, 280); }, 7000);
  }

  async function traduirePage() {
    if (etat.lang === "fr") return;
    if (etat.enCours) { etat.rebalayer = true; return; }
    if (etat.attente) return;                                        // un nouvel essai est déjà prévu
    etat.enCours = true; indicateur(true);
    const demandee = etat.lang;
    try {
      do {
        etat.rebalayer = false;
        const lang = etat.lang; if (lang === "fr") break;           // la langue peut changer à chaque tour
        protegerNom(document.body);                              // toujours avant de traduire
        const unites = []; collecter(document.body, unites);
        const titre = document.title; if (document.__phTitre === undefined && traduisible(titre)) unites.push({ type: "titre", src: echapper(titre) });
        if (!unites.length) break;
        const table = await traduireLot(lang, unites.map(u => u.src));
        if (etat.lang !== lang) { etat.rebalayer = true; continue; } // langue changée pendant l'attente : on recommence
        etat.observateur && etat.observateur.disconnect();
        for (const u of unites) {
          const s = table.get(u.src); if (s === undefined) continue;
          if (u.type === "titre") { document.__phTitre = document.title; document.title = enTexte(s); } else appliquer(u, s);
        }
        observer();
        etat.essais = 0;
      } while (etat.rebalayer);
    } catch (e) {
      if (e.code === "annule" || etat.lang !== demandee) { etat.rebalayer = false; etat.enCours = false; indicateur(false); return await traduirePage(); }
      console.warn("PSYCHO HUB — traduction indisponible [" + (e.code || "inconnue") + "] :", e.message);
      const definitif = e.code === "cle" || e.code === "acces";     // réglage à corriger : inutile d'insister
      if (!etat.essais) message((MESSAGES_ERREUR[e.code] || MESSAGES_ERREUR.inconnue) + (definitif ? "" : " Nouvel essai automatique en cours…"));
      if (!definitif) {
        const delai = Math.min(30000, 3000 * Math.pow(2, etat.essais++));
        etat.attente = setTimeout(() => { etat.attente = null; traduirePage(); }, delai);
      }
      observer();
    } finally { etat.enCours = false; indicateur(!!etat.attente); }
  }

  function observer() {
    if (!etat.observateur) {
      etat.observateur = new MutationObserver(() => { clearTimeout(etat.minuteur); etat.minuteur = setTimeout(traduirePage, 250); });
    }
    etat.observateur.observe(document.body, { childList: true, subtree: true, characterData: true });
    etat.observateur.takeRecords();                                 // ignore les modifications que nous venons de faire
  }

  // ---------- Nom du site : jamais traduit (relais, widget Google ou navigateur) ----------
  const NOM_SITE = /(PSYCHO[\s\u00a0]+HUB)/i;
  const exclu = "[translate=no], .notranslate, script, style, textarea, option, title, svg, [contenteditable=true]";
  function protegerNom(racine) {
    const marcheur = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT), noeuds = [];
    while (marcheur.nextNode()) {
      const n = marcheur.currentNode;
      if (NOM_SITE.test(n.nodeValue) && n.parentElement && !n.parentElement.closest(exclu)) noeuds.push(n);
    }
    for (const n of noeuds) {
      const groupe = document.createElement("bdi");                 // un seul élément : la mise en page ne change pas
      n.nodeValue.split(NOM_SITE).forEach((morceau, i) => {
        if (!(i % 2)) { groupe.append(morceau); return; }
        const nom = document.createElement("bdi");
        nom.className = "notranslate"; nom.setAttribute("translate", "no"); nom.textContent = morceau;
        groupe.append(nom);
      });
      n.replaceWith(groupe);
    }
  }
  function surveillerNom() {
    protegerNom(document.body);
    new MutationObserver(liste => liste.forEach(m => m.addedNodes.forEach(x => {
      const el = x.nodeType === 1 ? x : x.parentElement;
      if (el && el.isConnected) protegerNom(el);
    }))).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", surveillerNom);
  else surveillerNom();

  // ---------- API publique ----------
  function lire() {
    const p = new URLSearchParams(location.search).get("lang");
    if (p && (p === "fr" || LANGUES.includes(p))) { try { localStorage.setItem(CLE_STOCKAGE, p); } catch (e) {} return p; }
    try { const l = localStorage.getItem(CLE_STOCKAGE); if (l && LANGUES.includes(l)) return l; } catch (e) {}
    return "fr";
  }
  async function definir(lang) {
    if (lang !== "fr" && !LANGUES.includes(lang)) return;
    try { localStorage.setItem(CLE_STOCKAGE, lang); } catch (e) {}
    etat.lang = lang;
    clearTimeout(etat.attente); etat.attente = null; etat.essais = 0; indicateur(false);
    const bulle = document.getElementById("ph-trad-message"); if (bulle) bulle.hidden = true;
    const adresse = new URL(location.href);
    if (adresse.searchParams.has("lang")) { adresse.searchParams.delete("lang"); history.replaceState(history.state, "", adresse.href); }
    document.documentElement.lang = lang;
    etat.ecouteurs.forEach(f => f(lang));
    etat.observateur && etat.observateur.disconnect();
    restaurer();
    if (lang === "fr") return;
    observer(); await traduirePage();
  }
  window.addEventListener("online", () => { if (etat.attente) { clearTimeout(etat.attente); etat.attente = null; traduirePage(); } });
  function demarrer() {
    const lang = lire();
    etat.lang = lang; document.documentElement.lang = lang;
    if (lang === "fr") return;
    observer();
    setTimeout(traduirePage, 0);
  }

  window.PH_TRAD = { langues: ["fr"].concat(LANGUES), lang: () => etat.lang, definir, demarrer, surChangement: f => etat.ecouteurs.push(f), actif: modeActif };
})();
