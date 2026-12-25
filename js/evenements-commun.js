/*
  PSYCHO HUB — Fonctions COMMUNES aux événements
  --------------------------------------------------------------
  Partagées par :
    • pages/actualites.html   (carrousel « À venir »)      → page-actualites.js
    • pages/evenements.html   (grille/liste + filtres)      → page-evenements.js
    • pages/evenement.html    (fiche détaillée)             → page-evenement.js
  Données : assets/js/data/evenements.js (PSYCHOHUB_EVENEMENTS).

  À PERSONNALISER ici (rarement nécessaire) :
    • Libellés « Terminé », « À venir », « Voir les détails » : fonctions
      phCarteEvenement() / phCarteEvenementListe() ci-dessous.
    • Format des heures : phHeuresEvenement().
*/

function phListeEvenements() {
  return (typeof PSYCHOHUB_EVENEMENTS !== "undefined" && Array.isArray(PSYCHOHUB_EVENEMENTS)) ? PSYCHOHUB_EVENEMENTS : [];
}

// Date du jour au format AAAA-MM-JJ, fuseau local de l'appareil.
function phAujourdhui() {
  const d = new Date();
  const p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function phEvenementEstPasse(e) { return !!e.date && e.date < phAujourdhui(); }

// Prochains événements (date >= aujourd'hui), du plus proche au plus lointain.
function phEvenementsAVenir() {
  return phListeEvenements().filter(e => !phEvenementEstPasse(e)).sort((a, b) => (a.date + (a.heureDebut || "")).localeCompare(b.date + (b.heureDebut || "")));
}

// Catégories : d'abord l'ordre de PSYCHOHUB_EVENEMENTS_CATEGORIES, puis celles non listées.
function phCategoriesEvenements() {
  const utilisees = new Set(phListeEvenements().map(e => e.categorie).filter(Boolean));
  const ordre = (typeof PSYCHOHUB_EVENEMENTS_CATEGORIES !== "undefined" ? PSYCHOHUB_EVENEMENTS_CATEGORIES : []).filter(c => utilisees.has(c));
  return ordre.concat([...utilisees].filter(c => !ordre.includes(c)).sort());
}

function phUrlEvenement(id) { return `evenement.html?id=${encodeURIComponent(id)}`; }

// "09:00" -> "09h00"
function phHeureFr(h) { return (h || "").replace(":", "h"); }
function phHeuresEvenement(e) {
  if (!e.heureDebut) return "";
  return e.heureFin ? `${phHeureFr(e.heureDebut)} – ${phHeureFr(e.heureFin)}` : phHeureFr(e.heureDebut);
}

function phLieuCourt(e) { return [e.lieu, e.commune].filter(Boolean).join(", "); }

// Liens Google Maps (aucune clé d'API nécessaire).
function phCarteGoogle(e) { return phGoogleMapsLiens(e.latitude, e.longitude, 15); }  // voir utils.js

function phBadgeStatutEvenement(e) {
  return phEvenementEstPasse(e) ? `<span class="ph-badge ph-badge--neutre">Terminé</span>` : "";
}

function phVisuelEvenement(e) {
  const [, m, j] = (e.date || "").split("-");
  const mois = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."][Number(m) - 1] || "";
  return `<div class="ph-evt-carte__visuel">
    ${phMediaHtml(e.image, "calendar", "linear-gradient(135deg, var(--ph-vert), var(--ph-orange))")}
    <span class="ph-evt-date" aria-hidden="true"><strong>${phEscapeHtml(j ? String(Number(j)) : "")}</strong>${phEscapeHtml(mois)}</span>
  </div>`;
}

// Carte « grille » (carrousel, grille de la page Voir tous les événements).
function phCarteEvenement(e) {
  const href = phUrlEvenement(e.id);
  return `<article class="ph-carte ph-evt-carte${phEvenementEstPasse(e) ? " ph-evt-carte--passe" : ""}">
    ${phVisuelEvenement(e)}
    <div class="ph-carte__corps">
      <p class="ph-evt-carte__badges"><span class="ph-badge ph-badge--orange">${phEscapeHtml(e.categorie)}</span>${phBadgeStatutEvenement(e)}</p>
      <h3 class="ph-carte__titre"><a href="${href}">${phEscapeHtml(e.titre)}</a></h3>
      <ul class="ph-evt-infos">
        <li><span aria-hidden="true">${phIcon("calendar", { taille: 14 })}</span> ${phFormatDateFr(e.date)}${e.heureDebut ? " · " + phHeuresEvenement(e) : ""}</li>
        <li><span aria-hidden="true">${phIcon("map-pin", { taille: 14 })}</span> ${phEscapeHtml(phLieuCourt(e))}</li>
        <li><span aria-hidden="true">${phIcon("ticket", { taille: 14 })}</span> ${phEscapeHtml(e.tarif || "Tarif à préciser")}</li>
      </ul>
      <p class="ph-carte__texte">${phEscapeHtml(e.description)}</p>
      <div class="ph-carte__pied"><a href="${href}" class="ph-bouton ph-bouton--contour ph-bouton--petit">Voir les détails</a></div>
    </div>
  </article>`;
}

// Carte « liste » (même gabarit que les autres listes du site).
function phCarteEvenementListe(e) {
  const href = phUrlEvenement(e.id);
  return `<article class="ph-carte-structure ph-evt-liste${phEvenementEstPasse(e) ? " ph-evt-carte--passe" : ""}">
    <div class="ph-evt-liste__date" aria-hidden="true"><strong>${phEscapeHtml(String(Number((e.date || "").split("-")[2] || "")))}</strong>${phEscapeHtml(["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."][Number((e.date || "").split("-")[1]) - 1] || "")}</div>
    <div class="ph-evt-liste__corps">
      <p class="ph-carte-structure__nom"><a href="${href}" style="color:inherit; text-decoration:none;">${phEscapeHtml(e.titre)}</a></p>
      <p class="ph-evt-carte__badges"><span class="ph-badge ph-badge--orange">${phEscapeHtml(e.categorie)}</span>${phBadgeStatutEvenement(e)}</p>
      <p class="ph-carte-structure__desc">${phFormatDateFr(e.date)}${e.heureDebut ? " · " + phHeuresEvenement(e) : ""} — ${phEscapeHtml(phLieuCourt(e))} — ${phEscapeHtml(e.tarif || "")}</p>
      <p class="ph-carte-structure__desc">${phEscapeHtml(e.description)}</p>
    </div>
    <a href="${href}" class="ph-bouton ph-bouton--contour ph-bouton--petit">Voir les détails</a>
  </article>`;
}
