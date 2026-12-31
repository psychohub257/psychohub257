/*
  PsychoHub — En-tête, pied de page et navigation mobile partagés.
  Injectés en JavaScript sur chaque page pour éviter de dupliquer le
  même balisage HTML dix fois (voir cahier des charges, §6 : "éviter
  de dupliquer les mêmes données dans plusieurs pages"). Fonctionne
  sans serveur ni étape de build : simple <script src="..."> chargé
  par chaque page HTML.

  Chaque page doit définir, AVANT d'inclure ce fichier :
    const PH_PAGE = "accueil"; // identifiant de la page courante

  Le nom de la plateforme, son accroche et son logo sont lus depuis
  PH_CONFIG.PROFIL (assets/js/config.js) : pour renommer le site ou
  changer son logo, il suffit de modifier ce fichier de configuration,
  sans toucher à partials.js.
*/

// Résolution centralisée des URL : index.html reste à la racine,
// toutes les autres pages vivent dans /pages/.
const PH_IS_HOME = (typeof PH_PAGE !== "undefined" && PH_PAGE === "accueil");
function phPageUrl(file) { if (file === "index.html") return PH_IS_HOME ? "index.html" : "../index.html"; return PH_IS_HOME ? `pages/${file}` : file; }
function phAssetUrl(file) { return PH_IS_HOME ? file : `../${file}`; }

const PH_NAV_ITEMS = [
  { id: "accueil",    href: phPageUrl("index.html"),      label: "Accueil" },
  { id: "a-propos",   href: phPageUrl("a-propos.html"),   label: "À propos" },
  { id: "services",   href: phPageUrl("services.html"),   label: "Services" },
  { id: "actualites", href: phPageUrl("actualites.html"), label: "Actualités" },
  { id: "annuaire",   href: phPageUrl("annuaire.html"),   label: "Orientations" },
  { id: "contact",    href: phPageUrl("contact.html"),    label: "Contact" },
  { id: "faq",        href: phPageUrl("faq.html"),        label: "FAQ" },
];

// Logo original par défaut (pictogramme abstrait : deux formes en dialogue,
// inspiré du motif "orbites" du site) — aucune ressemblance avec une marque
// existante. Remplacé automatiquement par PH_CONFIG.PROFIL.LOGO_IMG si ce
// champ est renseigné dans assets/js/config.js.
const PH_LOGO_SVG_DEFAUT = `
<svg width="34" height="34" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <circle cx="24" cy="24" r="22" fill="#E7F3EF"/>
  <path d="M15 20c0-4.4 4-8 9-8s9 3.6 9 8-4 8-9 8c-1.1 0-2.1-.15-3-.43L16 30l1.3-4.9C15.8 23.8 15 22 15 20z" fill="#009B78"/>
  <path d="M33 29c0 3.3-3.3 6-7.3 6-.8 0-1.6-.1-2.3-.3l-4 1.6 1-3.7c-1.2-1-1.9-2.3-1.9-3.6 0-3.3 3.3-6 7.3-6s7.2 2.7 7.2 6z" fill="#FFB061"/>
</svg>`;

function phProfil() {
  const defaut = { NOM_PARTIE_1: "Psycho", NOM_PARTIE_2: "Hub", ACCROCHE: "", LOGO_IMG: "" };
  return (typeof PH_CONFIG !== "undefined" && PH_CONFIG.PROFIL) ? PH_CONFIG.PROFIL : defaut;
}

function phLogoHtml() {
  const profil = phProfil();
  if (profil.LOGO_IMG) {
    return `<img src="${phEscapeHtml(phAssetUrl(profil.LOGO_IMG))}" alt="" width="34" height="34" style="border-radius:8px;">`;
  }
  return PH_LOGO_SVG_DEFAUT;
}

function phNomHtml() {
  const profil = phProfil();
  return `<span class="ph-nom-1">${phEscapeHtml(profil.NOM_PARTIE_1)}</span><span class="ph-nom-2">${phEscapeHtml(profil.NOM_PARTIE_2)}</span>`;
}

