/*
  PSYCHO HUB — Effet "agrandissement au centre" pour les carrousels
  d'actualités : la carte qui arrive au milieu de la zone d'affichage
  reçoit une légère mise en avant (classe .ph-actu-carte--focus).
  Réutilisé par la page d'accueil et la page Actualités.
*/
function phActiverGrossissementCarrousel(carrouselEl) {
  if (!carrouselEl || !("IntersectionObserver" in window)) return;
  const cartes = carrouselEl.querySelectorAll(".ph-actu-carte");
  if (!cartes.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      entry.target.classList.toggle("ph-actu-carte--focus", entry.isIntersecting);
    });
  }, { root: carrouselEl, rootMargin: "0px -38% 0px -38%", threshold: 0.6 });
  cartes.forEach(c => observer.observe(c));
}
