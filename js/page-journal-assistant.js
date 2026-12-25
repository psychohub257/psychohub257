/*
  PSYCHO HUB — Consultation du journal local de l'assistant (page interne, non référencée dans
  la navigation). Lit directement le localStorage du navigateur : aucune dépendance à
  assistant.js, aucune requête réseau. La clé utilisée (JOURNAL_CLE) doit rester identique à
  celle utilisée par assets/js/assistant.js (fonction journaliser), sans quoi cette page ne
  retrouverait plus les entrées enregistrées.
*/
(function () {
  "use strict";

  const JOURNAL_CLE = "psychohub_journal_v1";

  function lireJournal() {
    try {
      if (!window.localStorage) return null;
      const liste = JSON.parse(window.localStorage.getItem(JOURNAL_CLE) || "[]");
      return Array.isArray(liste) ? liste : [];
    } catch (_) {
      return null; // localStorage indisponible ou contenu corrompu : on le signale sans erreur bloquante.
    }
  }

  function formaterDate(iso) {
    try {
      return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
    } catch (_) {
      return iso || "";
    }
  }

  function rendre() {
    const zone = document.getElementById("ph-journal-liste");
    const resume = document.getElementById("ph-journal-resume");
    const filtreSeulementSansReponse = document.getElementById("ph-journal-filtre").checked;
    if (!zone || !resume) return;

    const journal = lireJournal();
    if (journal === null) {
      resume.textContent = "Le stockage local n'est pas accessible dans ce navigateur (navigation privée, réglages de confidentialité, ou ouverture directe du fichier selon le navigateur). Le journal ne peut pas être affiché ici.";
      zone.innerHTML = "";
      return;
    }
    if (!journal.length) {
      resume.textContent = "Aucune question n'a encore été enregistrée sur cet appareil.";
      zone.innerHTML = "";
      return;
    }

    const total = journal.length;
    const sansReponse = journal.filter(e => e.sansReponse).length;
    const utiles = journal.filter(e => e.feedback === "utile").length;
    const pasUtiles = journal.filter(e => e.feedback === "pas_utile").length;
    const affiches = journal.slice().reverse().filter(e => !filtreSeulementSansReponse || e.sansReponse);

    let texte = `${total} question${total > 1 ? "s" : ""} enregistrée${total > 1 ? "s" : ""} sur cet appareil, dont ${sansReponse} sans réponse exploitable`;
    if (utiles || pasUtiles) texte += ` (retour reçu : ${utiles} utile(s), ${pasUtiles} pas utile(s))`;
    texte += filtreSeulementSansReponse ? ` — ${affiches.length} affichée${affiches.length > 1 ? "s" : ""} avec le filtre actif.` : ".";
    resume.textContent = texte;

    if (!affiches.length) {
      zone.innerHTML = `<p style="color:var(--ph-encre-douce);">Aucune entrée ne correspond au filtre actuel.</p>`;
      return;
    }

    zone.innerHTML = affiches.map(e => {
      const badges = [];
      if (e.erreur) badges.push(`<span class="ph-badge ph-badge--orange" style="margin-left:8px;">Erreur technique</span>`);
      else if (e.sansReponse) badges.push(`<span class="ph-badge ph-badge--orange" style="margin-left:8px;">Sans réponse</span>`);
      if (e.feedback === "utile") badges.push(`<span class="ph-badge ph-badge--vert" style="margin-left:8px;">${phIcon("thumbs-up", { taille: 13 })} Utile</span>`);
      else if (e.feedback === "pas_utile") badges.push(`<span class="ph-badge ph-badge--neutre" style="margin-left:8px;">${phIcon("thumbs-down", { taille: 13 })} Pas utile</span>`);
      return `
        <div style="padding:var(--ph-espace-3) 0; border-bottom:1px solid var(--ph-bordure);">
          <div style="font-size:var(--ph-taille-sm); color:var(--ph-encre-douce);">${phEscapeHtml(formaterDate(e.t))}${badges.join("")}</div>
          <div>${phEscapeHtml(e.q || "")}</div>
        </div>`;
    }).join("");
  }

  function exporter() {
    const journal = lireJournal();
    if (!journal || !journal.length) { window.alert("Aucune donnée à exporter."); return; }
    const blob = new Blob([JSON.stringify(journal, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "psychohub-journal-assistant.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function vider() {
    if (!window.confirm("Effacer définitivement le journal enregistré sur cet appareil ? Cette action est irréversible.")) return;
    try { window.localStorage.removeItem(JOURNAL_CLE); } catch (_) { /* rien à faire si indisponible */ }
    rendre();
  }

  document.addEventListener("DOMContentLoaded", function () {
    const filtre = document.getElementById("ph-journal-filtre");
    const btnExporter = document.getElementById("ph-journal-exporter");
    const btnVider = document.getElementById("ph-journal-vider");
    if (filtre) filtre.addEventListener("change", rendre);
    if (btnExporter) btnExporter.addEventListener("click", exporter);
    if (btnVider) btnVider.addEventListener("click", vider);
    rendre();
  });
})();