function phRenderHeader() {
  const navLis = PH_NAV_ITEMS.map(item => {
    const current = item.id === PH_PAGE ? ' aria-current="page"' : "";
    return `<li><a class="ph-nav__lien" data-section-id="${item.id}" href="${item.href}"${current}>${item.label}</a></li>`;
  }).join("");

  const mobileLis = PH_NAV_ITEMS.map(item => {
    const current = item.id === PH_PAGE ? ' aria-current="page"' : "";
    return `<li><a class="ph-nav-mobile__lien" href="${item.href}"${current}>${item.label}</a></li>`;
  }).join("");

  return `
  <a href="#ph-contenu-principal" class="ph-skip-link">Aller au contenu principal</a>
  <header class="ph-entete">
    <div class="ph-conteneur ph-entete__barre">
      <a href="${phPageUrl("index.html")}" class="ph-logo">
        ${phLogoHtml()}
        <span class="ph-logo__texte notranslate" translate="no">${phNomHtml()}</span>
      </a>
      <div class="ph-entete__droite">
        <button type="button" class="ph-recherche__icone" id="ph-recherche-icone" aria-label="Rechercher sur le site" aria-expanded="false" aria-controls="ph-recherche-zone">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><circle cx="8.5" cy="8.5" r="6.5" stroke="currentColor" stroke-width="2"/><line x1="13.3" y1="13.3" x2="18" y2="18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
        <div class="ph-recherche" id="ph-recherche-zone">
          <label for="ph-recherche-champ" class="ph-visually-hidden">Rechercher sur le site</label>
          <input type="search" id="ph-recherche-champ" class="ph-recherche__champ" placeholder="Rechercher…" autocomplete="off">
          <div class="ph-recherche__resultats" id="ph-recherche-resultats" role="listbox" aria-label="Résultats de recherche"></div>
        </div>
        <div class="ph-langue notranslate" translate="no">
          <button type="button" class="ph-langue__bouton" id="ph-langue-bouton" aria-haspopup="true" aria-expanded="false">
            <span id="ph-langue-actuelle" class="ph-langue__nom-complet">Français</span>
            <span id="ph-langue-code" class="ph-langue__code" aria-hidden="true">FR</span> ▾
          </button>
          <div class="ph-langue__menu" id="ph-langue-menu" role="menu">
            <button type="button" class="ph-langue__option" role="menuitem" data-lang="fr" aria-current="true">Français</button>
            <button type="button" class="ph-langue__option" role="menuitem" data-lang="en">English</button>
            <button type="button" class="ph-langue__option" role="menuitem" data-lang="rn">Ikirundi</button>
            <button type="button" class="ph-langue__option" role="menuitem" data-lang="rw">Ikinyarwanda</button>
            <button type="button" class="ph-langue__option" role="menuitem" data-lang="sw">Kiswahili</button>
          </div>
        </div>
        <button type="button" class="ph-burger" id="ph-burger" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="ph-nav-mobile">
          <span></span><span></span><span></span>
        </button>
      </div>
    </div>
    <nav class="ph-nav" aria-label="Navigation principale">
      <div class="ph-conteneur">
        <ul class="ph-nav__liste">${navLis}</ul>
      </div>
    </nav>
  </header>
  <nav class="ph-nav-mobile" id="ph-nav-mobile" aria-label="Navigation mobile">
    <div class="ph-nav-mobile__panneau">
    <div class="ph-nav-mobile__entete">
      <a href="${phPageUrl("index.html")}" class="ph-logo">${phLogoHtml()}<span class="ph-logo__texte notranslate" translate="no">${phNomHtml()}</span></a>
      <button type="button" class="ph-nav-mobile__fermer" id="ph-nav-mobile-fermer" aria-label="Fermer le menu">×</button>
    </div>
    <ul class="ph-nav-mobile__liste">${mobileLis}</ul>
    </div>
  </nav>`;
}

