const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const pages = ["index.html","pages/actualites.html","pages/evenements.html","pages/evenement.html?id=evt-01","pages/annuaire.html","pages/structure.html?id=1","pages/faq.html","pages/contact.html","pages/services.html","pages/a-propos.html","pages/mentions.html"];
  for (const u of pages) {
    const p = await b.newPage(); const errs = []; let appels = 0, cibles = new Set();
    p.on("pageerror", e => errs.push(e.message));
    await p.route("https://mock.test/**", async r => { if (r.request().method()==="OPTIONS") return r.fulfill({status:204,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"content-type"}});
      const d = JSON.parse(r.request().postData()); appels++; cibles.add(d.target);
      r.fulfill({ contentType:"application/json", headers:{"access-control-allow-origin":"*"}, body: JSON.stringify({ t: d.q.map(x => x.replace(/>([^<]+)</g,(m,t)=>">["+d.target+"]"+t+"<").replace(/^([^<][^<]*)/,"["+d.target+"]$1")) }) }); });
    await p.goto("http://localhost:8102/"+u); await p.waitForTimeout(800);
    const avant = await p.evaluate(() => document.body.innerText);
    await p.evaluate(() => { PH_CONFIG.TRADUCTION_URL = "https://mock.test/tr"; });
    await p.click("#ph-langue-bouton"); await p.click('[data-lang="rw"]'); await p.waitForTimeout(1500);
    const t = await p.evaluate(() => ({ n: (document.body.innerText.match(/\[rw\]/g)||[]).length, lang: document.documentElement.lang, brand: document.body.innerText.includes("PSYCHO HUB"), code: document.getElementById("ph-langue-code").textContent }));
    await p.click("#ph-langue-bouton"); await p.click('[data-lang="fr"]'); await p.waitForTimeout(600);
    const apres = await p.evaluate(() => document.body.innerText);
    const ok = t.n > 5 && t.lang==="rw" && t.code==="RW" && avant===apres && !errs.length;
    if (!ok) bad++;
    console.log(ok?"OK ":"KO ", u, JSON.stringify(t), "restore="+(avant===apres), "appels="+appels, errs.join("|"));
    await p.close();
  }
  // contenu dynamique + indisponibilité du relais
  const p = await b.newPage(); await p.goto("http://localhost:8102/pages/evenements.html");
  await p.route("https://down.test/**", r => r.abort());
  await p.evaluate(() => { PH_CONFIG.TRADUCTION_URL = "https://down.test/x"; }); await p.click("#ph-langue-bouton"); await p.click('[data-lang="sw"]'); await p.waitForTimeout(1500);
  const msg = await p.evaluate(() => (document.getElementById("ph-trad-message")||{}).textContent);
  console.log("relais KO →", msg, "| fr conservé:", await p.evaluate(()=>document.body.innerText.includes("Événements")));
  await b.close(); process.exit(bad?1:0);
})();
