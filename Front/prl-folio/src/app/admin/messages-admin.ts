import { Component, computed, ElementRef, inject, Injector, resource, signal } from '@angular/core';
import { AdminApi, MessageAdmin } from '../api/admin';
import { BOUTON_DANGER, BOUTON_SECONDAIRE, focaliserApresRendu, TITRE } from './formulaire';

const FORMAT_DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Conakry' });
const SUJET = encodeURIComponent('Re: votre message sur le portfolio');

/**
 * Messages du formulaire de contact. Le texte du visiteur n'est rendu que par interpolation (jamais innerHTML).
 * Ouvrir un message ne le marque pas lu : c'est un choix explicite (bouton), pour garder « non lu » comme rappel.
 */
@Component({
  selector: 'app-messages-admin',
  template: `
    <h1 id="titre-messages" tabindex="-1" [class]="titre + ' outline-none'">Messages</h1>
    <p aria-live="polite" class="mt-2 font-medium empty:hidden" [class.text-erreur]="enErreur()">{{ annonce() }}</p>

    @if (messages.hasValue()) {
      <ul class="mt-6 space-y-3">
        @for (m of tries(); track m.id) {
          <li [attr.data-id]="m.id" class="rounded border border-trait bg-surface">
            <details>
              <summary class="cursor-pointer p-3 sm:p-4">
                <strong>{{ m.nom }}</strong>
                @if (m.entreprise) { <span class="text-discret"> · {{ m.entreprise }}</span> }
                <span class="text-discret"> · <time [attr.datetime]="m.recuLe">{{ date(m.recuLe) }}</time></span>
                @if (!m.lu) { <span class="ml-2 rounded bg-accent px-2 py-0.5 text-xs font-medium text-sur-accent">Non lu</span> }
              </summary>
              <div class="border-t border-trait p-3 sm:p-4">
                <p class="text-sm text-discret">{{ m.email }}</p>
                <p data-texte class="mt-3 whitespace-pre-wrap break-words">{{ m.texte }}</p>
                <p class="mt-4 flex flex-wrap items-center gap-3">
                  <button type="button" data-action="lu" [class]="secondaire" (click)="basculerLu(m)"
                    [attr.aria-label]="(m.lu ? 'Marquer comme non lu' : 'Marquer comme lu') + ' le message de ' + m.nom">
                    {{ m.lu ? 'Marquer comme non lu' : 'Marquer comme lu' }}
                  </button>
                  <a [href]="mailto(m.email)" [class]="secondaire" [attr.aria-label]="'Répondre à ' + m.nom">Répondre</a>
                  <button type="button" [class]="danger" [attr.aria-label]="'Supprimer le message de ' + m.nom" (click)="supprimer(m)">
                    Supprimer
                  </button>
                </p>
              </div>
            </details>
          </li>
        } @empty {
          <li class="text-discret">Aucun message.</li>
        }
      </ul>
    } @else if (messages.error()) {
      <p role="alert" class="mt-8 font-medium text-erreur">Les messages n'ont pas pu être chargés. Rechargez la page.</p>
    } @else {
      <p class="mt-8 text-discret">Chargement…</p>
    }
  `,
})
export class MessagesAdmin {
  private readonly api = inject(AdminApi);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly messages = resource({ loader: () => this.api.messages() });
  /** Non lus d'abord, puis du plus récent au plus ancien (dates ISO UTC : l'ordre du texte est celui du temps). */
  protected readonly tries = computed(() =>
    [...(this.messages.value() ?? [])].sort((a, b) => Number(a.lu) - Number(b.lu) || b.recuLe.localeCompare(a.recuLe)),
  );
  protected readonly annonce = signal('');
  protected readonly enErreur = signal(false);
  protected readonly titre = TITRE;
  protected readonly secondaire = BOUTON_SECONDAIRE;
  protected readonly danger = BOUTON_DANGER;

  protected date(iso: string): string {
    return FORMAT_DATE.format(new Date(iso));
  }

  protected mailto(email: string): string {
    // L'adresse vient du visiteur : encodée pour qu'elle ne puisse pas ajouter de paramètres (cc, body…).
    return `mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${SUJET}`;
  }

  private annoncer(texte: string, erreur = false) {
    this.annonce.set(texte);
    this.enErreur.set(erreur);
  }

  protected async basculerLu(message: MessageAdmin) {
    const lu = !message.lu;
    try {
      await this.api.marquerLu(message.id, lu);
    } catch {
      this.annoncer(`Le message de ${message.nom} n'a pas changé. Réessayez.`, true);
      return;
    }
    this.messages.update((liste) => liste?.map((m) => (m.id === message.id ? { ...m, lu } : m)));
    this.annoncer(`Message de ${message.nom} marqué comme ${lu ? 'lu' : 'non lu'}.`);
    // Le message change de place dans la liste : le focus suit son bouton.
    focaliserApresRendu(this.injector, () => this.hote.nativeElement, `[data-id="${message.id}"] [data-action="lu"]`);
  }

  protected async supprimer(message: MessageAdmin) {
    if (!confirm(`Supprimer le message de ${message.nom} ? Cette action est définitive.`)) return;
    try {
      await this.api.supprimerMessage(message.id);
    } catch {
      this.annoncer("La suppression n'a pas abouti. Réessayez.", true);
      return;
    }
    this.messages.update((liste) => liste?.filter((m) => m.id !== message.id));
    this.annoncer(`Message de ${message.nom} supprimé.`);
    focaliserApresRendu(this.injector, () => this.hote.nativeElement, '#titre-messages');
  }
}
