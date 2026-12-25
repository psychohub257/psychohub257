#!/usr/bin/env node
/*
  PSYCHO HUB — Test de sécurité du serveur local d'administration.
  Lance le serveur sur un port libre et vérifie qu'il refuse les requêtes dangereuses
  (traversée de chemin, URL mal formée, hôte forgé, écriture depuis un autre site, chemin
  hors liste). N'écrit AUCUN fichier du projet.   Usage : node tools/admin-server/test_server.js
*/
"use strict";
const http = require("http");
const path = require("path");
const { spawn } = require("child_process");

const PORT = 20000 + Math.floor(Math.random() * 20000);
const srv = spawn(process.execPath, [path.join(__dirname, "server.js"), String(PORT)], { stdio: "ignore" });
let ko = 0;

function req(opts, corps) {
  return new Promise(resolve => {
    const r = http.request(Object.assign({ host: "127.0.0.1", port: PORT, method: "GET" }, opts), res => {
      let d = ""; res.on("data", c => d += c); res.on("end", () => resolve({ status: res.statusCode, body: d }));
    });
    r.on("error", e => resolve({ status: 0, body: String(e.message) }));
    if (corps) r.write(corps);
    r.end();
  });
}
function t(nom, ok, d) { if (!ok) ko++; console.log((ok ? "OK " : "KO ") + nom + (d ? "  → " + d : "")); }
const J = { "Content-Type": "application/json" };

(async () => {
  await new Promise(r => setTimeout(r, 900));
  let r = await req({ path: "/__admin_api__/ping" });                       t("ping", r.status === 200 && /PSYCHO HUB/.test(r.body));
  r = await req({ path: "/" });                                             t("page d'accueil servie", r.status === 200);
  r = await req({ path: "/%E0%A4%A" });                                     t("URL mal formée refusée (400)", r.status === 400, r.status);
  r = await req({ path: "/__admin_api__/ping" });                           t("le serveur survit à l'URL mal formée", r.status === 200);
  r = await req({ path: "/index.html%00.js" });                             t("octet nul refusé (400)", r.status === 400, r.status);
  r = await req({ path: "/../../../../etc/passwd" });                       t("traversée de chemin refusée", r.status === 403 || r.status === 404, r.status);
  r = await req({ path: "/__admin_api__/ping", headers: { Host: "evil.example" } }); t("hôte forgé refusé (403)", r.status === 403, r.status);
  const charge = JSON.stringify({ path: "assets/js/data/faq-data.js", content: "/*X*/" });
  r = await req({ path: "/__admin_api__/save", method: "POST", headers: Object.assign({ Origin: "https://evil.example" }, J) }, charge);
  t("écriture depuis un autre site refusée (403)", r.status === 403, r.status);
  r = await req({ path: "/__admin_api__/save", method: "POST", headers: { "Content-Type": "text/plain" } }, charge);
  t("écriture « text/plain » refusée (403)", r.status === 403, r.status);
  r = await req({ path: "/__admin_api__/save", method: "POST", headers: J }, JSON.stringify({ path: "index.html", content: "x" }));
  t("fichier hors liste autorisée refusé (403)", r.status === 403, r.status);
  r = await req({ path: "/__admin_api__/save", method: "POST", headers: J }, JSON.stringify({ path: "../../tmp/x", content: "x" }));
  t("chemin avec « .. » refusé (403)", r.status === 403, r.status);
  r = await req({ path: "/__admin_api__/save", method: "POST", headers: J }, "null");
  t("corps « null » refusé (400)", r.status === 400, r.status);
  r = await req({ path: "/__admin_api__/save", method: "POST", headers: J }, "{x");
  t("JSON invalide refusé (400)", r.status === 400, r.status);
  r = await req({ path: "/index.html", method: "DELETE" });                 t("méthode DELETE refusée (405)", r.status === 405, r.status);
  srv.kill();
  console.log("\n" + (ko ? ko + " échec(s)." : "Tous les tests de sécurité du serveur sont passés."));
  process.exit(ko ? 1 : 0);
})();
