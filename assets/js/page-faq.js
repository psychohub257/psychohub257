/* PSYCHO HUB — Accordéon FAQ, accessible clavier, groupé par catégorie. */
(function () {
  "use strict";

  function construireAccordeon() {
    const conteneur = document.getElementById("ph-accordeon-faq");
    if (!conteneur || typeof PSYCHOHUB_FAQ === "undefined") return;

    let html = "";
    let derniereCategorie = null;
    PSYCHOHUB_FAQ.forEach((item, i) => {
      if (item.categorie !== derniereCategorie) {
                // Catégorie : badge ORANGE (style .ph-faq__categorie dans components.css)
        html += `<h2 class="ph-faq__categorie"><span class="ph-badge">${phEscapeHtml(item.categorie)}</span></h2>`;
        derniereCategorie = item.categorie;
      }
      html += `
        <div class="ph-accordeon__item" id="faq-${i}">
          <h3 class="ph-accordeon__entete">
            <button type="button" class="ph-accordeon__bouton" aria-expanded="false" aria-controls="faq-panneau-${i}" id="faq-bouton-${i}">
              <span>${phEscapeHtml(item.question)}</span>
              <span class="ph-accordeon__icone" aria-hidden="true">+</span>
            </button>
          </h3>
          <div class="ph-accordeon__panneau" id="faq-panneau-${i}" role="region" aria-labelledby="faq-bouton-${i}">
            <div class="ph-accordeon__panneau-interieur">${phEscapeHtml(item.reponse)}</div>
          </div>
        </div>`;
    });
    conteneur.innerHTML = html;
  }

  // Ouverture : la hauteur se déploie (transition CSS) puis passe en « none » pour que la
  // réponse reste entière si le texte change (traduction) ou si la fenêtre est redimensionnée.
  // Fermeture : on repart de la hauteur réelle pour que le repli soit lui aussi animé.
  function ouvrir(bouton, panneau) {
    bouton.setAttribute("aria-expanded", "true");
    bouton.closest(".ph-accordeon__item")?.classList.add("ph-accordeon__item--ouvert");
    panneau.style.maxHeight = panneau.scrollHeight + "px";
    clearTimeout(panneau.__phFin);
    panneau.__phFin = setTimeout(() => {
      if (bouton.getAttribute("aria-expanded") === "true") panneau.style.maxHeight = "none";
    }, 400);
  }
  function fermer(bouton, panneau) {
    bouton.setAttribute("aria-expanded", "false");
    bouton.closest(".ph-accordeon__item")?.classList.remove("ph-accordeon__item--ouvert");
    clearTimeout(panneau.__phFin);
    panneau.style.maxHeight = panneau.scrollHeight + "px";   // point de départ de l'animation de repli
    void panneau.offsetHeight;                               // force le calcul avant de replier
    panneau.style.maxHeight = "0";
  }

  function initInteractions() {
    document.querySelectorAll(".ph-accordeon__bouton").forEach(bouton => {
      const panneau = document.getElementById(bouton.getAttribute("aria-controls"));
      bouton.addEventListener("click", () => {
        const estOuvert = bouton.getAttribute("aria-expanded") === "true";
        estOuvert ? fermer(bouton, panneau) : ouvrir(bouton, panneau);
      });
    });
  }

  function ouvrirDepuisHash() {
    if (!location.hash) return;
    const cible = document.querySelector(location.hash);
    if (!cible || !cible.classList.contains("ph-accordeon__item")) return;
    const bouton = cible.querySelector(".ph-accordeon__bouton");
    const panneau = cible.querySelector(".ph-accordeon__panneau");
    if (bouton && panneau) {
      ouvrir(bouton, panneau);
      setTimeout(() => cible.scrollIntoView({ behavior: "smooth", block: "center" }), 150);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    construireAccordeon();
    initInteractions();
    ouvrirDepuisHash();
  });
})();
