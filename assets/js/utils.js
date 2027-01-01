/*
  PsychoHub — Fonctions utilitaires partagées (sécurité, formatage).
  Chargé avant les scripts spécifiques à chaque page.
*/

// Échappement HTML systématique avant toute insertion de texte dynamique
// dans le DOM (protection XSS de base, en plus de l'usage de textContent
// chaque fois que possible).
function phEscapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function phGetQueryParam(nom) {
  const params = new URLSearchParams(window.location.search);
  return params.get(nom);
}

// Page et filtres d'une liste gardés dans l'adresse : une actualisation reste au même endroit.
// valeurs : { nom: valeur } — une valeur vide retire le paramètre ; les autres paramètres et l'ancre sont conservés.
function phMemoriserDansAdresse(valeurs) {
  try {
    const params = new URLSearchParams(window.location.search);
    Object.entries(valeurs).forEach(([nom, valeur]) => { if (valeur) params.set(nom, valeur); else params.delete(nom); });
    const requete = params.toString();
    const adresse = location.pathname + (requete ? "?" + requete : "") + location.hash;
    if (adresse !== location.pathname + location.search + location.hash) history.replaceState(history.state, "", adresse);
  } catch (_) { /* adresse non modifiable (fichier ouvert en local) : la liste fonctionne sans */ }
}
// Numéro de page noté dans l'adresse, ou 0 s'il n'y en a pas.
function phPageDepuisAdresse(nom) {
  const n = parseInt(phGetQueryParam(nom), 10);
  return n > 0 ? n : 0;
}

function phFormatDateFr(iso) {
  try {
    const d = new Date(iso + "T00:00:00");
    return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(d);
  } catch (e) {
    return iso;
  }
}

