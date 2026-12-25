/*
  PSYCHO HUB — Recherche globale (en-tête).
  Interroge les contenus réellement disponibles : actualités, FAQ,
  articles d'exemple, conférences/ateliers et profils de l'annuaire.
  Nécessite que les fichiers de assets/js/data/*.js soient chargés
  AVANT ce script (c'est le cas sur toutes les pages du site).
*/

(function () {
  "use strict";

  function construireIndex() {
    const index = [];

    (typeof PSYCHOHUB_ACTUALITES !== "undefined" ? PSYCHOHUB_ACTUALITES : []).forEach(a => {
      index.push({ type: "Actualité", titre: a.titre, extrait: a.resume, href: `${(typeof PH_PAGE !== "undefined" && PH_PAGE === "accueil") ? "pages/" : ""}actualite.html?id=${a.id}` });
    });

    (typeof PSYCHOHUB_FAQ !== "undefined" ? PSYCHOHUB_FAQ : []).forEach((f, i) => {
      index.push({ type: "FAQ", titre: f.question, extrait: f.reponse, href: `faq.html#faq-${i}` });
    });

    (typeof PSYCHOHUB_ARTICLES !== "undefined" ? PSYCHOHUB_ARTICLES : []).forEach(a => {
      index.push({ type: "Article", titre: a.titre, extrait: a.resume, href: `services.html#informer` });
    });

    (typeof PSYCHOHUB_CONFERENCES !== "undefined" ? PSYCHOHUB_CONFERENCES : []).forEach(c => {
      index.push({ type: "Conférence", titre: c.titre, extrait: `${c.lieu} — ${c.description}`, href: `services.html#echanger` });
    });

    (typeof PSYCHOHUB_ATELIERS !== "undefined" ? PSYCHOHUB_ATELIERS : []).forEach(a => {
      index.push({ type: a.type, titre: a.titre, extrait: a.description, href: `services.html#echanger` });
    });

    // Événements (data/evenements.js) : lien vers la fiche détaillée de chaque événement.
    (typeof PSYCHOHUB_EVENEMENTS !== "undefined" ? PSYCHOHUB_EVENEMENTS : []).forEach(e => {
      index.push({ type: "Événement", titre: e.titre, extrait: `${e.categorie || ""} ${e.lieu || ""} ${e.commune || ""} — ${e.description}`, href: `${(typeof PH_PAGE !== "undefined" && PH_PAGE === "accueil") ? "pages/" : ""}evenement.html?id=${e.id}` });
    });

    (typeof PSYCHOHUB_STRUCTURES !== "undefined" ? PSYCHOHUB_STRUCTURES : []).forEach(s => {
      index.push({
        type: "Structure (démo)",
        titre: s.nom,
        extrait: `${s.commune}, ${s.province} — ${s.categorie}`,
        href: `${(typeof PH_PAGE !== "undefined" && PH_PAGE === "accueil") ? "pages/" : ""}structure.html?id=${s.id}`,
      });
    });

    return index;
  }

  function normaliser(txt) {
    return (txt || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  function rechercher(index, requete) {
    const q = normaliser(requete).trim();
    if (q.length < 2) return [];
    const termes = q.split(/\s+/);
    return index
      .map(item => {
        const champ = normaliser(item.titre + " " + item.extrait);
        let score = 0;
        termes.forEach(t => { if (champ.includes(t)) score += champ.startsWith(t) ? 2 : 1; });
        return { item, score };
      })
      .filter(r => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map(r => r.item);
  }

  document.addEventListener("DOMContentLoaded", function () {
    const champ = document.getElementById("ph-recherche-champ");
    const resultatsBox = document.getElementById("ph-recherche-resultats");
    if (!champ || !resultatsBox) return;

    const index = construireIndex();
    let timer = null;

    function afficherResultats(resultats, requete) {
      if (!resultats.length) {
        resultatsBox.innerHTML = `<div class="ph-recherche__vide">Aucun résultat pour « ${phEscapeHtml(requete)} ». Essayez un autre mot-clé.</div>`;
      } else {
        resultatsBox.innerHTML = resultats.map(r => `
          <a class="ph-recherche__item" href="${r.href}" role="option">
            <span class="ph-recherche__item-type">${phEscapeHtml(r.type)}</span>
            <span class="ph-recherche__item-titre">${phEscapeHtml(r.titre)}</span>
          </a>`).join("");
      }
      resultatsBox.classList.add("ph-ouvert");
    }

    champ.addEventListener("input", function () {
      clearTimeout(timer);
      const valeur = champ.value;
      timer = setTimeout(() => {
        if (valeur.trim().length < 2) {
          resultatsBox.classList.remove("ph-ouvert");
          // On vide après le fondu de sortie (animations.css) pour éviter un flash de boîte vide.
          clearTimeout(resultatsBox.__vide);
          resultatsBox.__vide = setTimeout(() => { if (!resultatsBox.classList.contains("ph-ouvert")) resultatsBox.innerHTML = ""; }, 260);
          return;
        }
        afficherResultats(rechercher(index, valeur), valeur);
      }, 180);
    });

    champ.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        const premier = resultatsBox.querySelector(".ph-recherche__item");
        if (premier) { location.href = premier.getAttribute("href"); }
      } else if (e.key === "Escape") {
        resultatsBox.classList.remove("ph-ouvert");
        champ.blur();
      }
    });

    document.addEventListener("click", function (e) {
      if (!resultatsBox.contains(e.target) && e.target !== champ) {
        resultatsBox.classList.remove("ph-ouvert");
      }
    });
  });
})();
