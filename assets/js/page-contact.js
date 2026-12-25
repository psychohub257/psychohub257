/*
  PSYCHO HUB — Page Contact : sélection du canal (e-mail, WhatsApp,
  Facebook, appel). L'e-mail s'envoie depuis la messagerie du visiteur.
*/
(function () {
  "use strict";

  // --------------------------------------------------------------
  // Sélection du canal
  // --------------------------------------------------------------
  function initCanaux() {
    const boutons = document.querySelectorAll(".ph-canal-bouton");
    const panneaux = {
      email: document.getElementById("ph-canal-email"),
      whatsapp: document.getElementById("ph-canal-whatsapp"),
      facebook: document.getElementById("ph-canal-facebook"),
      appel: document.getElementById("ph-canal-appel"),
    };
    function activer(b) {
      boutons.forEach(x => x.setAttribute("aria-pressed", "false"));
      b.setAttribute("aria-pressed", "true");
      Object.entries(panneaux).forEach(([cle, panneau]) => { panneau.hidden = cle !== b.dataset.canal; });
    }
    boutons.forEach(b => b.addEventListener("click", () => activer(b)));
    // Présélection via l'URL (liens du pied de page) : contact.html?canal=whatsapp|facebook|appel|email
    const voulu = phGetQueryParam("canal");
    const cible = voulu && Array.from(boutons).find(b => b.dataset.canal === voulu);
    if (cible) activer(cible);
  }

  // --------------------------------------------------------------
  // Canal e-mail : ouvre la messagerie du visiteur avec le
  // destinataire, l'objet et le message qu'il a saisis.
  // --------------------------------------------------------------
  function initEmail() {
    const envoyer = document.getElementById("ph-mail-envoyer");
    if (!envoyer) return;
    const adresse = PH_CONFIG.EMAIL_RECEPTION;

    if (!adresse) {
      document.querySelector("#ph-canal-email .ph-mailme").innerHTML =
        "<p>L'adresse e-mail officielle n'a pas encore été renseignée. Merci d'utiliser un autre canal.</p>";
      return;
    }

    const objet = document.getElementById("ph-mail-objet");
    const corps = document.getElementById("ph-mail-corps");
    document.getElementById("ph-mail-a").textContent = adresse;

    function actualiser() {
      const texte = corps.value.replace(/\r?\n/g, "\r\n");
      envoyer.href = `mailto:${adresse}?subject=${encodeURIComponent(objet.value)}&body=${encodeURIComponent(texte)}`;
    }
    objet.addEventListener("input", actualiser);
    corps.addEventListener("input", actualiser);
    // Recalcul au clic : couvre le remplissage automatique du navigateur.
    envoyer.addEventListener("click", actualiser);
    actualiser();
  }

  // --------------------------------------------------------------
  // Canal WhatsApp
  // --------------------------------------------------------------
  function initWhatsapp() {
    const zone = document.getElementById("ph-whatsapp-action");
    const texte = document.getElementById("ph-whatsapp-message");
    if (!zone) return;
    function rendre() {
      if (PH_CONFIG.WHATSAPP_NUMERO) {
        const url = `https://wa.me/${PH_CONFIG.WHATSAPP_NUMERO}?text=${encodeURIComponent(texte.value)}`;
        zone.innerHTML = `<a class="ph-bouton ph-bouton--secondaire" href="${url}" target="_blank" rel="noopener">Ouvrir WhatsApp</a>`;
      } else {
        zone.innerHTML = `<button class="ph-bouton ph-bouton--desactive" disabled>WhatsApp non configuré</button><p class="ph-champ__aide" style="display:block;">Le numéro WhatsApp officiel n'a pas encore été renseigné (voir <code>assets/js/config.js</code>).</p>`;
      }
    }
    rendre();
    texte?.addEventListener("input", rendre);
  }

  // --------------------------------------------------------------
  // Canal Facebook
  // --------------------------------------------------------------
  function initFacebook() {
    const zone = document.getElementById("ph-facebook-action");
    if (!zone) return;
    if (PH_CONFIG.FACEBOOK_URL) {
      zone.innerHTML = `<a class="ph-bouton ph-bouton--secondaire" href="${phEscapeHtml(PH_CONFIG.FACEBOOK_URL)}" target="_blank" rel="noopener">Ouvrir la page Facebook</a>`;
    } else {
      zone.innerHTML = `<button class="ph-bouton ph-bouton--desactive" disabled>Page Facebook non configurée</button><p class="ph-champ__aide" style="display:block;">L'adresse de la page Facebook officielle n'a pas encore été renseignée (voir <code>assets/js/config.js</code>).</p>`;
    }
  }

  // --------------------------------------------------------------
  // Canal Appel simple
  // --------------------------------------------------------------
  function initAppel() {
    const zone = document.getElementById("ph-appel-action");
    if (!zone) return;
    if (PH_CONFIG.TELEPHONE_APPEL) {
      zone.innerHTML = `<a class="ph-bouton ph-bouton--secondaire" href="tel:${phEscapeHtml(PH_CONFIG.TELEPHONE_APPEL)}">Appeler ${phEscapeHtml(PH_CONFIG.TELEPHONE_APPEL)}</a>`;
    } else {
      zone.innerHTML = `<button class="ph-bouton ph-bouton--desactive" disabled>Numéro non configuré</button><p class="ph-champ__aide" style="display:block;">Le numéro de téléphone officiel n'a pas encore été renseigné (voir <code>assets/js/config.js</code>).</p>`;
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initCanaux();
    initEmail();
    initWhatsapp();
    initFacebook();
    initAppel();
  });
})();