function phRenderFooter() {
  const profil = phProfil();
  const urgenceTexte = (typeof PH_CONFIG !== "undefined" && PH_CONFIG.NUMERO_URGENCE)
    ? `En cas de danger immédiat, contactez sans attendre le <strong>${phEscapeHtml(PH_CONFIG.NUMERO_URGENCE)}</strong> ou un professionnel local compétent.`
    : `En cas de danger immédiat, contactez sans attendre les services d'urgence ou un professionnel local compétent.`;

  // PIED DE PAGE EN 3 COLONNES (fond vert conservé, voir .ph-pied dans components.css) :
  //   Col. 1 — © année (dynamique) + accroche  → texte : PH_CONFIG.PROFIL (config.js)
  //   Col. 2 — cadre des réseaux / contacts    → liens : PH_CONFIG.RESEAUX et coordonnées (config.js)
  //   Col. 3 — liens utiles                    → modifier la liste dans phRenderFooter() ci-dessous
  const liensUtiles = [
    { href: phPageUrl("confidentialite.html"), label: "Politique de confidentialité" },
    { href: phPageUrl("mentions.html"),        label: "Mentions légales" },
    { href: phPageUrl("contact.html"),         label: "Nous contacter" },
  ].map(l => `<a href="${l.href}">${l.label}</a>`).join("");

  return `
  <div class="ph-urgence" role="region" aria-label="Urgence"><div class="ph-conteneur">${urgenceTexte}</div></div>
  <footer class="ph-pied">
    <div class="ph-conteneur ph-pied__colonnes">
      <div class="ph-pied__col ph-pied__col--info">
        <p class="ph-pied__copyright notranslate" translate="no">© ${new Date().getFullYear()} ${phEscapeHtml(profil.NOM_PARTIE_1)}${phEscapeHtml(profil.NOM_PARTIE_2)}</p>
        <p class="ph-pied__accroche">${phEscapeHtml(profil.ACCROCHE)}</p>
      </div>
      <div class="ph-pied__col ph-pied__col--reseaux">
        <div class="ph-pied__reseaux" role="group" aria-label="Réseaux sociaux et moyens de communication">${phReseauxHtml()}</div>
      </div>
      <nav class="ph-pied__col ph-pied__col--liens ph-pied__liens" aria-label="Liens utiles">${liensUtiles}</nav>
    </div>
  </footer>`;
}

// Icônes du cadre « réseaux » du pied de page (pictogrammes génériques, 24×24).
const PH_ICONES_RESEAUX = {
  whatsapp: '<path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm0 2a8 8 0 0 1 6.9 12.1l-.2.4.6 2.3-2.3-.6-.4.2A8 8 0 1 1 12 4zm-3.1 3.6c-.2 0-.5 0-.7.3-.3.3-1 1-1 2.3s1 2.7 1.1 2.9c.2.2 2 3.1 4.8 4.2 2.3 1 2.8.8 3.3.7.5 0 1.6-.6 1.8-1.3.2-.6.2-1.2.2-1.3-.1-.1-.3-.2-.6-.3l-2-1c-.3-.1-.5-.2-.7.2l-.5.8c-.2.2-.4.3-.7.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.1c-.2-.5-.4-.5-.6-.5h-.6z"/>',
  facebook: '<path d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.9.4-1.7 1.8-1.7h1.6V3.8c-.3 0-1.3-.2-2.4-.2-2.5 0-4.1 1.5-4.1 4.2v2.7H7.6v3.3h2.8V22z"/>',
  linkedin: '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.06c.53-1 1.84-2 3.8-2 4.07 0 4.84 2.67 4.84 6.15V21h-4v-5.1c0-1.22-.02-2.78-1.7-2.78-1.7 0-1.96 1.33-1.96 2.69V21h-4z"/>',
  tiktok: '<path d="M16.6 3c.3 2.3 1.6 3.7 3.9 3.9v3.1c-1.3.1-2.5-.3-3.8-1.1v5.9c0 3.7-3 6-6 6s-6-2.5-6-5.9c0-3.9 3.4-6.4 7.1-5.7v3.2c-1.6-.5-3.4.4-3.4 2.4 0 1.5 1.2 2.6 2.7 2.6 1.6 0 2.7-1.1 2.7-2.9V3z"/>',
  youtube: '<path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.27 5 12 5 12 5s-6.27 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2C2 8.78 2 12 2 12s0 3.22.4 4.8a2.5 2.5 0 0 0 1.76 1.77C5.73 19 12 19 12 19s6.27 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77C22 15.22 22 12 22 12s0-3.22-.4-4.8zM10 15V9l5.2 3z"/>',
  instagram: '<path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.3-3.2a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z"/>',
  gmail: '<path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4.2-8 5-8-5V6l8 5 8-5z"/>',
  appel: '<path d="M6.6 10.8c1.4 2.7 3.6 4.9 6.3 6.3l2.1-2.1c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.6c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.4 0 .8-.2 1L6.6 10.8z"/>',
};