const PH_PALETTE_AVATAR = ["#008566", "#C86400", "#00765C", "#9F4F00", "#1C6E8C"];
function phHashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) { h = (h << 5) - h + str.charCodeAt(i); h |= 0; }
  return Math.abs(h);
}
function phCouleurAvatar(seed) {
  return PH_PALETTE_AVATAR[phHashString(seed) % PH_PALETTE_AVATAR.length];
}
function phInitiales(nom) {
  const mots = nom.replace(/^(Centre|Association|Organisation|Service|Cabinet)\s+(d'|de\s+)?/i, "").trim().split(/\s+/);
  const lettres = mots.slice(0, 2).map(m => m.charAt(0).toUpperCase()).join("");
  return lettres || nom.charAt(0).toUpperCase();
}

// ====================================================================
// ICÔNES PROFESSIONNELLES PARTAGÉES (remplace tous les émojis du site public)
// Traits fins SVG ("currentColor"), mêmes paramètres visuels partout.
// Équivalent côté admin : admin/assets/js/admin-core.js → util.icon().
// Les deux jeux sont dupliqués volontairement (pas de runtime JS commun
// entre le site public et l'administration) mais gardent EXACTEMENT les
// mêmes tracés SVG pour rester visuellement identiques. Modifier un
// dessin ici => reporter le même changement côté admin (voir
// docs/A-PERSONNALISER.md).
// ====================================================================
const PH_ICON_PATHS = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  structures: '<path d="M4 21V6a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v15"/><path d="M12 10h6a1 1 0 0 1 1 1v10"/><path d="M4 21h16"/><path d="M7 8h1M10 8h1M7 12h1M10 12h1M7 16h1M10 16h1M15 13h1M15 17h1"/>',
  newspaper: '<path d="M4 4h12a2 2 0 0 1 2 2v13a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2z"/><path d="M18 9h2a1 1 0 0 1 1 1v8.5a1.5 1.5 0 0 1-3 0V5"/><line x1="7" y1="8" x2="13" y2="8"/><line x1="7" y1="11" x2="13" y2="11"/><line x1="7" y1="14" x2="13" y2="14"/><line x1="7" y1="17" x2="10" y2="17"/>',
  faq: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9.3a2.8 2.8 0 0 1 5.4.9c0 1.9-2.6 1.9-2.6 3.8"/><line x1="12" y1="17" x2="12" y2="17.01"/>',
  document: '<path d="M7 3h7l5 5v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="16.5" x2="15" y2="16.5"/><line x1="9" y1="9.5" x2="11" y2="9.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><line x1="12" y1="18" x2="12" y2="21"/><line x1="9" y1="21" x2="15" y2="21"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17.5" cy="9" r="2.3"/><path d="M15.7 14.8c2.6.2 4.3 2 4.3 4.7"/>',
  puzzle: '<path d="M9 4h3a1 1 0 0 1 1 1v2.2a1.6 1.6 0 0 0 2.8 1 1.6 1.6 0 0 1 2.8 1V12a1 1 0 0 1-1 1h-2.2a1.6 1.6 0 0 0-1 2.8 1.6 1.6 0 0 1-1 2.8H10a1 1 0 0 1-1-1v-2.2a1.6 1.6 0 0 0-2.8-1A1.6 1.6 0 0 1 4 13.6V10a1 1 0 0 1 1-1h2.2a1.6 1.6 0 0 0 1-2.8A1.6 1.6 0 0 1 9 5.2z"/>',
  map: '<path d="M9 4 4 6v14l5-2 6 2 5-2V4l-5 2-6-2z"/><line x1="9" y1="4" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="20"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><line x1="16" y1="3" x2="16" y2="7"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="14" x2="8" y2="14.01"/><line x1="12" y1="14" x2="12" y2="14.01"/><line x1="16" y1="14" x2="16" y2="14.01"/>',
  bot: '<rect x="4" y="7" width="16" height="11" rx="3"/><line x1="12" y1="3" x2="12" y2="7"/><circle cx="12" cy="3" r="1"/><circle cx="8.5" cy="12.5" r="1.2"/><circle cx="15.5" cy="12.5" r="1.2"/><path d="M8 16.5h8"/>',
  message: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.3 8.3 0 0 1-3.8-.9L4 20l1.1-4a8.4 8.4 0 0 1-1.1-4.2A8.5 8.5 0 0 1 12.5 3 8.5 8.5 0 0 1 21 11.5z"/><path d="M10 10a2 2 0 0 1 3.8-.9c.4.8-.1 1.4-.8 1.9-.6.5-1 .8-1 1.6"/><line x1="12" y1="15.2" x2="12" y2="15.21"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><line x1="15.3" y1="15.3" x2="20" y2="20"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 13a7.1 7.1 0 0 0 0-2l2-1.2-2-3.5-2.3.6a7.2 7.2 0 0 0-1.7-1l-.4-2.4h-4l-.4 2.4a7.2 7.2 0 0 0-1.7 1l-2.3-.6-2 3.5L6.6 11a7.1 7.1 0 0 0 0 2l-2 1.2 2 3.5 2.3-.6a7.2 7.2 0 0 0 1.7 1l.4 2.4h4l.4-2.4a7.2 7.2 0 0 0 1.7-1l2.3.6 2-3.5z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="m4 17 5-5 3.5 3.5L17 10l4 4"/>',
  download: '<path d="M4 9V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v4"/><rect x="3" y="9" width="18" height="11" rx="1.5"/><line x1="8" y1="14" x2="16" y2="14"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v4h4"/><line x1="12" y1="8" x2="12" y2="12.5"/><line x1="12" y1="12.5" x2="15" y2="14.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  menu: '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>',
  door: '<path d="M7 21V4a1 1 0 0 1 1-1h7l3 3v15"/><line x1="4" y1="21" x2="20" y2="21"/><circle cx="13.3" cy="12" r="1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><line x1="3.3" y1="9" x2="20.7" y2="9"/><line x1="3.3" y1="15" x2="20.7" y2="15"/>',
  upload: '<path d="M12 20V9"/><path d="m7 13 5-5 5 5"/><path d="M5 20h14"/>',
  edit: '<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17z"/><line x1="13.5" y1="7.5" x2="16.5" y2="10.5"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
  check: '<path d="M4 12.5 9.5 18 20 6.5"/>',
  "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m7.5 12.5 3 3 6-6.5"/>',
  warning: '<path d="M12 3.5 21 19.5H3z"/><line x1="12" y1="9.5" x2="12" y2="13.5"/><line x1="12" y1="16.5" x2="12" y2="16.51"/>',
  info: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><line x1="12" y1="8" x2="12" y2="8.01"/>',
  close: '<line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/>',
  sparkle: '<path d="M9 3 10.5 7.5 15 9 10.5 10.5 9 15 7.5 10.5 3 9 7.5 7.5z"/><path d="M18 13l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
  "thumbs-up": '<path d="M7 11v9H4v-9z"/><path d="M7 11l3.5-7a2 2 0 0 1 2 2.2L11.5 9H18a2 2 0 0 1 1.9 2.7l-2 6A2 2 0 0 1 16 19H9a2 2 0 0 1-2-2"/>',
  "thumbs-down": '<path d="M17 13V4h3v9z"/><path d="M17 13l-3.5 7a2 2 0 0 1-2-2.2l1-3.8H6a2 2 0 0 1-1.9-2.7l2-6A2 2 0 0 1 8 4h7a2 2 0 0 1 2 2"/>',
  save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h8V4"/><path d="M8 20v-6h8v6"/>',
  tag: '<path d="M3 11V4h7l10 10-7 7z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15 9-2 6-6 2 2-6z"/>',
  "map-pin": '<path d="M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.3"/>',
  phone: '<path d="M5 4h3l2 5-2.3 1.6a11 11 0 0 0 5.7 5.7L15 14l5 2v3a2 2 0 0 1-2.2 2A16 16 0 0 1 3 7.2 2 2 0 0 1 5 4z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>',
  building: '<rect x="4" y="3" width="11" height="18" rx="1"/><path d="M15 9h5v12h-5"/><line x1="7" y1="7" x2="7" y2="7.01"/><line x1="10.5" y1="7" x2="10.5" y2="7.01"/><line x1="7" y1="11" x2="7" y2="11.01"/><line x1="10.5" y1="11" x2="10.5" y2="11.01"/><line x1="7" y1="15" x2="7" y2="15.01"/><line x1="10.5" y1="15" x2="10.5" y2="15.01"/>',
  ticket: '<path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><line x1="14" y1="7" x2="14" y2="17" stroke-dasharray="2 2"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2"/><line x1="8" y1="5" x2="8" y2="19"/><line x1="16" y1="5" x2="16" y2="19"/><line x1="3" y1="9.5" x2="8" y2="9.5"/><line x1="3" y1="14.5" x2="8" y2="14.5"/><line x1="16" y1="9.5" x2="21" y2="9.5"/><line x1="16" y1="14.5" x2="21" y2="14.5"/>',
  send: '<path d="M3 11.5 20 4l-6.5 17-3-7.5z"/><path d="M20 4 10.5 13.5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="1.5"/><path d="M15 9V5.5A1.5 1.5 0 0 0 13.5 4H5.5A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15H9"/>',
  // Icône de partage « classique » à deux bifurcations (trois points reliés
  // par deux traits), utilisée pour tous les boutons « Partager… » du site.
  share: '<circle cx="18" cy="5" r="2.3"/><circle cx="6" cy="12" r="2.3"/><circle cx="18" cy="19" r="2.3"/><line x1="8.1" y1="10.8" x2="15.9" y2="6.2"/><line x1="8.1" y1="13.2" x2="15.9" y2="17.8"/>'
};

// phIcon("cle", {taille, classe, style}) → balise <svg> inline prête à insérer
// (innerHTML) à la place d'un émoji. Inconnue => repli discret (point).
function phIcon(nom, opts) {
  opts = opts || {};
  const taille = opts.taille || 18;
  const inner = PH_ICON_PATHS[nom];
  if (!inner) return `<svg width="${taille}" height="${taille}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>`;
  const cls = opts.classe ? ` class="${opts.classe}"` : "";
  const style = `display:inline-block;vertical-align:-0.2em;flex:none;${opts.style || ""}`;
  return `<svg${cls} width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ` +
    `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="${style}">${inner}</svg>`;
}

// Bloc "média" réutilisable pour les cartes (Services, Actualités, accueil) :
// affiche l'image personnalisée si le champ "image" est renseigné, sinon
// retombe sur un pictogramme + dégradé de secours. Voir docs/A-PERSONNALISER.md.
// "emoji" conserve son nom historique pour ne pas casser les appels existants,
// mais attend désormais la CLÉ d'une icône phIcon() (ex. "newspaper"), pas un
// caractère emoji littéral.
// Chemin d'une image du site vu depuis la page en cours.
function phCheminImage(image) {
  return (typeof PH_PAGE !== "undefined" && PH_PAGE !== "accueil" && !/^(?:https?:|data:|blob:|\.\.\/)/i.test(image)) ? `../${image}` : image;
}

function phMediaHtml(image, emoji, degrade) {
  if (image) {
    const imageUrl = phCheminImage(image);
    return `<div class="ph-carte__media" style="background:${degrade};">
      <img src="${phEscapeHtml(imageUrl)}" alt="" loading="lazy">
    </div>`;
  }
  return `<div class="ph-carte__media" style="background:${degrade};" aria-hidden="true">${phIcon(emoji, { taille: 40 })}</div>`;
}

/* ============ VIDÉOS AJOUTÉES PAR UN SIMPLE LIEN (champ « video » des publications et événements) ============ */
// Lien → { nom, url, lecteur, fichier, miniature, vertical } ; null si ce n'est pas un lien web.
//   lecteur   : adresse du lecteur à afficher sur le site ("" : le visiteur ouvre la vidéo sur la plateforme)
//   miniature : image fournie par la plateforme ("" : la photo de l'élément sert de miniature)
function phLireVideo(lien) {
  let u;
  try { u = new URL(String(lien || "").trim()); } catch (_) { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const hote = u.hostname.toLowerCase().replace(/^(www|m|web|mobile|music)\./, "");
  const chemin = u.pathname;
  const v = { nom: hote, url: u.href, lecteur: "", fichier: false, miniature: "", vertical: false };
  let m;
  if (hote === "youtu.be" || hote === "youtube.com" || hote === "youtube-nocookie.com") {
    v.nom = "YouTube";
    m = chemin.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/);
    const id = hote === "youtu.be" ? chemin.split("/")[1] : u.searchParams.get("v") || (m && m[1]);
    if (/^[\w-]{11}$/.test(id || "")) {
      const t = String(u.searchParams.get("t") || u.searchParams.get("start") || "").match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
      const debut = t ? (Number(t[1]) || 0) * 3600 + (Number(t[2]) || 0) * 60 + (Number(t[3]) || 0) : 0;
      v.lecteur = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1${debut ? "&start=" + debut : ""}`;
      v.miniature = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
      v.vertical = chemin.startsWith("/shorts/");
    }
  } else if (hote === "facebook.com" || hote === "fb.watch" || hote === "fb.com") {
    v.nom = "Facebook";
    // Lecture sur le site : adresse complète d'une vidéo publique (les liens raccourcis s'ouvrent sur Facebook).
    const complet = /\/videos\/(?:[^/]+\/)?\d+/.test(chemin) || /^\/reel\/\d+/.test(chemin) ||
      (/^\/(watch|video\.php)\/?$/.test(chemin) && /^\d+$/.test(u.searchParams.get("v") || ""));
    if (hote === "facebook.com" && complet) {
      v.lecteur = "https://www.facebook.com/plugins/video.php?show_text=false&autoplay=true&href=" + encodeURIComponent(u.href);
      v.vertical = chemin.startsWith("/reel/");
    }
  } else if (hote === "vimeo.com" || hote === "player.vimeo.com") {
    v.nom = "Vimeo";
    m = chemin.match(/^\/(?:video\/)?(\d+)(?:\/(\w+))?\/?$/);
    if (m) {
      const h = u.searchParams.get("h") || m[2];
      v.lecteur = `https://player.vimeo.com/video/${m[1]}?autoplay=1${h ? "&h=" + encodeURIComponent(h) : ""}`;
    }
  } else if (hote === "dailymotion.com" || hote === "dai.ly") {
    v.nom = "Dailymotion";
    m = chemin.match(hote === "dai.ly" ? /^\/(\w+)/ : /^\/video\/(\w+)/);
    if (m) {
      v.lecteur = `https://www.dailymotion.com/embed/video/${m[1]}?autoplay=1`;
      v.miniature = `https://www.dailymotion.com/thumbnail/video/${m[1]}`;
    }
  } else if (hote === "tiktok.com" || hote === "vm.tiktok.com") {
    v.nom = "TikTok";
    m = chemin.match(/\/video\/(\d+)/);
    if (m) { v.lecteur = `https://www.tiktok.com/player/v1/${m[1]}?autoplay=1`; v.vertical = true; }
  } else if (hote === "instagram.com") {
    v.nom = "Instagram";
    m = chemin.match(/^\/(p|reel|tv)\/([\w-]+)/);
    if (m) { v.lecteur = `https://www.instagram.com/${m[1]}/${m[2]}/embed/`; v.vertical = true; }
  } else if (/\.(mp4|webm|ogv|m4v)$/i.test(chemin)) {
    v.fichier = true; v.lecteur = u.href;
  }
  return v;
}

const PH_SVG_LECTURE = '<span class="ph-video__rond" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M8 5.5v13l11-6.5z"/></svg></span>';
function phAttributsVideo(element) {
  const titre = phEscapeHtml(element.titre || "");
  return `data-ph-video="${phEscapeHtml(element.video)}" data-ph-video-titre="${titre}" aria-label="Lire la vidéo : ${titre}"`;
}

// Miniature indisponible (hors connexion, vidéo retirée) : image suivante, sinon le fond coloré avec le bouton.
function phMiniatureSecours(img) {
  const suite = (img.getAttribute("data-secours") || "").split("|").filter(Boolean);
  img.classList.remove("ph-video__yt");
  if (!suite.length) { img.remove(); return; }
  img.setAttribute("data-secours", suite.slice(1).join("|"));
  img.src = suite[0];
}

// Lecture automatique à l'ouverture d'une fiche : avec le son quand le navigateur l'accepte (Chrome, après un
// clic sur le site) ; sinon sans le son, pour que la vidéo démarre quand même (bouton du son dans le lecteur).
function phSonAutorise() {
  if (!/Chrome\/|Chromium\//.test(navigator.userAgent) || /iP(hone|ad|od)/.test(navigator.userAgent)) return false;
  let venuDuSite = false;
  try { venuDuSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (_) { /* adresse illisible */ }
  const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  return venuDuSite && (!nav || nav.type === "navigate");
}

// YouTube refuse la lecture intégrée quand le site est ouvert par double-clic sur un fichier.
function phLectureImpossibleEnLocal(v) { return location.protocol === "file:" && v.nom === "YouTube"; }

// Le lecteur lui-même (« titre » déjà échappé).
function phLecteurVideo(v, titre, muet) {
  if (v.fichier) return `<video src="${phEscapeHtml(v.url)}" controls autoplay playsinline${muet ? " muted" : ""}></video>`;
  const adresse = muet ? v.lecteur + (v.lecteur.includes("?") ? "&" : "?") + (v.nom === "Vimeo" || v.nom === "TikTok" ? "muted=1" : "mute=1") : v.lecteur;
  return `<iframe src="${phEscapeHtml(adresse)}" title="${titre}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
}

function phLienPlateforme(v) {
  return `<a href="${phEscapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">${v.fichier ? "Ouvrir la vidéo" : "Voir sur " + phEscapeHtml(v.nom)} <span aria-hidden="true">↗</span></a>`;
}

// Photo d'une publication ou d'un événement — ou, si un lien vidéo est renseigné, sa miniature avec le bouton
// de lecture. Sur une fiche (« fiche » vrai), la vidéo est intégrée à la page et démarre toute seule.
function phMediaElement(element, emoji, degrade, fiche) {
  const v = phLireVideo(element.video);
  if (!v) return phMediaHtml(element.image, emoji, degrade);
  if (fiche && v.lecteur && !phLectureImpossibleEnLocal(v)) {
    return `<div class="ph-video-page${v.vertical ? " ph-video-page--vertical" : ""}">
      <div class="ph-video-page__cadre">${phLecteurVideo(v, phEscapeHtml(element.titre || "Vidéo"), !phSonAutorise())}</div>
      <p class="ph-video-page__pied">${phLienPlateforme(v)}</p>${element.image ? `
      <img class="ph-video-page__impression" src="${phEscapeHtml(phCheminImage(element.image))}" alt="" data-ph-zoom="non" onerror="this.remove()">` : ""}
    </div>`;
  }
  const photo = element.image ? phCheminImage(element.image) : "";
  let miniature = "";
  if (v.miniature) {
    miniature = `<img src="${phEscapeHtml(v.miniature)}"${v.nom === "YouTube" ? ' class="ph-video__yt"' : ""} alt="" loading="lazy" data-ph-zoom="non" data-secours="${phEscapeHtml(photo)}" onload="if(this.naturalWidth<=120)phMiniatureSecours(this)" onerror="phMiniatureSecours(this)">`;
  } else if (photo) {
    miniature = `<img src="${phEscapeHtml(photo)}" alt="" loading="lazy" data-ph-zoom="non" onerror="this.remove()">`;
  } else if (v.fichier) {
    miniature = `<video src="${phEscapeHtml(v.url)}#t=0.5" preload="metadata" muted playsinline tabindex="-1" aria-hidden="true"></video>`;
  }
  return `<div class="ph-carte__media ph-video" style="background:${degrade};">${miniature}<button type="button" class="ph-video__jouer" ${phAttributsVideo(element)}>${PH_SVG_LECTURE}</button></div>`;
}

// Fenêtre de lecture : la vidéo seule sur fond noir, la croix en haut à droite de l'image,
// et un lien discret pour la voir sur sa plateforme d'origine.
function phOuvrirVideo(lien, titre) {
  const v = phLireVideo(lien);
  if (!v) return;
  let boite = document.getElementById("ph-video-boite");
  if (!boite) {
    boite = document.createElement("dialog");
    boite.id = "ph-video-boite";
    document.body.appendChild(boite);
    boite.addEventListener("click", e => {
      if (e.target === boite || e.target.classList.contains("ph-video-boite__pied") || e.target.closest(".ph-video-boite__fermer")) boite.close();
    });
    // La fenêtre est vidée à la fermeture : la vidéo s'arrête.
    boite.addEventListener("close", () => { boite.innerHTML = ""; document.documentElement.classList.remove("ph-video-ouverte"); });
  }
  boite.className = "ph-video-boite" + (v.vertical ? " ph-video-boite--vertical" : "");
  boite.setAttribute("aria-label", titre || "Vidéo");
  const local = phLectureImpossibleEnLocal(v);
  const cadre = v.lecteur && !local ? phLecteurVideo(v, phEscapeHtml(titre || "Vidéo"), false)
    : `<p class="ph-video-boite__message">${local ? "La lecture sur le site fonctionne une fois le site en ligne." : "Cette vidéo se regarde sur sa plateforme d'origine."}</p>`;
  boite.innerHTML = `<div class="ph-video-boite__cadre"><button type="button" class="ph-video-boite__fermer" aria-label="Fermer" title="Fermer" autofocus><span aria-hidden="true">×</span></button>${cadre}</div>
    <p class="ph-video-boite__pied">${phLienPlateforme(v)}</p>`;
  document.documentElement.classList.add("ph-video-ouverte");
  if (boite.showModal) { if (!boite.open) boite.showModal(); } else boite.setAttribute("open", "");
}
// Phase de capture : sur une carte, le bouton de lecture ouvre la vidéo sans changer de page.
document.addEventListener("click", e => {
  const bouton = e.target.closest && e.target.closest("[data-ph-video]");
  if (!bouton) return;
  e.preventDefault();
  e.stopPropagation();
  phOuvrirVideo(bouton.getAttribute("data-ph-video"), bouton.getAttribute("data-ph-video-titre"));
}, true);

// Validation simple et réutilisable pour les formulaires
const PH_REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function phEmailValide(valeur) { return PH_REGEX_EMAIL.test(valeur.trim()); }
function phTelephoneValide(valeur) { return /^[+]?[\d\s().-]{7,20}$/.test(valeur.trim()); }

// Numéros de page à afficher : par groupes fixes de 5 (1 à 5, puis 6 à 10, etc.),
// suivis de « … » et de la dernière page tant qu'elle n'est pas dans le groupe.
// Exemple sur 23 pages : 1 2 3 4 5 … 23, puis 6 7 8 9 10 … 23, puis 21 22 23.
const PH_PAGES_PAR_GROUPE = 5;
function phNumerosDePage(page, total) {
  const debut = Math.floor((page - 1) / PH_PAGES_PAR_GROUPE) * PH_PAGES_PAR_GROUPE + 1;
  const fin = Math.min(debut + PH_PAGES_PAR_GROUPE - 1, total);
  const numeros = Array.from({ length: fin - debut + 1 }, (_, i) => debut + i);
  if (fin < total) numeros.push("…", total);
  return numeros;
}
const PH_PAGINATION_POINTS = '<span class="ph-pagination__points" aria-hidden="true">…</span>';

// Pagination réutilisable avec boutons fléchés (‹ précédent / suivant ›) de part et d'autre
// des numéros de page (utilisée par « Orientations » et « Voir tous les événements »).
//   nav      : élément <nav class="ph-pagination"> à remplir
//   page     : page courante (1…total)       total : nombre de pages
//   onChange : fonction appelée avec le numéro de la nouvelle page
// Boutons fléchés : modifier les symboles ‹ et › ci-dessous.
function phRendrePagination(nav, page, total, onChange) {
  if (!nav) return;
  if (total <= 1) { nav.innerHTML = ""; return; }
  const b = [];
  b.push(`<button type="button" class="ph-pagination__nav" data-page="${page - 1}" ${page === 1 ? "disabled" : ""} aria-label="Page précédente" title="Précédent"><span aria-hidden="true">‹</span></button>`);
  for (const p of phNumerosDePage(page, total)) {
    if (p === "…") { b.push(PH_PAGINATION_POINTS); continue; }
    b.push(`<button type="button" class="ph-pagination__page" data-page="${p}" aria-current="${p === page ? "true" : "false"}" aria-label="Page ${p}">${p}</button>`);
  }
  b.push(`<button type="button" class="ph-pagination__nav" data-page="${page + 1}" ${page === total ? "disabled" : ""} aria-label="Page suivante" title="Suivant"><span aria-hidden="true">›</span></button>`);
  nav.innerHTML = b.join("");
  nav.querySelectorAll("button[data-page]").forEach(btn => btn.addEventListener("click", () => {
    const cible = Number(btn.dataset.page);
    if (!cible || cible < 1 || cible > total || cible === page) return;
    onChange(cible);
  }));
}

// Liens Google Maps pour un point GPS (aucune clé d'API nécessaire) :
//   integration : carte affichable dans un <iframe> ; ouvrir : application/site Google Maps ; itineraire : navigation.
// Retourne null si les coordonnées sont absentes ou invalides.
function phGoogleMapsLiens(lat, lng, zoom) {
  const la = Number(lat), lo = Number(lng);
  if (lat === null || lat === undefined || lat === "" || lng === null || lng === undefined || lng === "" || !Number.isFinite(la) || !Number.isFinite(lo)) return null;
  const q = `${la},${lo}`;
  return {
    integration: `https://www.google.com/maps?q=${q}&z=${zoom || 15}&output=embed`,
    ouvrir: `https://www.google.com/maps/search/?api=1&query=${q}`,
    itineraire: `https://www.google.com/maps/dir/?api=1&destination=${q}`,
  };
}

// Photo de profil d'une structure réelle : pastille bleue « Profil vérifié » accrochée sur la photo.
function phAvatarAvecBadge(avatarHtml, fictif) {
  if (fictif) return avatarHtml;
  return `<span class="ph-avatar-cadre">${avatarHtml}<span class="ph-verifie" role="img" aria-label="Profil vérifié" title="Profil vérifié"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="ph-verifie__fond" d="M12 1.2l2.6 1.9 3.2-.1 1 3.1 2.6 1.8-1 3.1 1 3.1-2.6 1.8-1 3.1-3.2-.1-2.6 1.9-2.6-1.9-3.2.1-1-3.1-2.6-1.8 1-3.1-1-3.1 2.6-1.8 1-3.1 3.2.1z"/><path class="ph-verifie__coche" d="M7.6 12.2l3 3 5.8-6"/></svg></span></span>`;
}

// « Retour à la liste » : on mémorise l'élément ouvert pour y revenir (publications et événements).
const PH_CLE_RETOUR = "ph-retour";
function phRetourLire() {
  try { return JSON.parse(sessionStorage.getItem(PH_CLE_RETOUR)) || null; } catch (_) { return null; }
}
function phRetourEcrire(memo) {
  try { sessionStorage.setItem(PH_CLE_RETOUR, JSON.stringify(memo)); } catch (_) { /* stockage indisponible */ }
}
// Sur une liste : note l'élément ouvert quand on clique sur son lien. lireMemo(id) → { liste, id, etat }.
function phRetourSuivre(zone, lireMemo) {
  if (!zone) return;
  zone.addEventListener("click", e => {
    const lien = e.target.closest && e.target.closest('a[href*="?id="]');
    const carte = lien && lien.closest("[data-id]");
    if (carte) phRetourEcrire(lireMemo(carte.dataset.id));
  });
}
// Sur une fiche : le lien « Toutes / Tous… » ramène à la liste d'origine, sur l'élément consulté.
function phRetourLien(lien, id, listeParDefaut) {
  if (!lien) return;
  lien.addEventListener("click", () => {
    const m = phRetourLire();
    const memo = m && m.id === id ? m : { liste: listeParDefaut, id: id, etat: {} };
    memo.demande = true; memo.consomme = false;
    if (memo.liste === "avenir") lien.href = "actualites.html#a-venir";
    phRetourEcrire(memo);
  });
}
// Au chargement d'une liste : renvoie la position à retrouver (retour arrière ou lien de retour), sinon null.
function phRetourPrendre(listes) {
  const m = phRetourLire();
  if (!m || !listes.includes(m.liste)) return null;
  const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  if (!m.demande && !(nav && nav.type === "back_forward" && !m.consomme)) return null;
  m.demande = false; m.consomme = true;
  phRetourEcrire(m);
  return m;
}
function phRetourDefiler(element) {
  if (!element) return;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  const aller = () => element.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
  const lancer = () => { aller(); setTimeout(() => { aller(); if ("scrollRestoration" in history) history.scrollRestoration = "auto"; }, 350); element.classList.add("ph-retrouve"); setTimeout(() => element.classList.remove("ph-retrouve"), 2500); };
  if (document.readyState === "complete") setTimeout(lancer, 0); else window.addEventListener("load", () => setTimeout(lancer, 0), { once: true });
}

// Listes en colonnes indépendantes : 2 colonnes sur mobile et tablette, 4 sur PC (toujours 4 lignes par page).
const PH_MQ_PC = window.matchMedia("(min-width: 1024px)");
function phNbColonnes() { return PH_MQ_PC.matches ? 4 : 2; }
function phParPage() { return phNbColonnes() * 4; }
// Cartes réparties de gauche à droite ; les hauteurs ne s'alignent pas entre colonnes.
function phColonnes(cartes) {
  const n = phNbColonnes();
  return Array.from({ length: n }, (_, c) => `<div class="ph-colonnes__col">${cartes.filter((_, i) => i % n === c).join("")}</div>`).join("");
}
// Au passage mobile ↔ PC : rappelle « rendu » avec la page qui garde les mêmes éléments à l'écran.
function phSuivreColonnes(lirePage, rendu) {
  let parPage = phParPage();
  const changer = () => {
    const nouveau = phParPage();
    if (nouveau === parPage) return;
    const page = Math.floor((lirePage() - 1) * parPage / nouveau) + 1;
    parPage = nouveau;
    rendu(page);
  };
  if (PH_MQ_PC.addEventListener) PH_MQ_PC.addEventListener("change", changer); else PH_MQ_PC.addListener(changer);
}
