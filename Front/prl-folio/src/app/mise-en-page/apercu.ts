import { DOCUMENT } from '@angular/common';
import { inject, REQUEST } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Domaine, Image, Profil } from '../data/types';
import { equivalent } from '../i18n/langue';
import { textes } from '../i18n/textes';

/**
 * Description de la page et aperçu de partage (og:*), adresse canonique.
 * Les URL absolues prennent l'origine de la requête, côté serveur : le domaine n'a pas à être connu d'avance.
 * Angular construit cette URL lui-même : protocole tiré de x-forwarded-proto quand cet en-tête est déclaré de
 * confiance (NG_TRUST_PROXY_HEADERS, sinon il est retiré), hôte tiré de l'en-tête host et vérifié contre la
 * liste des hôtes autorisés (NG_ALLOWED_HOSTS).
 * Dans le navigateur (REQUEST vaut null), les robots ne lisent plus la page : rien d'absolu n'est posé.
 */
/** Image de partage 1200×630 (format LinkedIn), composée à partir de la vraie photo : public/partage.jpg. */
export const IMAGE_PARTAGE: Image = { src: '/partage.jpg', alt: '', largeur: 1200, hauteur: 630 };

export function apercuDePartage() {
  const meta = inject(Meta);
  const document = inject(DOCUMENT);
  const requete = inject(REQUEST, { optional: true });
  const url = requete && new URL(requete.url);
  const origine = url?.origin;
  const t = textes();

  return (titre: string, description: string, image?: Image) => {
    meta.updateTag({ name: 'description', content: description });
    meta.updateTag({ property: 'og:title', content: titre });
    meta.updateTag({ property: 'og:description', content: description });
    meta.updateTag({ property: 'og:type', content: 'website' });
    meta.updateTag({ property: 'og:locale', content: t().ogLocale });
    if (!image) meta.removeTag('property="og:image"');
    else if (origine) meta.updateTag({ property: 'og:image', content: origine + image.src });
    if (url) {
      const canonique = url.origin + url.pathname;
      meta.updateTag({ property: 'og:url', content: canonique });
      lien(document, 'canonical').href = canonique;
      // Versions française et anglaise de la même page, pour les moteurs de recherche (x-default : le français).
      const versions = equivalent(url.pathname);
      if (versions) {
        for (const [hreflang, chemin] of [['fr', versions.fr], ['en', versions.en], ['x-default', versions.fr]]) {
          lien(document, 'alternate', hreflang).href = url.origin + chemin;
        }
      }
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

function lien(document: Document, rel: string, hreflang?: string): HTMLLinkElement {
  const selecteur = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]`;
  let l = document.head.querySelector<HTMLLinkElement>(selecteur);
  if (!l) {
    l = document.createElement('link');
    l.rel = rel;
    // setAttribute : le DOM du rendu serveur n'a pas toutes les propriétés (comme dataset pour le thème).
    if (hreflang) l.setAttribute('hreflang', hreflang);
    document.head.appendChild(l);
  }
  return l;
}