// Liens du cadre « réseaux » : ouvrent DIRECTEMENT l'application correspondante de l'appareil
// (WhatsApp, messagerie, téléphone, Facebook, Instagram…). Adresse = celle de config.js ;
// à défaut, lien générique de la plateforme (ou de l'application) — à remplacer dans config.js.
function phReseauxHtml() {
  const c = (typeof PH_CONFIG !== "undefined") ? PH_CONFIG : {};
  const r = c.RESEAUX || {};
  const liste = [
    { cle: "whatsapp",  nom: "WhatsApp", url: c.WHATSAPP_NUMERO ? `https://wa.me/${encodeURIComponent(c.WHATSAPP_NUMERO)}` : "https://api.whatsapp.com/send", externe: true },
    { cle: "facebook",  nom: "Facebook", url: r.facebook || c.FACEBOOK_URL || "https://www.facebook.com/", externe: true },
    { cle: "instagram", nom: "Instagram", url: r.instagram || "https://www.instagram.com/", externe: true },
    { cle: "linkedin",  nom: "LinkedIn", url: r.linkedin || "https://www.linkedin.com/", externe: true },
    { cle: "tiktok",    nom: "TikTok",   url: r.tiktok || "https://www.tiktok.com/", externe: true },
    { cle: "youtube",   nom: "YouTube",  url: r.youtube || "https://www.youtube.com/", externe: true },
    { cle: "gmail",     nom: "Gmail (e-mail)", url: `mailto:${c.EMAIL_RECEPTION || ""}`, externe: false },
    { cle: "appel",     nom: "Appel téléphonique", url: `tel:${c.TELEPHONE_APPEL || ""}`, externe: false },
  ];
  return liste.map(l => `<a class="ph-pied__reseau ph-pied__reseau--${l.cle}" href="${phEscapeHtml(l.url)}"${l.externe ? ' target="_blank" rel="noopener noreferrer"' : ""} aria-label="${l.nom}" title="${l.nom}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${PH_ICONES_RESEAUX[l.cle]}</svg></a>`).join("");
}

// Assistant du site ("IA") : sur chaque page, seul son bouton est affiché. Le code
// (assets/js/assistant.js) n'est téléchargé qu'au premier appui, puis le panneau s'ouvre.
function phChargerAssistant() {
  if (document.getElementById("ph-assistant-racine")) return;
  document.body.insertAdjacentHTML("beforeend", `<div id="ph-assistant-racine" data-amorce="1">
    <button type="button" id="ph-assistant-bouton" aria-haspopup="dialog" aria-expanded="false">
      <span class="ph-assistant-bouton__icone" aria-hidden="true">${phIcon("bot", { taille: 20 })}</span>
      <span class="ph-assistant-bouton__sigle">IA</span>
      <span class="ph-assistant-bouton__infobulle" aria-hidden="true">Demander à l'IA</span>
      <span class="ph-visually-hidden">Ouvrir l'assistant du site (questions-réponses)</span>
    </button>
  </div>`);
  const bouton = document.getElementById("ph-assistant-bouton");
  bouton.addEventListener("click", function () {
    if (document.getElementById("ph-assistant-script")) return;   // déjà en cours de chargement
    bouton.setAttribute("aria-busy", "true");
    const script = document.createElement("script");
    script.id = "ph-assistant-script";
    script.src = phAssetUrl("assets/js/assistant.js");
    script.onload = function () { const b = document.getElementById("ph-assistant-bouton"); if (b) b.click(); };
    script.onerror = function () { script.remove(); bouton.removeAttribute("aria-busy"); };   // nouvel essai possible
    document.body.appendChild(script);
  });
}

// Arrivée sur une page avec une ancre : réaligne sur la cible tant que la personne n'a pas fait défiler.
function phRealignerAncre() {
  if (location.hash.length < 2) return;
  // Après une actualisation, le navigateur retrouve lui-même l'endroit où l'on était.
  const navigation = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  if (navigation && navigation.type === "reload") return;
  let cible = null;
  try { cible = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (_) { /* hash invalide */ }
  if (!cible || cible.classList.contains("ph-accordeon__item")) return;
  let manuel = false;
  ["wheel", "touchstart", "keydown", "mousedown"].forEach(ev =>
    window.addEventListener(ev, () => { manuel = true; }, { once: true, passive: true }));
  const aligner = () => { if (!manuel) cible.scrollIntoView({ behavior: "instant", block: "start" }); };
  aligner();
  if (document.readyState === "complete") aligner(); else window.addEventListener("load", aligner, { once: true });
  setTimeout(aligner, 400);
  setTimeout(aligner, 1200);
}

// Fichiers gardés sur l'appareil (retour rapide, consultation hors connexion) : voir sw.js.
function phActiverHorsLigne() {
  if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register(phAssetUrl("sw.js")).catch(function () { /* le site fonctionne sans */ });
  }, { once: true });
}

