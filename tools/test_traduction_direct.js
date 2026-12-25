// Mode direct : TRADUCTION_CLE_GOOGLE → appel de l'API Google Translate v2 (simulée ici).
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); let ko = 0; const t = (n, ok, d = "") => { if (!ok) ko++; console.log(ok ? "OK " : "KO ", n, d); };
  for (const [nom, st, motif] of [["ok", 200, null], ["clé refusée", 403, /clé API/], ["quota", 429, /Limite/]]) {
    const p = await b.newPage(); let req = null;
    await p.route("https://translation.googleapis.com/**", r => { if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" } });
      const d = JSON.parse(r.request().postData()); req = { url: r.request().url(), d };
      r.fulfill({ status: st, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(st === 200 ? { data: { translations: d.q.map(x => ({ translatedText: "[rw]" + x })) } } : { error: { message: "x" } }) }); });
    await p.goto("http://localhost:8102/pages/faq.html"); await p.evaluate(() => { PH_CONFIG.TRADUCTION_CLE_GOOGLE = "AIzaTEST"; });
    await p.click("#ph-langue-bouton"); await p.click('[data-lang="rw"]'); await p.waitForTimeout(1500);
    const m = await p.evaluate(() => ({ n: (document.body.innerText.match(/\[rw\]/g) || []).length, msg: (document.getElementById("ph-trad-message") || {}).textContent || "" }));
    if (!motif) t("direct : traduit via Google v2", m.n > 5 && req && /key=AIzaTEST/.test(req.url) && req.d.source === "fr" && req.d.target === "rw" && req.d.format === "html", JSON.stringify({ n: m.n }));
    else t("direct : erreur " + nom, motif.test(m.msg), m.msg);
    await p.close(); }
  await b.close(); process.exit(ko ? 1 : 0);
})();
