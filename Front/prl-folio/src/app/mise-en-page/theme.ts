import { DOCUMENT } from '@angular/common';
import { inject, Service, signal } from '@angular/core';

export type NomTheme = 'clair' | 'sombre';

/**
 * Thème jour / nuit. Le script de index.html pose `data-theme` sur <html> avant l'affichage (choix mémorisé,
 * sinon réglage de l'appareil) ; ce service le lit, le bascule et mémorise le choix. Côté serveur : « clair ».
 */
@Service()
export class Theme {
  private readonly document = inject(DOCUMENT);
  // getAttribute plutôt que dataset : le DOM du rendu serveur ne fournit pas dataset.
  readonly actuel = signal<NomTheme>(this.document.documentElement.getAttribute('data-theme') === 'sombre' ? 'sombre' : 'clair');

  basculer() {
    const suivant: NomTheme = this.actuel() === 'sombre' ? 'clair' : 'sombre';
    this.actuel.set(suivant);
    this.document.documentElement.setAttribute('data-theme', suivant);
    try {
      this.document.defaultView?.localStorage.setItem('theme', suivant);
    } catch {
      // Stockage indisponible (navigation privée stricte) : le thème vaut pour cette visite seulement.
    }
  }
}
