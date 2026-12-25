/*
  PSYCHO HUB — Relais de traduction (Cloudflare Worker)
  ----------------------------------------------------
  Rôle : le site envoie des textes français, ce relais les traduit avec l'API officielle
  Google Cloud Translation (v3 « Advanced », modèle neuronal NMT, qui supporte en, rn, rw, sw),
  garde le résultat en cache (KV) et protège votre clé (jamais visible dans le site).

  Variables à définir (voir README.md) :
    GOOGLE_API_KEY   (secret)  clé API Google Cloud restreinte à « Cloud Translation API »
    GOOGLE_PROJECT   (texte)   identifiant du projet Google Cloud
    ORIGINES         (texte)   sites autorisés, séparés par des virgules, ex : https://psychohub.bi
    TRADUCTIONS      (KV)      espace de cache (optionnel mais recommandé)
    MODELES_LLM      (texte, optionnel) langues à envoyer au modèle génératif de Google
                     (ex : "en,sw") si votre projet y a accès ; sinon laissez vide = NMT.
*/
const CIBLES = ["en", "rn", "rw", "sw"];
const MAX_TEXTES = 60, MAX_CARACTERES = 20000;

export default {
  async fetch(req, env) {
    const origine = req.headers.get("Origin") || "";
    const autorisees = (env.ORIGINES || "").split(",").map(s => s.trim()).filter(Boolean);
    const ok = !autorisees.length || autorisees.includes(origine);
    const cors = { "Access-Control-Allow-Origin": ok ? (origine || "*") : "null", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin" };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST" || !ok) return new Response("Interdit", { status: 403, headers: cors });
    try {
      const { target, q } = await req.json();
      if (!CIBLES.includes(target) || !Array.isArray(q) || !q.length || q.length > MAX_TEXTES || q.join("").length > MAX_CARACTERES) return new Response("Requête invalide", { status: 400, headers: cors });
      const sortie = new Array(q.length), manquants = [];
      for (let i = 0; i < q.length; i++) {
        const cle = `${target}:${await sha(String(q[i]))}`;
        const c = env.TRADUCTIONS ? await env.TRADUCTIONS.get(cle) : null;
        if (c !== null) sortie[i] = c; else manquants.push({ i, cle });
      }
      if (manquants.length) {
        const llm = (env.MODELES_LLM || "").split(",").map(s => s.trim()).includes(target);
        const url = `https://translation.googleapis.com/v3/projects/${env.GOOGLE_PROJECT}/locations/${llm ? "us-central1" : "global"}:translateText?key=${env.GOOGLE_API_KEY}`;
        const corps = { contents: manquants.map(m => q[m.i]), mimeType: "text/html", sourceLanguageCode: "fr", targetLanguageCode: target };
        if (llm) corps.model = `projects/${env.GOOGLE_PROJECT}/locations/us-central1/models/general/translation-llm`;
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
        if (!r.ok) return new Response(JSON.stringify({ erreur: "google", http: r.status }), { status: r.status === 429 ? 429 : 502, headers: { ...cors, "Content-Type": "application/json" } });
        const j = await r.json();
        const tr = j.translations || [];
        if (tr.length !== manquants.length) return new Response("Réponse inattendue", { status: 502, headers: cors });
        for (let k = 0; k < manquants.length; k++) {
          const t = tr[k].translatedText; sortie[manquants[k].i] = t;
          if (env.TRADUCTIONS) await env.TRADUCTIONS.put(manquants[k].cle, t, { expirationTtl: 60 * 60 * 24 * 90 });   // 90 jours : suit les évolutions de Google
        }
      }
      return new Response(JSON.stringify({ t: sortie }), { headers: { ...cors, "Content-Type": "application/json" } });
    } catch (e) { return new Response("Erreur", { status: 500, headers: cors }); }
  }
};
async function sha(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
