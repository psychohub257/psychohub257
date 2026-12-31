/*
  PsychoHub — Agrandissement des photos.
  Un clic (ou Entrée au clavier) sur une photo l'affiche en entier, en grand.
  Un nouveau clic n'importe où, ou la touche Échap, la referme. Aucun bouton.
  La photo de titre de l'accueil est une image de fond CSS : elle n'est pas concernée.
  Pour exclure une image : ajoutez-lui l'attribut data-ph-zoom="non".
*/
(function () {
  "use strict";
  if (window.PH_VISIONNEUSE || !window.HTMLDialogElement) return;
  window.PH_VISIONNEUSE = true;

  // Les logos ne sont pas des photos : leur comportement ne change pas.
  const EXCLUS = ".ph-logo img, .ph-nav-mobile__entete img, [class*='logo'] img, img[class*='logo'], [data-ph-zoom='non']";

  const style = document.createElement("style");
  style.textContent = `
    img[data-ph-zoomable] { cursor: zoom-in; }
    @media (hover: none) { img[data-ph-zoomable] { cursor: pointer; } }
    #ph-visionneuse { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none;
      margin: 0; padding: 2vmin; border: 0; box-sizing: border-box; background: rgba(10, 20, 17, 0.94);
      cursor: zoom-out; overflow: hidden; outline: none; }
    #ph-visionneuse[open] { display: flex; align-items: center; justify-content: center; }
    #ph-visionneuse::backdrop { background: transparent; }
    #ph-visionneuse img { width: 100%; height: 100%; object-fit: contain; }
    html.ph-zoom-ouvert { overflow: hidden; }
    @media print { #ph-visionneuse { display: none !important; } }
  `;
  document.head.appendChild(style);

  const boite = document.createElement("dialog");
  boite.id = "ph-visionneuse";
  boite.tabIndex = -1;
  boite.setAttribute("aria-label", "Photo agrandie");
  const grande = document.createElement("img");
  grande.alt = "";
  grande.setAttribute("data-ph-zoom", "non");
  boite.appendChild(grande);
  document.body.appendChild(boite);

  boite.addEventListener("click", (e) => { e.stopPropagation(); boite.close(); });
  // Échap ferme seulement la photo (pas une fenêtre ouverte en dessous).
  boite.addEventListener("keydown", (e) => { if (e.key === "Escape") e.stopPropagation(); });
  boite.addEventListener("close", () => document.documentElement.classList.remove("ph-zoom-ouvert"));

  function ouvrir(img) {
    if (!img.naturalWidth) return;                    // image absente ou pas encore chargée
    grande.src = img.currentSrc || img.src;
    grande.alt = img.alt || "";
    document.documentElement.classList.add("ph-zoom-ouvert");
    boite.showModal();
    boite.focus();
  }

  function photoVisee(e) {
    const cible = e.target;
    if (!cible || !cible.closest) return null;
    return cible.matches("img[data-ph-zoomable]") ? cible : null;
  }

  // Phase de capture : sur une carte-lien, le clic sur la photo l'agrandit au lieu de changer de page.
  document.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    const img = photoVisee(e);
    if (!img) return;
    e.preventDefault();
    e.stopPropagation();
    ouvrir(img);
  }, true);

  document.addEventListener("keydown", (e) => {
    if ((e.key !== "Enter" && e.key !== " ") || !e.target.matches || !e.target.matches("img[data-ph-zoomable]")) return;
    e.preventDefault();
    e.stopPropagation();
    ouvrir(e.target);
  }, true);

  // Un clic à la souris ne doit pas donner le focus à la photo (cela bloquerait les diaporamas).
  document.addEventListener("mousedown", (e) => {
    if (e.target.matches && e.target.matches("img[data-ph-zoomable]")) e.preventDefault();
  });

  function preparer(img) {
    if (img.matches(EXCLUS)) return;
    img.setAttribute("data-ph-zoomable", "");
    // Lecteurs d'écran : une photo qu'on peut ouvrir doit avoir un nom (et le rôle de bouton hors d'un lien).
    if (!img.closest("[aria-hidden='true']")) {
      if (!img.alt) img.alt = "Photo";
      if (!img.closest("a, button")) {
        img.setAttribute("role", "button");
        img.setAttribute("aria-label", "Agrandir : " + img.alt);
      }
    }
    img.onclick = img.onclick || function () {};   // iPhone / iPad : sans cela, Safari peut ignorer le toucher
    img.tabIndex = img.closest("[aria-hidden='true']") ? -1 : 0;   // copies de carrousel : hors clavier
  }
  function balayer(racine) {
    if (racine.nodeType !== 1) return;
    if (racine.tagName === "IMG") preparer(racine);
    racine.querySelectorAll("img").forEach(preparer);
  }

  balayer(document.body);
  // Les photos ajoutées ensuite (cartes, pagination, filtres…) sont prises en charge aussi.
  new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach(balayer)))
    .observe(document.body, { childList: true, subtree: true });
})();
