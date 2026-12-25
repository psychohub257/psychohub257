// Mode GRATUIT (par défaut, sans clé) : bascule vers https://<site>.translate.goog
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); let ko = 0; const t = (n, ok, d = "") => { if (!ok) ko++; console.log(ok ? "OK " : "KO ", n, d); };
  const p = await b.newPage(); const e = []; p.on("pageerror", x => e.push(x.message));
  await p.goto("http://localhost:8102/pages/faq.html");
  const r = await p.evaluate(() => {
    const L = (h, path = "/pages/faq.html", search = "", hash = "") => ({ protocol: "https:", hostname: h, pathname: path, search, hash });
    return {
      a: PH_TRAD.urlNavigateur("rw", L("psychohub.bi", "/pages/faq.html", "?x=1", "#q")),
      b: PH_TRAD.urlNavigateur("sw", L("www.psychohub.bi", "/")),
      c: PH_TRAD.urlNavigateur("rn", L("mon-site.example.org", "/pages/annuaire.html")),
      retour: PH_TRAD.urlNavigateur("fr", L("psychohub-bi.translate.goog", "/pages/faq.html", "?x=1&_x_tr_sl=fr&_x_tr_tl=rw&_x_tr_hl=fr&_x_tr_pto=wapp", "#q")),
      retourTiret: PH_TRAD.urlNavigateur("fr", L("mon--site-example-org.translate.goog", "/")),
      changer: PH_TRAD.urlNavigateur("sw", L("psychohub-bi.translate.goog", "/pages/faq.html", "?_x_tr_sl=fr&_x_tr_tl=rw")),
      local: PH_TRAD.urlNavigateur("rw", { protocol: "http:", hostname: "localhost", pathname: "/", search: "", hash: "" }),
      file: PH_TRAD.urlNavigateur("rw", { protocol: "file:", hostname: "", pathname: "/x", search: "", hash: "" }),
      actif: PH_TRAD.actif(),
    };
  });
  t("psychohub.bi → translate.goog", r.a === "https://psychohub-bi.translate.goog/pages/faq.html?x=1&_x_tr_sl=fr&_x_tr_tl=rw&_x_tr_hl=fr&_x_tr_pto=wapp#q", r.a);
  t("www.psychohub.bi", r.b === "https://www-psychohub-bi.translate.goog/?_x_tr_sl=fr&_x_tr_tl=sw&_x_tr_hl=fr&_x_tr_pto=wapp", r.b);
  t("tiret dans le domaine doublé", /^https:\/\/mon--site-example-org\.translate\.goog\/pages\/annuaire\.html\?_x_tr_sl=fr&_x_tr_tl=rn/.test(r.c), r.c);
  t("retour au français → site d'origine, paramètres nettoyés", r.retour === "https://psychohub.bi/pages/faq.html?x=1#q", r.retour);
  t("retour : tiret restauré", r.retourTiret === "https://mon-site.example.org/", r.retourTiret);
  t("changer de langue sur le proxy", /^https:\/\/psychohub-bi\.translate\.goog\/pages\/faq\.html\?_x_tr_sl=fr&_x_tr_tl=sw/.test(r.changer) && !/rw/.test(r.changer), r.changer);
  t("localhost / file:// → impossible (null)", r.local === null && r.file === null);
  t("mode gratuit actif par défaut", r.actif === false);
  // clic réel : redirection interceptée pour un site « public » simulé
  await p.evaluate(() => { PH_TRAD._loc = { protocol: "https:", hostname: "psychohub.bi", pathname: "/pages/faq.html", search: "", hash: "" }; });
  const nav = p.waitForRequest(q => q.url().includes("translate.goog"), { timeout: 3000 }).catch(() => null);
  await p.route("https://*.translate.goog/**", rt => rt.fulfill({ body: "<html>ok</html>", contentType: "text/html" }));
  await p.click("#ph-langue-bouton"); await p.click('[data-lang="rw"]');
  const q = await nav; t("clic RW → navigation vers translate.goog", !!q && /psychohub-bi\.translate\.goog.*_x_tr_tl=rw/.test(q.url()), q && q.url());
  // localhost : message explicatif, page conservée en français
  const p2 = await b.newPage(); await p2.goto("http://localhost:8102/pages/faq.html"); await p2.click("#ph-langue-bouton"); await p2.click('[data-lang="sw"]'); await p2.waitForTimeout(300);
  t("localhost : message explicatif", /Traduire/.test(await p2.evaluate(() => (document.getElementById("ph-trad-message") || {}).textContent || "")) && (await p2.evaluate(() => document.documentElement.lang)) === "fr");
  // page « traduite » simulée : langue lue dans l'adresse, menu à jour
  const p3 = await b.newPage(); await p3.route("https://psychohub-bi.translate.goog/**", async rt => { const u = new URL(rt.request().url()); const r = await fetch("http://localhost:8102" + u.pathname); rt.fulfill({ status: r.status, body: Buffer.from(await r.arrayBuffer()), contentType: u.pathname.endsWith(".js") ? "text/javascript" : u.pathname.endsWith(".css") ? "text/css" : "text/html" }); });
  await p3.goto("https://psychohub-bi.translate.goog/pages/faq.html?_x_tr_sl=fr&_x_tr_tl=rw").catch(() => {}); await p3.waitForTimeout(800);
  const m = await p3.evaluate(() => ({ code: (document.getElementById("ph-langue-code") || {}).textContent, ph: typeof PH_TRAD !== "undefined" && PH_TRAD.lang() }));
  t("page translate.goog : langue RW reconnue", m.ph === "rw" && m.code === "RW", JSON.stringify(m));
  t("aucune erreur JS", e.length === 0, e.join());
  await b.close(); process.exit(ko ? 1 : 0);
})();
