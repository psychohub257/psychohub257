/* PsychoHub — Page détail d'une actualité (?id=actu-XX). */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const id = phGetQueryParam("id");
    const cible = document.getElementById("ph-actualite-contenu");
    const item = (typeof PSYCHOHUB_ACTUALITES !== "undefined") ? PSYCHOHUB_ACTUALITES.find(a => a.id === id) : null;

    if (!item) {
      cible.innerHTML = `
        <div class="ph-etat-vide">
          <h1>Actualité introuvable</h1>
          <p>Cette publication n'existe pas ou a été retirée.</p>
          <a href="actualites.html" class="ph-bouton ph-bouton--secondaire">Retour aux actualités</a>
        </div>`;
      return;
    }

    document.getElementById("ph-titre-page").textContent = item.titre + " — PsychoHub";
    cible.innerHTML = `
      <p><a href="actualites.html" class="ph-bouton ph-bouton--discret ph-bouton--petit">← Retour à toutes les actualités</a></p>
      <span class="ph-badge ph-badge--vert">${phEscapeHtml(item.categorie)}</span>
      <h1 style="margin-top:var(--ph-espace-3);">${phEscapeHtml(item.titre)}</h1>
      <p style="color:var(--ph-encre-faible); font-size:var(--ph-taille-sm);">${phFormatDateFr(item.date)}</p>
      <div style="border-radius:var(--ph-rayon-md); overflow:hidden; margin-block:var(--ph-espace-5);">
        ${phMediaElement(item, "newspaper", "linear-gradient(135deg, var(--ph-vert), var(--ph-vert-fonce))", true)}
      </div>
      <p style="font-size:var(--ph-taille-md); max-width:70ch;">${phEscapeHtml(item.contenu)}</p>
      <p style="margin-top:var(--ph-espace-4);"><button type="button" class="ph-bouton ph-bouton--secondaire" data-ph-share data-share-title="${phEscapeHtml(item.titre)}" aria-label="Partager cette actualité" title="Partager cette actualité">Partager…</button></p>
      <p style="margin-top:var(--ph-espace-6);"><a href="actualites.html" class="ph-bouton ph-bouton--discret ph-bouton--petit">← Retour à toutes les actualités</a></p>
    `;
    cible.querySelectorAll('a[href="actualites.html"]').forEach(lien => phRetourLien(lien, item.id, "publications"));
  });
})();
