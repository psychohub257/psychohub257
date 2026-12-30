/*
  PsychoHub — Fiche détaillée d'une structure (?id=struct-XXXX).
  Règles strictement respectées :
  - Un champ absent est masqué, jamais inventé.
  - La carte Google Maps n'est affichée que si "coordonnees" {lat, lng} est
    renseigné (les valeurs actuelles sont des EXEMPLES : voir tools/add_coordonnees.py ;
    à remplacer par les vraies coordonnées de chaque structure).
  - Pour un profil fictif (fictif === true), les actions de contact
    (e-mail, appel, WhatsApp, rendez-vous) sont affichées mais
    désactivées, afin de ne jamais risquer de contacter une personne
    réelle via une donnée inventée.
*/
(function () {
  "use strict";

  function ligneInfo(label, valeur) {
    if (!valeur) return "";
    return `<li><strong>${phEscapeHtml(label)}</strong><span>${phEscapeHtml(valeur)}</span></li>`;
  }

  // Site web : lien cliquable pour une vraie structure ; simple texte « (exemple) » pour un profil de démonstration.
  function ligneSiteWeb(s) {
    if (!s.site_web) return "";
    const url = /^https?:\/\//i.test(s.site_web) ? s.site_web : `https://${s.site_web}`;
    const aff = phEscapeHtml(s.site_web.replace(/^https?:\/\//i, "").replace(/\/$/, ""));
    const valeur = s.fictif ? `${aff} (exemple)` : `<a href="${phEscapeHtml(url)}" target="_blank" rel="noopener">${aff}</a>`;
    return `<li><strong>Site web</strong><span>${valeur}</span></li>`;
  }

  function actionContact(s) {
    const boutons = [];

    // (Le bouton « Écrire un e-mail » a été retiré : l'e-mail reste affiché dans les informations pratiques.)
    // Appel
    if (s.telephone) {
      if (s.fictif) {
        boutons.push(`<button class="ph-bouton ph-bouton--desactive" disabled title="Profil de démonstration : action désactivée">${phIcon("phone", { taille: 14 })} ${phEscapeHtml(s.telephone)} (désactivé)</button>`);
      } else {
        boutons.push(`<a class="ph-bouton ph-bouton--secondaire" href="tel:${encodeURIComponent(s.telephone)}">${phIcon("phone", { taille: 14 })} Appeler</a>`);
      }
    }
    // WhatsApp
    if (s.telephone && s.whatsapp_valide) {
      if (s.fictif) {
        boutons.push(`<button class="ph-bouton ph-bouton--desactive" disabled title="Profil de démonstration : action désactivée">${phIcon("message", { taille: 14 })} WhatsApp (désactivé)</button>`);
      } else {
        const numero = s.telephone.replace(/[^\d]/g, "");
        boutons.push(`<a class="ph-bouton ph-bouton--secondaire" target="_blank" rel="noopener" href="https://wa.me/${numero}">${phIcon("message", { taille: 14 })} WhatsApp</a>`);
      }
    }
    return boutons.join("");
  }

  function boutonRdv(s) {
    if (s.fictif) {
      return `<button class="ph-bouton ph-bouton--desactive" disabled title="Profil de démonstration : action désactivée">Demander un rendez-vous (désactivé)</button>`;
    }
    const sujet = encodeURIComponent(`Demande de rendez-vous — ${s.nom}`);
    const corps = encodeURIComponent(`Bonjour,\n\nJe souhaiterais prendre rendez-vous auprès de ${s.nom}.\n\nMerci de me recontacter.\n`);
    if (s.email) {
      return `<a class="ph-bouton ph-bouton--primaire" href="mailto:${encodeURIComponent(s.email)}?subject=${sujet}&body=${corps}">Demander un rendez-vous (e-mail)</a>`;
    }
    return "";
  }

  // Carte Google Maps intégrée (visible AVANT d'ouvrir Google Maps) + boutons Ouvrir / Itinéraire.
  function blocCarte(s) {
    const c = s.coordonnees ? phGoogleMapsLiens(s.coordonnees.lat, s.coordonnees.lng, 14) : null;
    if (c) {
      return `<div class="ph-carte-integree"><iframe title="Carte Google Maps : ${phEscapeHtml(s.nom)}" src="${c.integration}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>
        <div class="ph-evt-fiche__actions" style="margin-top:var(--ph-espace-3);">
          <a class="ph-bouton ph-bouton--secondaire ph-bouton--petit" target="_blank" rel="noopener" href="${c.ouvrir}">${phIcon("map-pin", { taille: 14 })} Ouvrir dans Google Maps</a>
          <a class="ph-bouton ph-bouton--contour ph-bouton--petit" target="_blank" rel="noopener" href="${c.itineraire}">Itinéraire</a>
        </div>${s.fictif ? `<p class="ph-note-carte">Position indicative (profil de démonstration).</p>` : ""}`;
    }
    return `<div class="ph-fiche__carte-indisponible">Carte non disponible : aucune coordonnée n'a été renseignée pour ce profil.</div>`;
  }

  document.addEventListener("DOMContentLoaded", function () {
    const id = phGetQueryParam("id");
    const cible = document.getElementById("ph-fiche-contenu");
    const s = (typeof PSYCHOHUB_STRUCTURES !== "undefined") ? PSYCHOHUB_STRUCTURES.find(x => x.id === id) : null;

    if (!s) {
      cible.innerHTML = `
        <div class="ph-etat-vide">
          <h1>Structure introuvable</h1>
          <p>Ce profil n'existe pas ou a été retiré de l'annuaire.</p>
          <a href="annuaire.html" class="ph-bouton ph-bouton--secondaire">Retour à l'annuaire</a>
        </div>`;
      return;
    }

    document.getElementById("ph-titre-page").textContent = s.nom + " — PsychoHub";
    // s.photo : voir docs/A-PERSONNALISER.md pour remplacer cet avatar modèle
    // par une vraie photo. Sans photo définie, l'avatar de secours
    // (initiales sur fond coloré) s'affiche à la place.
    const avatarHtml = s.photo
      ? `<img class="ph-fiche__avatar" src="${phEscapeHtml((typeof PH_PAGE !== "undefined" && PH_PAGE !== "accueil" && !/^(?:https?:|data:|blob:|\.\.\/)/i.test(s.photo)) ? `../${s.photo}` : s.photo)}" alt="" loading="lazy">`
      : `<div class="ph-fiche__avatar" style="background:${phCouleurAvatar(s.id)};">${phInitiales(s.nom)}</div>`;

    cible.innerHTML = `
      <p><a href="annuaire.html" class="ph-bouton ph-bouton--discret ph-bouton--petit">← Retour à l'annuaire</a></p>
      <div class="ph-fiche__entete">
        ${phAvatarAvecBadge(avatarHtml, s.fictif)}
        <div>
          ${s.fictif ? '<span class="ph-badge ph-badge--demo">Profil de démonstration</span>' : ""}
          <h1 style="margin:var(--ph-espace-2) 0 0;">${phEscapeHtml(s.nom)}</h1>
          <p class="ph-fiche__categorie">${phEscapeHtml(s.categorie || '')}</p>
        </div>
      </div>

      <div class="ph-fiche__grille">
        <div>
          <h2 class="ph-visually-hidden">Détails de la structure</h2>
          ${s.description ? `<div class="ph-fiche__bloc">
            <h3>Description</h3>
            <p>${phEscapeHtml(s.description)}</p>
          </div>` : ""}
          <div class="ph-fiche__bloc">
            <h3>Services proposés</h3>
            <p>${s.services.map(x => `<span class="ph-badge ph-badge--vert" style="margin:2px;">${phEscapeHtml(x)}</span>`).join(" ")}</p>
          </div>
          <div class="ph-fiche__bloc">
            <h3>Public cible</h3>
            <p>${(s.publicsCibles || []).map(p => `<span class="ph-badge ph-badge--orange" style="margin:2px;">${phEscapeHtml(p)}</span>`).join(" ")}</p>
          </div>
          <div class="ph-fiche__bloc">
            <h3>Localisation</h3>
            <ul class="ph-fiche__liste-info">
              ${ligneInfo("Adresse", s.adresse)}
              ${ligneInfo("Commune", s.commune)}
              ${ligneInfo("Province", s.province)}
            </ul>
            <div style="margin-top:var(--ph-espace-4);">${blocCarte(s)}</div>
          </div>
        </div>

        <aside>
          <div class="ph-fiche__bloc">
            <h3>Informations pratiques</h3>
            <ul class="ph-fiche__liste-info">
              ${ligneInfo("Horaires", s.horaires)}
              ${ligneInfo("Coût", s.cout)}
              ${ligneInfo("Rendez-vous", s.conditions_rdv)}
              ${ligneInfo("Téléphone", s.telephone)}
              ${ligneInfo("E-mail", s.email)}
              ${ligneSiteWeb(s)}
            </ul>
          </div>
          <div class="ph-fiche__actions">
            ${actionContact(s)}
            ${boutonRdv(s)}
          </div>
        </aside>
      </div>
      <p style="margin-top:var(--ph-espace-5);"><button type="button" class="ph-bouton ph-bouton--secondaire ph-bouton--icone" data-ph-share data-share-title="${phEscapeHtml(s.nom)}" aria-label="Partager cette structure" title="Partager cette structure">${phIcon("share", { taille: 17 })}</button></p>
    `;
  });
  // « Retour à l'annuaire » : retrouve la province, la commune et les filtres choisis.
  document.addEventListener("click", function (e) {
    const lien = e.target.closest && e.target.closest('a[href="annuaire.html"]');
    if (!lien || !lien.closest("#ph-fiche-contenu")) return;
    try {
      const q = sessionStorage.getItem("ph-annuaire");
      if (q) lien.href = "annuaire.html?" + q;
    } catch (_) { /* stockage indisponible */ }
  }, true);

})();
