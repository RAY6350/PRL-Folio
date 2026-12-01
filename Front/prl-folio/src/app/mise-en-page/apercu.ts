import { DOCUMENT } from '@angular/common';
import { inject, REQUEST } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Domaine, Image, Profil } from '../data/types';

/**
 * Description de la page et aperçu de partage (og:*), adresse canonique.
 * Les URL absolues prennent l'origine de la requête, côté serveur : le domaine n'a pas à être connu d'avance.
 * Angular construit cette URL lui-même : protocole tiré de x-forwarded-proto quand cet en-tête est déclaré de
 * confiance (NG_TRUST_PROXY_HEADERS, sinon il est retiré), hôte tiré de l'en-tête host et vérifié contre la
 * liste des hôtes autorisés (NG_ALLOWED_HOSTS).
 * Dans le navigateur (REQUEST vaut null), les robots ne lisent plus la page : rien d'absolu n'est posé.
 */
export function apercuDePartage() {
  const meta = inject(Meta);
  const document = inject(DOCUMENT);
  const requete = inject(REQUEST, { optional: true });
  const url = requete && new URL(requete.url);
  const origine = url?.origin;

  return (titre: string, description: string, image?: Image) => {
    meta.updateTag({ name: 'description', content: description });
    meta.updateTag({ property: 'og:title', content: titre });
    meta.updateTag({ property: 'og:description', content: description });
    meta.updateTag({ property: 'og:type', content: 'website' });
    meta.updateTag({ property: 'og:locale', content: 'fr_FR' });
    if (!image) meta.removeTag('property="og:image"');
    else if (origine) meta.updateTag({ property: 'og:image', content: origine + image.src });
    if (url) {
      const canonique = url.origin + url.pathname;
      meta.updateTag({ property: 'og:url', content: canonique });
      lien(document, 'canonical').href = canonique;
    }
  };
}

/** Données structurées schema.org « Person » (accueil, côté serveur) : lues par les moteurs de recherche. */
export function donneesStructurees() {
  const document = inject(DOCUMENT);
  const requete = inject(REQUEST, { optional: true });
  const origine = requete && new URL(requete.url).origin;

  return (profil: Profil, domaines: Domaine[]) => {
    if (!origine) return;
    let script = document.head.querySelector<HTMLScriptElement>('script#donnees-personne');
    if (!script) {
      script = document.createElement('script');
      script.id = 'donnees-personne';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    const [ville, pays] = profil.ville.split(',').map((s) => s.trim());
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: profil.nom,
      jobTitle: profil.titre,
      description: profil.accroche,
      email: `mailto:${profil.email}`,
      url: origine + '/',
      image: origine + profil.photo.src,
      address: { '@type': 'PostalAddress', addressLocality: ville, addressCountry: pays ?? ville },
      sameAs: [profil.linkedin],
      knowsAbout: domaines.flatMap((d) => d.competences.map((c) => c.texte)),
    }).replace(/</g, '\\u003c');
  };
}

function lien(document: Document, rel: string): HTMLLinkElement {
  let l = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!l) {
    l = document.createElement('link');
    l.rel = rel;
    document.head.appendChild(l);
  }
  return l;
}
