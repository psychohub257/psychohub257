/*
  PsychoHub — Annuaire géographique (Orientations).
  Sélection province → commune en cascade, filtres dynamiques,
  bascule grille/liste, pagination. Toutes les données proviennent
  de assets/js/data/communes.js et assets/js/data/structures.js.
*/
(function () {
  "use strict";

  const TAILLE_PAGE = 6;
  let etat = { province: "", commune: "", public: "", vue: "grille", page: 1 };

  function initSelecteurs() {
    const selectProvince = document.getElementById("ph-select-province");
    const selectCommune = document.getElementById("ph-select-commune");
    if (!selectProvince || typeof PSYCHOHUB_REFERENTIEL === "undefined") return;

    Object.keys(PSYCHOHUB_REFERENTIEL).forEach(province => {
      const opt = document.createElement("option");
      opt.value = province; opt.textContent = province;
      selectProvince.appendChild(opt);
    });

    selectProvince.addEventListener("change", function () {
      etat.province = this.value;
      etat.commune = "";
      etat.page = 1;
      selectCommune.innerHTML = "";
      if (!etat.province) {
        selectCommune.disabled = true;
        selectCommune.innerHTML = `<option value="">D'abord choisir une province</option>`;
        afficherInvite("Sélectionnez d'abord une province, puis une commune, pour afficher les structures correspondantes.");
        return;
      }
      selectCommune.disabled = false;
      selectCommune.innerHTML = `<option value=""> Sélectionner une commune </option>` +
        PSYCHOHUB_REFERENTIEL[etat.province].map(c => `<option value="${c}">${c}</option>`).join("");
      afficherInvite(`Choisissez maintenant une commune de la province ${etat.province}.`);
    });

    selectCommune.addEventListener("change", function () {
      etat.commune = this.value;
      etat.page = 1;
      etat.public = "";
      if (!etat.commune) {
        afficherInvite(`Choisissez une commune de la province ${etat.province}.`);
        return;
      }
      afficherResultats();
    });
  }

  // Les choix sont écrits dans l'adresse de la page : ils survivent au « retour » depuis une fiche.
  function memoriser() {
    const q = new URLSearchParams();
    if (etat.province) q.set("province", etat.province);
    if (etat.commune) q.set("commune", etat.commune);
    if (etat.public) q.set("public", etat.public);
    if (etat.vue !== "grille") q.set("vue", etat.vue);
    if (etat.page > 1) q.set("page", etat.page);
    const requete = q.toString();
    try {
      history.replaceState(history.state, "", location.pathname + (requete ? "?" + requete : "") + location.hash);
      sessionStorage.setItem("ph-annuaire", requete);
    } catch (_) { /* stockage ou historique indisponible : la page reste utilisable */ }
  }

  function afficherInvite(texte) {
    memoriser();
    document.getElementById("ph-annuaire-resultats-zone").hidden = true;
    const invite = document.getElementById("ph-annuaire-invite");
    invite.hidden = false;
    invite.querySelector("p").textContent = texte;
  }

  function structuresFiltrees(basees) {
    return basees.filter(s => !etat.public || (s.publicsCibles || []).includes(etat.public));
  }

  // Une structure peut appartenir à PLUSIEURS publics cibles à la fois (ex.
  // Enfants ET Familles, ou Professionnels ET Grand public) : le champ
  // "publicsCibles" de chaque profil est donc une LISTE, pas une valeur
  // unique (voir assets/js/data/structures.js et tools/generate_data.py /
  // PUBLICS_CIBLES). Le filtre ne limite donc jamais une structure à une
  // seule catégorie : il teste l'appartenance à la liste (voir
  // structuresFiltrees ci-dessus), et la liste déroulante ci-dessous
  // rassemble l'ensemble des catégories présentes dans la commune.
  function remplirFiltresDynamiques(structuresCommune) {
    const selPublic = document.getElementById("ph-filtre-public");
    const publics = [...new Set(structuresCommune.flatMap(s => s.publicsCibles || []))].sort();

    // Cette fonction est appelée à chaque nouvel affichage (changement de
    // commune, mais aussi pagination et bascule grille/liste) : reconstruire
    // les <option> réinitialise visuellement la sélection si on ne la
    // restaure pas explicitement ensuite. On rétablit donc toujours la
    // valeur déjà choisie (etat.public) — y compris "Tout public cible"
    // (valeur vide) — pour que le filtre actif reste visible dans la barre,
    // quelle que soit l'action de l'utilisateur ensuite.
    selPublic.innerHTML = `<option value="">Tout public cible</option>` + publics.map(t => `<option value="${phEscapeHtml(t)}">${phEscapeHtml(t)}</option>`).join("");
    selPublic.value = publics.includes(etat.public) ? etat.public : "";
    if (selPublic.value !== etat.public) etat.public = selPublic.value;
    selPublic.onchange = () => { etat.public = selPublic.value; etat.page = 1; rendreResultats(); };
  }

  // Adresse complète affichée AVANT l'ouverture de la fiche
  // (ex. « Colline Kinyinya, Commune de Nyanza, Province Burunga, Burundi »).
  // Source : champ "adresse" de assets/js/data/structures.js ; à défaut, colline + commune + province.
  // La mention « (exemple) » des données de démonstration n'est conservée que sur la fiche.
  function adresseCourte(s) {
    const a = (s.adresse || "").replace(/\s*\(exemple\)\s*$/i, "").trim();
    if (a) return a;
    return [s.colline && `Colline ${s.colline}`, s.commune && `Commune de ${s.commune}`, s.province && `Province ${s.province}`, "Burundi"].filter(Boolean).join(", ");
  }

  function carteGrille(s) {
    // s.photo : voir docs/A-PERSONNALISER.md pour remplacer ces avatars
    // modèles par de vraies photos (il suffit de changer ce chemin, ou de
    // remplacer le fichier .svg généré par une image de même nom). Tant
    // qu'aucune photo n'est définie, l'avatar de secours (initiales sur
    // fond coloré) s'affiche à la place.
    const avatarHtml = s.photo
      ? `<img class="ph-carte-structure__avatar" src="${phEscapeHtml((typeof PH_PAGE !== "undefined" && PH_PAGE !== "accueil" && !/^(?:https?:|data:|blob:|\.\.\/)/i.test(s.photo)) ? `../${s.photo}` : s.photo)}" alt="" loading="lazy">`
      : `<div class="ph-carte-structure__avatar" style="background:${phCouleurAvatar(s.id)};">${phInitiales(s.nom)}</div>`;
    return `<a class="ph-carte-structure" href="structure.html?id=${encodeURIComponent(s.id)}">
      <div class="ph-carte-structure__entete">
        ${phAvatarAvecBadge(avatarHtml, s.fictif)}
        ${s.fictif ? '<span class="ph-badge ph-badge--demo">Profil de démonstration</span>' : ""}
      </div>
      <p class="ph-carte-structure__nom">${phEscapeHtml(s.nom)}</p>
      <p class="ph-carte-structure__cat">${phEscapeHtml(s.categorie)}</p>
      <p class="ph-carte-structure__lieu"><span aria-hidden="true">${phIcon("map-pin", { taille: 14 })}</span> ${phEscapeHtml(adresseCourte(s))}</p>
      <p class="ph-carte-structure__publics">${(s.publicsCibles || []).map(p => `<span class="ph-badge ph-badge--orange" style="font-size:var(--ph-taille-xs);">${phEscapeHtml(p)}</span>`).join("")}</p>
      <p class="ph-carte-structure__desc">${phEscapeHtml(s.description.length > 110 ? s.description.slice(0, 110).replace(/\s+\S*$/, "") : s.description)}${s.description.length > 110 ? "…" : ""}</p>
    </a>`;
  }

  function rendreResultats() {
    const toutes = (typeof PSYCHOHUB_STRUCTURES !== "undefined") ? PSYCHOHUB_STRUCTURES : [];
    const dansCommune = toutes.filter(s => s.province === etat.province && s.commune === etat.commune);
    remplirFiltresDynamiques(dansCommune);

    const resultats = structuresFiltrees(dansCommune);
    const compte = document.getElementById("ph-annuaire-compte");
    const container = document.getElementById("ph-annuaire-container");
    const pagination = document.getElementById("ph-annuaire-pagination");

    compte.textContent = `${resultats.length} structure${resultats.length > 1 ? "s" : ""} trouvée${resultats.length > 1 ? "s" : ""} à ${etat.commune}`;

    if (!resultats.length) {
      container.className = "";
      container.innerHTML = `<div class="ph-etat-vide">Aucune structure ne correspond à ces critères pour cette commune.</div>`;
      pagination.innerHTML = "";
      memoriser();
      return;
    }

    const nbPages = Math.max(1, Math.ceil(resultats.length / TAILLE_PAGE));
    etat.page = Math.min(etat.page, nbPages);
    const debut = (etat.page - 1) * TAILLE_PAGE;
    const pageItems = resultats.slice(debut, debut + TAILLE_PAGE);

    container.className = etat.vue === "grille" ? "ph-grille ph-grille--3" : "ph-liste-structures";
    container.innerHTML = pageItems.map(carteGrille).join("");

    memoriser();

    // Pagination (6 par page) avec boutons fléchés : voir phRendrePagination (utils.js).
    phRendrePagination(pagination, etat.page, nbPages, (p) => {
      etat.page = p;
      rendreResultats();
      container.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function afficherResultats() {
    document.getElementById("ph-annuaire-invite").hidden = true;
    document.getElementById("ph-annuaire-resultats-zone").hidden = false;
    rendreResultats();
  }

  function initToggleVue() {
    document.querySelectorAll("#ph-annuaire-resultats-zone .ph-vue-toggle button").forEach(b => {
      b.addEventListener("click", function () {
        document.querySelectorAll("#ph-annuaire-resultats-zone .ph-vue-toggle button").forEach(x => x.setAttribute("aria-pressed", "false"));
        this.setAttribute("aria-pressed", "true");
        etat.vue = this.dataset.vue;
        rendreResultats();
      });
    });
  }

  // Présélection via l'URL (?province=Gitega&commune=Mugina), utilisée par les
  // liens de l'assistant. Valeurs inconnues ignorées : la page reste utilisable.
  function preselectionDepuisUrl() {
    const province = phGetQueryParam("province");
    const commune = phGetQueryParam("commune");
    const publicCible = phGetQueryParam("public");
    const vue = phGetQueryParam("vue");
    const page = parseInt(phGetQueryParam("page"), 10);
    const selP = document.getElementById("ph-select-province");
    const selC = document.getElementById("ph-select-commune");
    if (!province || !selP || typeof PSYCHOHUB_REFERENTIEL === "undefined" || !PSYCHOHUB_REFERENTIEL[province]) return;
    if (vue === "liste") {
      etat.vue = "liste";
      document.querySelectorAll("#ph-annuaire-resultats-zone .ph-vue-toggle button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.vue === "liste")));
    }
    selP.value = province;
    etat.province = province;
    selC.disabled = false;
    selC.innerHTML = `<option value=""> Sélectionner une commune </option>` +
      PSYCHOHUB_REFERENTIEL[province].map(c => `<option value="${c}">${c}</option>`).join("");
    if (!commune || !PSYCHOHUB_REFERENTIEL[province].includes(commune)) {
      afficherInvite(`Choisissez maintenant une commune de la province ${province}.`);
      return;
    }
    selC.value = commune;
    etat.commune = commune;
    // Public cible inconnu dans cette commune : ignoré par remplirFiltresDynamiques.
    etat.public = publicCible || "";
    etat.page = page > 0 ? page : 1;
    afficherResultats();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initSelecteurs();
    initToggleVue();
    preselectionDepuisUrl();
  });
})();
