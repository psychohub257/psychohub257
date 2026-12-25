/*
  PSYCHO HUB — Page Contact : sélection de canal + formulaire e-mail réel
  (via EmailJS, service tiers compatible avec un hébergement 100% statique),
  avec validation client, anti-spam (honeypot + délai minimal), et AUCUNE
  simulation d'envoi réussi si le service n'est pas configuré.
*/
(function () {
  "use strict";

  const horodatageChargement = Date.now();
  let emailjsCharge = false;

  function chargerEmailJs(callback) {
    if (emailjsCharge) { callback(); return; }
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js";
    script.onload = () => {
      emailjsCharge = true;
      try { emailjs.init({ publicKey: PH_CONFIG.EMAILJS_PUBLIC_KEY }); } catch (e) { /* ignore */ }
      callback();
    };
    script.onerror = () => callback(new Error("Impossible de charger le service d'envoi (connexion internet requise)."));
    document.body.appendChild(script);
  }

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
  // Canal e-mail
  // --------------------------------------------------------------
  function emailJsConfigure() {
    return !!(PH_CONFIG.EMAILJS_SERVICE_ID && PH_CONFIG.EMAILJS_TEMPLATE_ID && PH_CONFIG.EMAILJS_PUBLIC_KEY);
  }

  function initFormulaireEmail() {
    const form = document.getElementById("ph-formulaire-contact");
    if (!form) return;
    const alerteConfig = document.getElementById("ph-alerte-email-config");
    const alerteSucces = document.getElementById("ph-alerte-succes");
    const alerteErreur = document.getElementById("ph-alerte-erreur");
    const alerteErreurTexte = document.getElementById("ph-alerte-erreur-texte");
    const boutonEnvoyer = document.getElementById("ph-bouton-envoyer");

    if (!emailJsConfigure()) {
      alerteConfig.classList.add("ph-visible");
      alerteConfig.innerHTML = `<span aria-hidden="true">${phIcon("info", { taille: 16 })}</span><span>Le service d'envoi n'est pas encore configuré par le responsable du site (voir <code>assets/js/config.js</code>). Le formulaire ci-dessous reste fonctionnel pour la validation, mais aucun message ne peut être transmis tant que ce service n'est pas activé — en attendant, utilisez un autre canal de contact.</span>`;
    }

    function validerChamp(id, condition) {
      const champ = document.getElementById(id).closest(".ph-champ");
      champ.classList.toggle("ph-champ--erreur", !condition);
      return condition;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      alerteSucces.classList.remove("ph-visible");
      alerteErreur.classList.remove("ph-visible");

      const email = document.getElementById("ph-champ-email").value;
      const objet = document.getElementById("ph-champ-objet").value;
      const message = document.getElementById("ph-champ-message").value;
      const piege = document.getElementById("ph-site-web").value;

      const emailOk = validerChamp("ph-champ-email", phEmailValide(email));
      const objetOk = validerChamp("ph-champ-objet", objet.trim().length > 0);
      const messageOk = validerChamp("ph-champ-message", message.trim().length >= 10);
      if (!emailOk || !objetOk || !messageOk) return;

      // Anti-spam : champ piège rempli, ou soumission anormalement rapide (< 3s)
      if (piege.trim() !== "" || Date.now() - horodatageChargement < 3000) {
        alerteErreurTexte.textContent = "La soumission a été bloquée par la protection anti-spam. Merci de réessayer.";
        alerteErreur.classList.add("ph-visible");
        return;
      }

      if (!emailJsConfigure()) {
        alerteErreurTexte.textContent = "Le service d'envoi n'est pas configuré : votre message n'a pas pu être transmis. Merci d'utiliser un autre canal de contact ci-dessus.";
        alerteErreur.classList.add("ph-visible");
        return;
      }

      boutonEnvoyer.disabled = true;
      boutonEnvoyer.textContent = "Envoi en cours…";
      chargerEmailJs(function (erreurChargement) {
        if (erreurChargement) {
          alerteErreurTexte.textContent = erreurChargement.message;
          alerteErreur.classList.add("ph-visible");
          boutonEnvoyer.disabled = false;
          boutonEnvoyer.textContent = "Envoyer le message";
          return;
        }
        emailjs.send(PH_CONFIG.EMAILJS_SERVICE_ID, PH_CONFIG.EMAILJS_TEMPLATE_ID, {
          from_email: email, objet: objet, message: message,
          to_email: PH_CONFIG.EMAIL_RECEPTION || "(non configuré)",
        }).then(function () {
          alerteSucces.classList.add("ph-visible");
          form.reset();
        }).catch(function (err) {
          alerteErreurTexte.textContent = "L'envoi a échoué (" + (err && err.text ? err.text : "erreur du service") + "). Merci de réessayer ou d'utiliser un autre canal.";
          alerteErreur.classList.add("ph-visible");
        }).finally(function () {
          boutonEnvoyer.disabled = false;
          boutonEnvoyer.textContent = "Envoyer le message";
        });
      });
    });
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
    initFormulaireEmail();
    initWhatsapp();
    initFacebook();
    initAppel();
  });
})();
