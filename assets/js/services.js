/* PSYCHO HUB — Remplit les listes dynamiques de la page Services. */
(function () {
  "use strict";

  // Pour PERSONNALISER les images : voir le champ "image" documenté en tête
  // de assets/js/data/services-data.js. Tant qu'il est laissé vide, un
  // visuel par défaut (pictogramme sur fond coloré) est affiché à la place.
  // (phMediaHtml est une fonction partagée, définie dans assets/js/utils.js.)

  function carteSimple(titre, metaHtml, texte, image, emoji, degrade) {
    return `<article class="ph-carte">
      ${phMediaHtml(image, emoji, degrade)}
      <div class="ph-carte__corps">
        <span class="ph-carte__meta">${metaHtml}</span>
        <h3 class="ph-carte__titre">${phEscapeHtml(titre)}</h3>
        <p class="ph-carte__texte">${phEscapeHtml(texte)}</p>
      </div>
    </article>`;
  }

  function remplirArticles() {
    const cible = document.getElementById("ph-liste-articles");
    if (!cible || typeof PSYCHOHUB_ARTICLES === "undefined") return;
    cible.innerHTML = PSYCHOHUB_ARTICLES
      .map(a => carteSimple(a.titre, phFormatDateFr(a.date), a.resume, a.image, "newspaper", "linear-gradient(135deg, var(--ph-vert), var(--ph-vert-fonce))"))
      .join("");
  }

  function remplirPodcasts() {
    const cible = document.getElementById("ph-liste-podcasts");
    if (!cible || typeof PSYCHOHUB_PODCASTS === "undefined") return;
    cible.innerHTML = PSYCHOHUB_PODCASTS.map(p => {
      const estVideo = p.type === "video";
      const icone = (estVideo ? phIcon("film", { taille: 14 }) : phIcon("mic", { taille: 14 })) + " " + (estVideo ? "Vidéo" : "Podcast");
      const degrade = estVideo ? "linear-gradient(135deg, var(--ph-orange), var(--ph-orange-fonce))" : "linear-gradient(135deg, var(--ph-vert), var(--ph-vert-fonce))";
      return carteSimple(p.titre, `${icone} · ${phEscapeHtml(p.invite)}`, p.description, p.image, estVideo ? "film" : "mic", degrade);
    }).join("");
  }

  function remplirFilActualites() {
    const cible = document.getElementById("ph-fil-actualites");
    if (!cible || typeof PSYCHOHUB_ACTUALITES === "undefined") return;
    const recentes = [...PSYCHOHUB_ACTUALITES].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
    cible.innerHTML = `<ul class="ph-pied__liste" style="gap:var(--ph-espace-3);">` + recentes.map(a => `
      <li>
        <a href="actualite.html?id=${encodeURIComponent(a.id)}" style="color:var(--ph-encre); font-weight:600;">${phEscapeHtml(a.titre)}</a>
        <span style="color:var(--ph-encre-faible); font-size:var(--ph-taille-xs);"> — ${phFormatDateFr(a.date)}</span>
      </li>`).join("") + `</ul>`;
  }

  function remplirConferences() {
    const cible = document.getElementById("ph-liste-conferences");
    if (!cible || typeof PSYCHOHUB_CONFERENCES === "undefined") return;
    cible.innerHTML = PSYCHOHUB_CONFERENCES
      .map(c => carteSimple(c.titre, `${phFormatDateFr(c.date)} · ${phEscapeHtml(c.lieu)}`, c.description, c.image, "calendar", "linear-gradient(135deg, var(--ph-orange), var(--ph-orange-fonce))"))
      .join("");
  }

  function remplirAteliers() {
    const cible = document.getElementById("ph-liste-ateliers");
    if (!cible || typeof PSYCHOHUB_ATELIERS === "undefined") return;
    cible.innerHTML = PSYCHOHUB_ATELIERS.map(a => `
      <article class="ph-carte">
        ${phMediaHtml(a.image, "puzzle", "linear-gradient(135deg, var(--ph-vert-fonce), var(--ph-encre))")}
        <div class="ph-carte__corps">
          <span class="ph-carte__meta">${phEscapeHtml(a.type)} · ${phFormatDateFr(a.date)} · ${phEscapeHtml(a.lieu)}</span>
          <h3 class="ph-carte__titre">${phEscapeHtml(a.titre)}</h3>
          <p class="ph-carte__texte">${phEscapeHtml(a.description)}</p>
          <p class="ph-carte__texte" style="font-weight:600;">${phEscapeHtml(a.modalites)}</p>
        </div>
      </article>`).join("");
  }

  // NB : les « Événements autour de la psychologie » (carrousel, pagination, fiches)
  // sont désormais sur la page Actualités : voir page-actualites.js / page-evenements.js.

  document.addEventListener("DOMContentLoaded", function () {
    remplirArticles();
    remplirPodcasts();
    remplirFilActualites();
    remplirConferences();
    remplirAteliers();
  });
})();