// Agrandissement des photos au clic : voir assets/js/visionneuse.js.
function phChargerVisionneuse() {
  if (document.getElementById("ph-visionneuse-script")) return;
  const script = document.createElement("script");
  script.id = "ph-visionneuse-script";
  script.src = phAssetUrl("assets/js/visionneuse.js");
  document.body.appendChild(script);
}

// Partage natif avec solution de secours fiable sur ordinateur et dans les WebView.
function phInitialiserPartage() {
  if (document.documentElement.dataset.phShareReady === "true") return;
  document.documentElement.dataset.phShareReady = "true";

  async function phCopierTexte(texte) {
    // Clipboard API (HTTPS/localhost), puis repli compatible avec les navigateurs desktop.
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(texte);
        return true;
      } catch (_) {
        // Certaines permissions/navigateur refusent writeText : essayer execCommand.
      }
    }

    const zone = document.createElement("textarea");
    zone.value = texte;
    zone.setAttribute("readonly", "");
    zone.setAttribute("aria-hidden", "true");
    zone.style.position = "fixed";
    zone.style.left = "-9999px";
    zone.style.top = "0";
    zone.style.opacity = "0";
    document.body.appendChild(zone);

    let copie = false;
    try {
      zone.focus();
      zone.select();
      zone.setSelectionRange(0, zone.value.length);
      copie = document.execCommand("copy");
    } finally {
      zone.remove();
    }
    return copie;
  }

  document.addEventListener("click", async function (event) {
    const cible = event.target;
    if (!cible || typeof cible.closest !== "function") return;
    const bouton = cible.closest("[data-ph-share]");
    if (!bouton) return;

    event.preventDefault();
    if (bouton.dataset.phSharing === "true") return;
    bouton.dataset.phSharing = "true";

    // « imprimer=1 » ne doit pas être partagé : il lancerait l'impression chez le destinataire.
    const adresse = new URL(bouton.getAttribute("data-share-url") || window.location.href, window.location.href);
    adresse.searchParams.delete("imprimer");
    const url = adresse.href;
    const title = bouton.getAttribute("data-share-title") || document.title;
    const texte = `${title} — ${url}`;

    // Message affiché à part : le bouton (rond, avec une icône) n'est jamais modifié.
    function messageTemporaire(message) {
      let bulle = document.getElementById("ph-partage-message");
      if (!bulle) {
        bulle = document.createElement("div");
        bulle.id = "ph-partage-message";
        bulle.setAttribute("role", "status");
        bulle.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:10000;max-width:90vw;padding:10px 16px;border-radius:10px;background:#17302a;color:#fff;font-size:14px;text-align:center;overflow-wrap:anywhere;user-select:text";
        document.body.appendChild(bulle);
      }
      bulle.textContent = message;
      bulle.hidden = false;
      clearTimeout(bulle.minuteur);
      bulle.minuteur = setTimeout(function () { bulle.hidden = true; }, message.length > 40 ? 9000 : 2400);
    }

    try {
      // Tenter le partage natif lorsqu'il existe (mobile et navigateurs desktop compatibles).
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({ title, text: title, url });
          return;
        } catch (erreurPartage) {
          // Une annulation volontaire ne doit pas déclencher une copie inattendue.
          if (erreurPartage && erreurPartage.name === "AbortError") return;
          // Si le partage natif est indisponible/refusé sur ordinateur, copier le lien.
        }
      }

      const copie = await phCopierTexte(texte);
      messageTemporaire(copie ? "Lien copié !" : "Copiez ce lien : " + url);
    } catch (_) {
      messageTemporaire("Copiez ce lien : " + url);
    } finally {
      delete bouton.dataset.phSharing;
    }
  });
}
function phInjectPartials() {
  const enteteNode = document.getElementById("ph-entete-placeholder");
  const piedNode = document.getElementById("ph-pied-placeholder");
  if (enteteNode) enteteNode.outerHTML = phRenderHeader();
  if (piedNode) piedNode.outerHTML = phRenderFooter();
  phInitialiserPartage();
  phChargerAssistant();
  phChargerVisionneuse();
  setTimeout(phRealignerAncre, 0);
  phActiverHorsLigne();
}

document.addEventListener("DOMContentLoaded", phInjectPartials);
