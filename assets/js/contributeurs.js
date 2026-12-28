/* PSYCHO HUB — Affiche les cartes des contributeurs.
   Données : data/equipe.js et data/partenaires.js.
   Pagination : mêmes règles que le reste du site (6 par page, flèches,
   numéros de page par groupes de 10 — voir phRendrePagination dans utils.js). */
(function () {
  "use strict";
  const PAR_PAGE = 6;
  const t = phEscapeHtml;

  function image(p, partenaire) {
    const classe = "ph-contrib__image" + (partenaire ? " ph-contrib__image--partenaire" : "");
    if (p.photo) {
      const src = /^(https?:|data:)/i.test(p.photo) ? p.photo : `../${p.photo}`;
      return `<img class="${classe}" src="${t(src)}" alt="${t(p.nom)}" loading="lazy">`;
    }
    return `<div class="${classe}" aria-hidden="true" style="background:${phCouleurAvatar(p.nom)};">${t(phInitiales(p.nom))}</div>`;
  }

  const ligne = (libelle, valeur) => valeur ? `<div><dt>${libelle}</dt><dd>${t(valeur)}</dd></div>` : "";

  function liens(p) {
    const out = [];
    if (p.email) out.push(p.demo ? `<span>${t(p.email)}</span>` : `<a href="mailto:${t(p.email)}">Écrire un e-mail</a>`);
    if (p.site && !p.demo && /^https?:\/\//i.test(p.site)) out.push(`<a href="${t(p.site)}" target="_blank" rel="noopener noreferrer">Visiter le site</a>`);
    return out.length ? `<p class="ph-contrib__liens">${out.join("")}</p>` : "";
  }

  function carte(p, partenaire) {
    const infos = partenaire
      ? ligne("Domaine", p.domaine) + ligne("Localisation", p.lieu) + ligne("Contribution", p.apport) + ligne("Partenaire depuis", p.depuis)
      : ligne("Formation", p.formation) + ligne("Domaine", p.domaine) + ligne("Autres compétences", (p.autresCompetences || "").trim()) + ligne("Localisation", p.lieu) + ligne("Mission", p.mission) + ligne("Dans l'équipe depuis", p.depuis);
    return `<article class="ph-contrib">
      ${p.demo ? '<span class="ph-badge ph-badge--demo ph-contrib__demo">Profil d\'exemple</span>' : ""}
      ${image(p, partenaire)}
      <h4 class="ph-contrib__nom">${t(p.nom)}</h4>
      <span class="ph-badge ${partenaire ? "ph-badge--orange" : "ph-badge--vert"}">${t(partenaire ? p.type : p.role)}</span>
      <dl class="ph-contrib__infos">${infos}</dl>
      ${liens(p)}
    </article>`;
  }

  function afficher(id, liste, partenaire) {
    const zone = document.getElementById(id);
    if (!zone) return;
    const groupe = zone.closest(".ph-contrib-groupe");
    const nav = document.getElementById(`${id}-pagination`);
    if (!liste.length) { groupe.hidden = true; return; }
    const total = Math.ceil(liste.length / PAR_PAGE);
    let page = 1;
    function rendre() {
      zone.innerHTML = liste.slice((page - 1) * PAR_PAGE, page * PAR_PAGE).map(p => carte(p, partenaire)).join("");
      phRendrePagination(nav, page, total, p => {
        page = p; rendre();
        groupe.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    rendre();
  }

  afficher("ph-contrib-equipe", typeof PSYCHOHUB_EQUIPE === "undefined" ? [] : PSYCHOHUB_EQUIPE, false);
  afficher("ph-contrib-partenaires", typeof PSYCHOHUB_PARTENAIRES === "undefined" ? [] : PSYCHOHUB_PARTENAIRES, true);
})();
