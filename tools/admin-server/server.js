#!/usr/bin/env node
/*
  PSYCHO HUB — Serveur local optionnel pour l'Administration (B3)
  ======================================================================
  Ce petit serveur statique (Node.js pur, AUCUNE dépendance à installer)
  sert l'intégralité du site PSYCHO HUB et ajoute une seule route d'API
  qui permet à l'Administration (admin/index.html) d'enregistrer ses
  modifications DIRECTEMENT dans les fichiers de code du projet, au lieu
  de passer par le bouton « Télécharger » puis un remplacement manuel.

  C'est entièrement OPTIONNEL. Le site et l'Administration fonctionnent
  très bien sans ce serveur (ouverture directe du fichier, ou n'importe
  quel serveur statique) : dans ce cas, l'Administration continue à
  proposer le téléchargement manuel des fichiers régénérés, comme avant.
  Ce serveur n'ajoute une option supplémentaire QUE lorsqu'il est détecté
  en cours d'exécution (voir admin/assets/js/admin-server-bridge.js).

  Démarrage :
      node tools/admin-server/server.js
      → puis ouvrir http://localhost:8787/        (site public)
      → et       http://localhost:8787/admin/     (administration)

  Port personnalisé :
      PORT=4000 node tools/admin-server/server.js
      node tools/admin-server/server.js 4000

  Sécurité : ce serveur n'écoute QUE sur 127.0.0.1 (jamais accessible
  depuis le réseau) et n'autorise l'écriture que sur une liste explicite
  de fichiers de données connus (voir ALLOWLIST ci-dessous) — aucun autre
  chemin ne peut être créé, modifié ou écrasé via l'API. Il est prévu pour
  un usage local, pendant que vous travaillez sur le contenu du site, pas
  pour héberger le site en production (voir docs/A-PERSONNALISER.md).
  ======================================================================
*/
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const url = require("url");

const RACINE = path.resolve(__dirname, "..", "..");
const PORT = Number(process.argv[2] || process.env.PORT || 8787);

// Liste exacte des fichiers que l'Administration est autorisée à écrire.
// Doit rester synchronisée avec PHA.FILES (admin/assets/js/admin-schema.js) :
// un chemin absent d'ici est TOUJOURS refusé, quelle que soit la requête.
const ALLOWLIST = [
  "assets/js/data/structures.js",
  "assets/js/data/actualites.js",
  "assets/js/data/evenements.js",
  "assets/js/data/services-data.js",
  "assets/js/data/faq-data.js",
  "assets/js/data/communes.js",
  "assets/js/data/site-index.js",
  "assets/js/data/assistant-kb.js",
  "assets/js/config.js"
];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf"
};

function envoyerJson(res, code, data) {
  const corps = JSON.stringify(data);
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(corps)
  });
  res.end(corps);
}

function lireCorps(req, limiteOctets) {
  return new Promise(function (resolve, reject) {
    let total = 0;
    const morceaux = [];
    req.on("data", function (chunk) {
      total += chunk.length;
      if (total > limiteOctets) {
        reject(new Error("Corps de requête trop volumineux."));
        req.destroy();
        return;
      }
      morceaux.push(chunk);
    });
    req.on("end", function () { resolve(Buffer.concat(morceaux).toString("utf-8")); });
    req.on("error", reject);
  });
}

function gererPing(req, res) {
  envoyerJson(res, 200, { ok: true, projet: "PSYCHO HUB", racine: RACINE, heure: new Date().toISOString() });
}

function gererSave(req, res) {
  lireCorps(req, 5 * 1024 * 1024).then(function (texte) {
    let payload;
    try { payload = JSON.parse(texte); } catch (e) {
      return envoyerJson(res, 400, { ok: false, erreur: "JSON invalide." });
    }
    if (!payload || typeof payload !== "object") return envoyerJson(res, 400, { ok: false, erreur: "Corps de requête invalide." });
    const chemin = typeof payload.path === "string" ? payload.path.replace(/^\/+/, "") : "";
    const contenu = payload.content;
    if (typeof contenu !== "string") {
      return envoyerJson(res, 400, { ok: false, erreur: "Champ « content » manquant ou invalide." });
    }
    if (ALLOWLIST.indexOf(chemin) === -1) {
      return envoyerJson(res, 403, { ok: false, erreur: "Chemin non autorisé : " + chemin });
    }
    const chdestination = path.join(RACINE, chemin);
    // Garde-fou supplémentaire contre toute tentative de remontée de
    // répertoire (../..), même si ALLOWLIST ci-dessus l'empêche déjà.
    if (!chdestination.startsWith(RACINE + path.sep)) {
      return envoyerJson(res, 403, { ok: false, erreur: "Chemin invalide." });
    }
    fs.mkdir(path.dirname(chdestination), { recursive: true }, function (erreurDossier) {
      if (erreurDossier) return envoyerJson(res, 500, { ok: false, erreur: erreurDossier.message });
      fs.writeFile(chdestination, contenu, "utf-8", function (erreurEcriture) {
        if (erreurEcriture) return envoyerJson(res, 500, { ok: false, erreur: erreurEcriture.message });
        envoyerJson(res, 200, { ok: true, path: chemin, octets: Buffer.byteLength(contenu, "utf-8") });
      });
    });
  }).catch(function (e) {
    envoyerJson(res, 400, { ok: false, erreur: e.message });
  });
}

