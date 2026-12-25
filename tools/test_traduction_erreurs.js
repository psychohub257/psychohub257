// Tests de robustesse de la traduction : changement rapide de langue, cache par langue, messages d'erreur précis, mode de secours.
const { chromium } = require("playwright");
const U = "http://localhost:8102/pages/faq.html";
(async () => {
  const b = await chromium.launch(); let ko = 0; const t = (n, ok, d = "") => { if (!ok) ko++; console.log(ok ? "OK " : "KO ", n, d); };
  const mock = (p, fn) => p.route("https://mock.test/**", async r => {
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" } });
    const d = JSON.parse(r.request().postData()); await fn(r, d); });
  const rep = (r, body, status = 200) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
  const ouvre = async (p, lang) => { await p.click("#ph-langue-bouton"); await p.click(`[data-lang="${lang}"]`); };

  // 1. changement rapide (lent) : la dernière langue choisie doit gagner, sans mélange
  { const p = await b.newPage(); const e = []; p.on("pageerror", x => e.push(x.message));
    await mock(p, async (r, d) => { await new Promise(s => setTimeout(s, d.target === "rw" ? 1200 : 100)); rep(r, { t: d.q.map(x => "[" + d.target + "]" + x) }); });
    await p.goto(U); await p.evaluate(() => { PH_CONFIG.TRADUCTION_URL = "https://mock.test/t"; });
    await ouvre(p, "rw"); await p.waitForTimeout(200); await ouvre(p, "sw"); await p.waitForTimeout(3000);
    const n = await p.evaluate(() => ({ rw: (document.body.innerText.match(/\[rw\]/g) || []).length, sw: (document.body.innerText.match(/\[sw\]/g) || []).length, code: document.getElementById("ph-langue-code").textContent }));
    t("changement rapide rw→sw : seule sw appliquée", n.sw > 5 && n.rw === 0 && n.code === "SW", JSON.stringify(n) + e.join());
    const cache = await p.evaluate(() => ({ rw: Object.values(JSON.parse(localStorage.getItem("phtr:v1:rw") || "{}")).some(v => !v.startsWith("[rw]")), sw: Object.values(JSON.parse(localStorage.getItem("phtr:v1:sw") || "{}")).some(v => !v.startsWith("[sw]")) }));
    t("caches séparés par langue (aucun mélange)", !cache.rw && !cache.sw, JSON.stringify(cache));
    await ouvre(p, "en"); await p.waitForTimeout(800); await ouvre(p, "rw"); await p.waitForTimeout(2500);
    t("enchaînement sw→en→rw", await p.evaluate(() => /\[rw\]/.test(document.body.innerText) && !/\[sw\]|\[en\]/.test(document.body.innerText)));
    await p.close(); }

  // 2. messages d'erreur spécifiques
  const cas = [
    ["acces (403)", async r => r.fulfill({ status: 403, headers: { "access-control-allow-origin": "*" }, body: "x" }), /pas autorisée/],
    ["quota (429)", async r => rep(r, { erreur: "google", http: 429 }, 429), /Limite de traduction/],
    ["clé Google (502/403)", async r => rep(r, { erreur: "google", http: 403 }, 502), /clé API/],
    ["service (500)", async r => r.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, body: "x" }), /rencontré une erreur/],
    ["réponse invalide", async r => rep(r, { t: ["un seul"] }), /inattendue/],
    ["réseau injoignable", async r => r.abort(), /injoignable/],
  ];
  for (const [nom, fn, motif] of cas) {
    const p = await b.newPage(); await mock(p, (r) => fn(r)); await p.goto(U); await p.evaluate(() => { PH_CONFIG.TRADUCTION_URL = "https://mock.test/t"; });
    await ouvre(p, "rn"); await p.waitForTimeout(1200);
    const m = await p.evaluate(() => (document.getElementById("ph-trad-message") || {}).textContent || "");
    t("message " + nom, motif.test(m), m); await p.close(); }
  { const c = await b.newContext(); const p = await c.newPage(); await p.goto(U); await p.evaluate(() => { PH_CONFIG.TRADUCTION_URL = "https://mock.test/t"; });
    await c.setOffline(true); await ouvre(p, "rn"); await p.waitForTimeout(800);
    t("message hors ligne", /connexion Internet/.test(await p.evaluate(() => (document.getElementById("ph-trad-message") || {}).textContent || ""))); await c.close(); }

  // 3. réessai après erreur : le relais revient → la traduction s'applique
  { const p = await b.newPage(); let ok = false; await mock(p, (r, d) => ok ? rep(r, { t: d.q.map(x => "[rn]" + x) }) : rep(r, {}, 500)); await p.goto(U); await p.evaluate(() => { PH_CONFIG.TRADUCTION_URL = "https://mock.test/t"; });
    await ouvre(p, "rn"); await p.waitForTimeout(800); ok = true; await ouvre(p, "en"); await p.waitForTimeout(300); await ouvre(p, "rn"); await p.waitForTimeout(1500);
    t("reprise après panne", await p.evaluate(() => /\[rn\]/.test(document.body.innerText))); await p.close(); }

  // 4. mode de secours (sans TRADUCTION_URL) : 2e changement de langue = rechargement avec le bon cookie
  { const c = await b.newContext(); const p = await c.newPage(); await p.route("https://translate.google.com/**", r => r.abort());
    await p.goto(U); await ouvre(p, "en"); await p.waitForTimeout(600);
    const msg = await p.evaluate(() => (document.getElementById("ph-trad-message") || {}).textContent || "");
    t("secours : message widget indisponible", /traduction directe de votre navigateur/.test(msg), msg);
    await Promise.all([p.waitForNavigation(), ouvre(p, "rn")]);
    const ck = (await c.cookies()).find(x => x.name === "googtrans");
    t("secours : 2e langue → rechargement + cookie rn", !!ck && /rn$/.test(ck.value) && await p.evaluate(() => document.documentElement.lang) === "rn", ck && ck.value); await c.close(); }
  await b.close(); process.exit(ko ? 1 : 0);
})();
