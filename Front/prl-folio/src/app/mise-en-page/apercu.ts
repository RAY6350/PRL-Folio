import { inject, REQUEST } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Image } from '../data/types';

/**
 * Description de la page et aperçu de partage (og:title, og:description, og:image).
 * og:image doit être une URL absolue : côté serveur, on prend l'origine de la requête, donc le domaine n'a pas
 * à être connu d'avance. Angular construit cette URL lui-même : protocole tiré de x-forwarded-proto quand cet
 * en-tête est déclaré de confiance (NG_TRUST_PROXY_HEADERS, sinon il est retiré), hôte tiré de l'en-tête host
 * et vérifié contre la liste des hôtes autorisés (NG_ALLOWED_HOSTS).
 * Dans le navigateur (REQUEST vaut null), les robots ne lisent plus la page : pas d'og:image.
 */
export function apercuDePartage() {
  const meta = inject(Meta);
  const requete = inject(REQUEST, { optional: true });
  const origine = requete && new URL(requete.url).origin;

  return (titre: string, description: string, image?: Image) => {
    meta.updateTag({ name: 'description', content: description });
    meta.updateTag({ property: 'og:title', content: titre });
    meta.updateTag({ property: 'og:description', content: description });
    if (!image) meta.removeTag('property="og:image"');
    else if (origine) meta.updateTag({ property: 'og:image', content: origine + image.src });
  };
}
