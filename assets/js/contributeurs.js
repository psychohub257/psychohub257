/* PsychoHub — Contributeurs (page « À propos »).
   Données : data/equipe.js et data/partenaires.js.
   • Défilement sur une ligne : photo, nom et fonction, avec une pause entre deux pas.
   • « Voir tous » : grille paginée (12 par page sur PC, 6 sinon ; voir phRendrePagination dans utils.js).
   • Un clic sur un profil ouvre sa fiche détaillée. */
(function () {
  "use strict";
  // « Voir tous » : 2 lignes par page (6 × 2 sur PC, 6 profils sur les autres écrans).
  const parPage = () => (window.matchMedia("(min-width: 1024px)").matches ? 12 : 6);
  const PAUSE_MS = 3500;          // durée d'arrêt entre deux pas du défilement
  const t = phEscapeHtml;
  const calme = window.matchMedia("(prefers-reduced-motion: reduce)");

  function image(p, detail) {
    const classe = "ph-contrib__image" + (detail ? " ph-contrib__image--detail" : "");
    if (p.photo) {
      const src = /^(https?:|data:)/i.test(p.photo) ? p.photo : `../${p.photo}`;
      // Vignette : le clic ouvre la fiche. Fiche : le clic agrandit la photo.
      return `<img class="${classe}" src="${t(src)}" alt="${detail ? t(p.nom) : ""}" loading="lazy"${detail ? "" : ' data-ph-zoom="non"'}>`;
    }
    return `<span class="${classe}" aria-hidden="true" style="background:${phCouleurAvatar(p.nom)};">${t(phInitiales(p.nom))}</span>`;
  }

  const fonction = (p, partenaire) => (partenaire ? p.type : p.role) || "";
  const exemple = p => p.demo ? '<span class="ph-badge ph-badge--demo">Profil d\'exemple</span>' : "";
  const ligne = (libelle, valeur) => valeur ? `<div><dt>${libelle}</dt><dd>${t(valeur)}</dd></div>` : "";

  function vignette(p, i, partenaire) {
    return `<button type="button" class="ph-contrib ph-contrib--mini" data-i="${i}" aria-haspopup="dialog">
      ${image(p, false)}
      <span class="ph-contrib__nom">${t(p.nom)}</span>
      <span class="ph-contrib__fonction">${t(fonction(p, partenaire))}</span>
      ${p.demo ? '<span class="ph-contrib__exemple">Profil d\'exemple</span>' : ""}
    </button>`;
  }

  function liens(p) {
    const out = [];
    if (p.email) out.push(p.demo ? `<span>${t(p.email)}</span>` : `<a href="mailto:${t(p.email)}">Écrire un e-mail</a>`);
    if (p.site && !p.demo && /^https?:\/\//i.test(p.site)) out.push(`<a href="${t(p.site)}" target="_blank" rel="noopener noreferrer">Visiter le site</a>`);
    return out.length ? `<p class="ph-contrib__liens">${out.join("")}</p>` : "";
  }

  /* ---------- Fiche détaillée ---------- */
  const fiche = document.createElement("dialog");
  fiche.className = "ph-contrib-fiche";
  fiche.setAttribute("aria-labelledby", "ph-contrib-fiche-nom");
  document.body.appendChild(fiche);
  fiche.addEventListener("click", e => {
    if (e.target === fiche || e.target.closest(".ph-contrib-fiche__fermer")) fiche.close();
  });
  fiche.addEventListener("close", () => document.documentElement.classList.remove("ph-fiche-ouverte"));

  function ouvrirFiche(p, partenaire) {
    const infos = partenaire
      ? ligne("Domaine", p.domaine) + ligne("Localisation", p.lieu) + ligne("Contribution", p.apport) + ligne("Partenaire depuis", p.depuis)
      : ligne("Formation", p.formation) + ligne("Domaine", p.domaine) + ligne("Autres compétences", (p.autresCompetences || "").trim()) + ligne("Localisation", p.lieu) + ligne("Mission", p.mission) + ligne("Dans l'équipe depuis", p.depuis);
    fiche.dataset.groupe = partenaire ? "partenaires" : "equipe";
    fiche.innerHTML = `<div class="ph-contrib-fiche__corps">
      <div class="ph-contrib-fiche__tete">
        <button type="button" class="ph-contrib-fiche__fermer" aria-label="Fermer" title="Fermer"><span aria-hidden="true">×</span></button>
        ${image(p, true)}
      </div>
      <h4 class="ph-contrib__nom" id="ph-contrib-fiche-nom">${t(p.nom)}</h4>
      <span class="ph-badge ${partenaire ? "ph-badge--orange" : "ph-badge--vert"}">${t(fonction(p, partenaire))}</span>
      ${exemple(p)}
      ${p.bio ? `<div class="ph-contrib__bio"><h5>${partenaire ? "Présentation" : "Biographie"}</h5><p>${t(p.bio)}</p></div>` : ""}
      <dl class="ph-contrib__infos">${infos}</dl>
      ${liens(p)}
    </div>`;
    document.documentElement.classList.add("ph-fiche-ouverte");
    fiche.showModal();
    fiche.scrollTop = 0;
  }

  /* ---------- Un groupe : défilement + grille ---------- */
  function afficher(id, liste, partenaire) {
    const zone = document.getElementById(id);
    if (!zone) return;
    const groupe = zone.closest(".ph-contrib-groupe");
    const nav = document.getElementById(`${id}-pagination`);
    if (!liste.length) { groupe.hidden = true; return; }
    const quoi = partenaire ? "des partenaires" : "de l'équipe";
    const texteTous = partenaire ? "Voir tous les partenaires" : "Voir toute l'équipe";

    zone.innerHTML = `
      <div class="ph-contrib-defile">
        <button type="button" class="ph-contrib-fleche" data-sens="-1" aria-label="Profils précédents ${quoi}"><span aria-hidden="true">‹</span></button>
        <div class="ph-contrib-piste">${liste.map((p, i) => vignette(p, i, partenaire)).join("")}</div>
        <button type="button" class="ph-contrib-fleche" data-sens="1" aria-label="Profils suivants ${quoi}"><span aria-hidden="true">›</span></button>
      </div>
      <div class="ph-contrib-grille" id="${id}-grille" hidden></div>`;
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "ph-bouton ph-contrib-tous";
    bouton.textContent = texteTous;
    bouton.setAttribute("aria-expanded", "false");
    bouton.setAttribute("aria-controls", `${id}-grille`);
    nav.after(bouton);

    const defile = zone.querySelector(".ph-contrib-defile");
    const piste = zone.querySelector(".ph-contrib-piste");
    const grille = zone.querySelector(".ph-contrib-grille");

    zone.addEventListener("click", e => {
      const v = e.target.closest(".ph-contrib--mini");
      if (v) ouvrirFiche(liste[Number(v.dataset.i)], partenaire);
    });

    /* Défilement pas à pas */
    const fin = () => piste.scrollWidth - piste.clientWidth;
    function avancer(sens) {
      const v = piste.firstElementChild;
      const pas = v.offsetWidth + parseFloat(getComputedStyle(piste).columnGap || 0);
      let x = piste.scrollLeft + sens * pas;
      if (sens > 0 && piste.scrollLeft >= fin() - 2) x = 0;          // fin → retour au début
      if (sens < 0 && piste.scrollLeft <= 2) x = fin();              // début → aller à la fin
      piste.scrollTo({ left: x, behavior: calme.matches ? "auto" : "smooth" });
    }

    let minuteur = null, survol = false, toucher = false, visible = !("IntersectionObserver" in window);
    function programmer() {
      clearInterval(minuteur);
      if (calme.matches) return;
      minuteur = setInterval(() => {
        const clavier = defile.querySelector(":focus-visible");
        if (!visible || survol || toucher || clavier || fiche.open || defile.hidden || document.hidden) return;
        avancer(1);
      }, PAUSE_MS);
    }
    defile.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") survol = true; });
    defile.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { survol = false; programmer(); } });
    piste.addEventListener("touchstart", () => { toucher = true; }, { passive: true });
    ["touchend", "touchcancel"].forEach(n => piste.addEventListener(n, () => { toucher = false; programmer(); }, { passive: true }));
    defile.querySelectorAll(".ph-contrib-fleche").forEach(f => f.addEventListener("click", () => { avancer(Number(f.dataset.sens)); programmer(); }));
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.4 }).observe(defile);

    // Les flèches ne servent que si tous les profils ne tiennent pas sur la ligne.
    const majFleches = () => { if (!defile.hidden) defile.classList.toggle("ph-contrib-defile--complet", fin() <= 2); };
    window.addEventListener("resize", majFleches);
    majFleches();
    programmer();

    /* Grille de tous les profils, paginée */
    const cle = partenaire ? "partenaires" : "equipe";   // grille ouverte notée dans l'adresse : ?equipe=2
    let page = 1, taille = parPage();
    function rendre() {
      const total = Math.ceil(liste.length / taille);
      page = Math.min(page, total);
      phMemoriserDansAdresse({ [cle]: page });
      const debut = (page - 1) * taille;
      grille.innerHTML = liste.slice(debut, debut + taille).map((p, i) => vignette(p, debut + i, partenaire)).join("");
      phRendrePagination(nav, page, total, p => {
        page = p; rendre();
        groupe.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    // Passage mobile ↔ PC grille ouverte : garder les mêmes profils à l'écran.
    window.addEventListener("resize", () => {
      const nouvelle = parPage();
      if (nouvelle === taille || grille.hidden) return;
      page = Math.floor((page - 1) * taille / nouvelle) + 1;
      taille = nouvelle;
      rendre();
    });
    function basculer(ouvrir) {
      grille.hidden = !ouvrir;
      defile.hidden = ouvrir;
      bouton.textContent = ouvrir ? "Revenir au défilement" : texteTous;
      bouton.setAttribute("aria-expanded", String(ouvrir));
      if (ouvrir) { taille = parPage(); rendre(); }
      else { grille.innerHTML = ""; nav.innerHTML = ""; phMemoriserDansAdresse({ [cle]: "" }); majFleches(); programmer(); }
    }
    bouton.addEventListener("click", () => {
      page = 1;
      basculer(grille.hidden);
      groupe.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    // Après une actualisation : la grille se rouvre à la même page.
    const memorisee = phPageDepuisAdresse(cle);
    if (memorisee) { page = memorisee; basculer(true); }
  }

  afficher("ph-contrib-equipe", typeof PSYCHOHUB_EQUIPE === "undefined" ? [] : PSYCHOHUB_EQUIPE, false);
  afficher("ph-contrib-partenaires", typeof PSYCHOHUB_PARTENAIRES === "undefined" ? [] : PSYCHOHUB_PARTENAIRES, true);
})();
