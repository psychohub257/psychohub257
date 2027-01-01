/*
  PsychoHub — Fiche détaillée d'un événement (pages/evenement.html?id=evt-XX)
  Affiche : titre, description, catégorie, lieu + adresse complète, date et
  heure, droit d'entrée, contacts des organisateurs, carte Google Maps
  intégrée, partage, ajout à l'agenda (Google Agenda),
  inscription et événements similaires.
  Données : assets/js/data/evenements.js (voir son en-tête « À PERSONNALISER »).
*/
(function () {
  "use strict";

  const e2 = n => String(n).padStart(2, "0");

  // AAAAMMJJTHHMM00 (heure locale « flottante », sans fuseau) pour les agendas.
  function dateAgenda(date, heure, defaut) {
    const [a, m, j] = date.split("-");
    const [h, mi] = (heure || defaut).split(":");
    return `${a}${m}${j}T${e2(h)}${e2(mi)}00`;
  }
  function bornesAgenda(e) {
    const debut = dateAgenda(e.date, e.heureDebut, "09:00");
    let fin = dateAgenda(e.date, e.heureFin, "");
    if (!e.heureFin) { const [h, mi] = (e.heureDebut || "09:00").split(":"); fin = dateAgenda(e.date, `${e2(Math.min(23, +h + 2))}:${mi}`, ""); }
    return [debut, fin];
  }
  function lieuComplet(e) { return [e.lieu, e.adresse].filter(Boolean).join(" — "); }

  function lienGoogleAgenda(e) {
    const [d, f] = bornesAgenda(e);
    const p = new URLSearchParams({ action: "TEMPLATE", text: e.titre, dates: `${d}/${f}`, details: e.description + "\n\n" + location.href, location: lieuComplet(e) });
    return "https://calendar.google.com/calendar/render?" + p.toString();
  }
  function compteARebours(e) {
    if (phEvenementEstPasse(e)) return "Cet événement est terminé.";
    const jours = Math.round((new Date(e.date + "T00:00:00") - new Date(phAujourdhui() + "T00:00:00")) / 86400000);
    return jours === 0 ? "C'est aujourd'hui !" : jours === 1 ? "C'est demain !" : `Dans ${jours} jours`;
  }

  function ligne(icone, label, valeurHtml) {
    return valeurHtml ? `<li><span class="ph-evt-fiche__icone" aria-hidden="true">${icone}</span><div><strong>${label}</strong><span>${valeurHtml}</span></div></li>` : "";
  }

  function contactsHtml(e) {
    const c = [];
    if (e.contactTelephone) c.push(`<a href="tel:${phEscapeHtml(e.contactTelephone.replace(/\s+/g, ""))}">${phIcon("phone", { taille: 14 })} ${phEscapeHtml(e.contactTelephone)}</a>`);
    if (e.contactEmail) c.push(`<a href="mailto:${phEscapeHtml(e.contactEmail)}?subject=${encodeURIComponent("À propos de : " + e.titre)}">${phIcon("mail", { taille: 14 })} ${phEscapeHtml(e.contactEmail)}</a>`);
    if (e.contactWhatsapp) c.push(`<a href="https://wa.me/${phEscapeHtml(e.contactWhatsapp)}?text=${encodeURIComponent("Bonjour, je souhaite des informations sur : " + e.titre)}" target="_blank" rel="noopener">${phIcon("message", { taille: 14 })} WhatsApp</a>`);
    return c.length ? `<span class="ph-evt-fiche__contacts">${c.join("")}</span>` : "";
  }

  // Impression de la fiche. window.print() est bloqué dans certains contextes (aperçu intégré/iframe
  // sans autorisation, navigateurs intégrés d'applications Android/iOS…) : dans ce cas on ouvre la
  // fiche dans un onglet, ou on explique quoi faire, au lieu de ne rien faire.
  function imprimerFiche() {
    const note = document.getElementById("ph-evt-imprimer-note");
    if (window.self !== window.top) {
      const u = new URL(location.href); u.searchParams.set("imprimer", "1");
      if (window.open(u.toString(), "_blank", "noopener")) return;
    }
    let declenche = false;
    const marque = () => { declenche = true; };
    window.addEventListener("beforeprint", marque, { once: true });
    try { window.print(); } catch (err) { /* ignoré : message ci-dessous */ }
    setTimeout(() => {
      window.removeEventListener("beforeprint", marque);
      if (!declenche && note) {
        note.hidden = false;
        note.textContent = "L'impression directe n'est pas disponible dans ce navigateur. Utilisez le menu du navigateur (Imprimer, ou Partager → Imprimer) ou ouvrez cette page dans Chrome / Safari.";
      }
    }, 700);
  }

  function afficher(e) {
    const cible = document.getElementById("ph-evenement-contenu");
    const passe = phEvenementEstPasse(e);
    const carte = phCarteGoogle(e);
    document.getElementById("ph-titre-page").textContent = e.titre + " — PsychoHub";

    const inscriptionBtn = passe ? "" : (e.lienInscription
      ? `<a class="ph-bouton ph-bouton--primaire" href="${phEscapeHtml(e.lienInscription)}" target="_blank" rel="noopener">S'inscrire en ligne</a>`
      : (e.contactEmail ? `<a class="ph-bouton ph-bouton--primaire" href="mailto:${phEscapeHtml(e.contactEmail)}?subject=${encodeURIComponent("Inscription : " + e.titre)}">S'inscrire par e-mail</a>` : ""));

    const similaires = phEvenementsAVenir().filter(x => x.id !== e.id && x.categorie === e.categorie).slice(0, 3);

    cible.innerHTML = `
      <p><a href="evenements.html" class="ph-bouton ph-bouton--discret ph-bouton--petit">← Retour à tous les événements</a></p>
      <p class="ph-evt-carte__badges" style="margin-top:var(--ph-espace-4);"><span class="ph-badge ph-badge--orange">${phEscapeHtml(e.categorie)}</span>${passe ? `<span class="ph-badge ph-badge--neutre">Terminé</span>` : `<span class="ph-badge ph-badge--vert">${compteARebours(e)}</span>`}</p>
      <h1 style="margin-top:var(--ph-espace-3);">${phEscapeHtml(e.titre)}</h1>
      <p style="color:var(--ph-encre-douce); font-size:var(--ph-taille-md); max-width:70ch;">${phEscapeHtml(e.description)}</p>
      <div class="ph-evt-fiche__image">${phMediaElement(e, "calendar", "linear-gradient(135deg, var(--ph-vert), var(--ph-orange))", true)}</div>

      <div class="ph-evt-fiche">
        <div class="ph-evt-fiche__principal">
          <h2 class="ph-evt-fiche__titre">À propos de l'événement</h2>
          <p style="max-width:70ch;">${phEscapeHtml(e.descriptionLongue || e.description)}</p>

          <h2 class="ph-evt-fiche__titre">Informations pratiques</h2>
          <ul class="ph-evt-fiche__liste">
            ${ligne(phIcon("calendar", { taille: 16 }), "Date", phEscapeHtml(phFormatDateFr(e.date)))}
            ${ligne(phIcon("clock", { taille: 16 }), "Horaire", phEscapeHtml(phHeuresEvenement(e)))}
            ${ligne(phIcon("map-pin", { taille: 16 }), "Lieu", phEscapeHtml(e.lieu))}
            ${ligne(phIcon("home", { taille: 16 }), "Adresse complète", phEscapeHtml([e.adresse, e.commune, e.province].filter(Boolean).join(", ")))}
            ${ligne(phIcon("ticket", { taille: 16 }), "Droit d'entrée / participation", phEscapeHtml(e.tarif))}
            ${ligne(phIcon("users", { taille: 16 }), "Public concerné", phEscapeHtml(e.public))}
            ${ligne(phIcon("document", { taille: 16 }), "Inscription", phEscapeHtml(e.inscription))}
            ${ligne(phIcon("building", { taille: 16 }), "Organisateur", phEscapeHtml(e.organisateur))}
            ${ligne(phIcon("phone", { taille: 16 }), "Contacts des organisateurs", contactsHtml(e))}
          </ul>
        </div>

        <aside class="ph-evt-fiche__lateral">
          ${carte ? `<div class="ph-evt-fiche__carte">
              <iframe title="Carte Google Maps : ${phEscapeHtml(e.lieu)}" src="${carte.integration}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
            </div>
            <div class="ph-evt-fiche__actions">
              <a class="ph-bouton ph-bouton--secondaire ph-bouton--petit" href="${carte.ouvrir}" target="_blank" rel="noopener">Ouvrir dans Google Maps</a>
              <a class="ph-bouton ph-bouton--contour ph-bouton--petit" href="${carte.itineraire}" target="_blank" rel="noopener">Itinéraire</a>
            </div>` : `<div class="ph-fiche__carte-indisponible">Événement sans lieu physique : aucune carte à afficher.</div>`}

          <div class="ph-evt-fiche__actions ph-evt-fiche__actions--pile">
            ${inscriptionBtn}
            <button type="button" class="ph-bouton ph-bouton--secondaire" data-ph-share data-share-title="${phEscapeHtml(e.titre)}" aria-label="Partager cet événement" title="Partager cet événement">Partager…</button>
            ${passe ? "" : `<a class="ph-bouton ph-bouton--contour" href="${phEscapeHtml(lienGoogleAgenda(e))}" target="_blank" rel="noopener">Ajouter à Google Agenda</a>`}
            <button type="button" class="ph-bouton ph-bouton--discret" id="ph-evt-imprimer">Imprimer la fiche</button>
            <p class="ph-note-carte" id="ph-evt-imprimer-note" role="status" hidden></p>
          </div>
        </aside>
      </div>

      ${similaires.length ? `<h2 class="ph-evt-fiche__titre" style="margin-top:var(--ph-espace-8);">Dans la même catégorie</h2>
        <div class="ph-grille ph-grille--3">${similaires.map(phCarteEvenement).join("")}</div>` : ""}
      <p style="margin-top:var(--ph-espace-7);"><a href="evenements.html" class="ph-bouton ph-bouton--discret ph-bouton--petit">← Retour à tous les événements</a></p>`;

    cible.querySelectorAll('a[href="evenements.html"]').forEach(lien => phRetourLien(lien, e.id, "evenements"));
    document.getElementById("ph-evt-imprimer")?.addEventListener("click", imprimerFiche);
    // Ouverture depuis un aperçu intégré (iframe) : la page s'ouvre dans un onglet et imprime d'elle-même.
    if (phGetQueryParam("imprimer") === "1") setTimeout(() => { try { window.print(); } catch (err) { /* voir imprimerFiche() */ } }, 500);
  }

  document.addEventListener("DOMContentLoaded", function () {
    const id = phGetQueryParam("id");
    const e = phListeEvenements().find(x => x.id === id);
    if (!e) {
      document.getElementById("ph-evenement-contenu").innerHTML = `
        <div class="ph-etat-vide">
          <h1>Événement introuvable</h1>
          <p>Cet événement n'existe pas ou a été retiré.</p>
          <a href="evenements.html" class="ph-bouton ph-bouton--secondaire">Voir tous les événements</a>
        </div>`;
      return;
    }
    afficher(e);
  });
})();