function servirFichierStatique(req, res, pathname) {
  let chemin;
  try { chemin = decodeURIComponent(pathname); } catch (e) {
    // URL mal formée (ex. « %E0%A4%A ») : on répond 400 au lieu de faire tomber le serveur.
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" }); res.end("Requête invalide");
    return;
  }
  if (chemin.indexOf("\0") !== -1) { res.writeHead(400); res.end("Requête invalide"); return; }
  if (chemin.endsWith("/")) chemin += "index.html";
  const cible = path.normalize(path.join(RACINE, chemin));
  if (!cible.startsWith(RACINE + path.sep) && cible !== RACINE) {
    res.writeHead(403); res.end("Interdit");
    return;
  }
  fs.stat(cible, function (err, stats) {
    if (err || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 — Fichier introuvable : " + chemin);
      return;
    }
    const ext = path.extname(cible).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Content-Length": stats.size });
    fs.createReadStream(cible).pipe(res);
  });
}

// Hôtes acceptés : uniquement cet ordinateur. Bloque les attaques « DNS rebinding » (un site
// étranger qui ferait pointer son nom de domaine vers 127.0.0.1).
const HOTES_AUTORISES = ["localhost:" + PORT, "127.0.0.1:" + PORT];

function hoteAutorise(req) {
  return HOTES_AUTORISES.indexOf(String(req.headers.host || "").toLowerCase()) !== -1;
}

// Pour l'écriture : l'origine (si présente) doit être ce même serveur, et le contenu doit être du JSON.
// Un site étranger ne peut donc pas écrire dans vos fichiers via votre navigateur (CSRF).
function ecritureAutorisee(req) {
  const origine = req.headers.origin;
  if (origine && HOTES_AUTORISES.map(function (h) { return "http://" + h; }).indexOf(String(origine).toLowerCase()) === -1) return false;
  return /^application\/json\b/i.test(String(req.headers["content-type"] || ""));
}

const serveur = http.createServer(function (req, res) {
  try { traiterRequete(req, res); } catch (e) {
    console.error("Erreur inattendue :", e && e.message);
    if (!res.headersSent) { res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" }); }
    res.end("Erreur interne");
  }
});

function traiterRequete(req, res) {
  if (!hoteAutorise(req)) { res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" }); res.end("Hôte non autorisé"); return; }
  const demande = url.parse(req.url);
  // Toutes les routes d'API vivent sous /__admin_api__/ pour ne jamais
  // entrer en conflit avec un vrai fichier ou dossier du projet.
  if (demande.pathname === "/__admin_api__/ping") {
    return gererPing(req, res);
  }
  if (demande.pathname === "/__admin_api__/save" && req.method === "POST") {
    if (!ecritureAutorisee(req)) return envoyerJson(res, 403, { ok: false, erreur: "Origine ou type de contenu non autorisé." });
    return gererSave(req, res);
  }
  if (demande.pathname.indexOf("/__admin_api__/") === 0) {
    return envoyerJson(res, 404, { ok: false, erreur: "Route d'API inconnue." });
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405); res.end("Méthode non autorisée");
    return;
  }
  servirFichierStatique(req, res, demande.pathname);
}

serveur.on("clientError", function (err, socket) { try { socket.end("HTTP/1.1 400 Bad Request\r\n\r\n"); } catch (e) { /* rien */ } });

serveur.listen(PORT, "127.0.0.1", function () {
  console.log("");
  console.log("  PSYCHO HUB — serveur local démarré");
  console.log("  ----------------------------------------------------");
  console.log("  Site public     : http://localhost:" + PORT + "/");
  console.log("  Administration  : http://localhost:" + PORT + "/admin/");
  console.log("  (Ctrl+C pour arrêter — accessible uniquement depuis cet ordinateur)");
  console.log("");
});
