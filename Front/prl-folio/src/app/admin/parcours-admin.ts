import { Component, ElementRef, inject, Injector, resource, signal } from '@angular/core';
import { FieldTree, form, FormField, required, submit, validate } from '@angular/forms/signals';
import { AdminApi, EtapeAdmin, EtapeSaisie } from '../api/admin';
import { ChampListe } from './champ-liste';
import {
  AIDE_ANGLAIS,
  BLOC_ANGLAIS,
  BOUTON,
  BOUTON_DANGER,
  BOUTON_SECONDAIRE,
  CHAMP,
  ENREGISTRE,
  erreursApi,
  focaliserApresRendu,
  messageErreur,
  OBLIGATOIRE,
  sansElementVide,
  TITRE,
} from './formulaire';

const CATEGORIES = [
  { id: 'experience', libelle: 'Expérience' },
  { id: 'formation', libelle: 'Formation' },
  { id: 'formation-complementaire', libelle: 'Formation complémentaire' },
] as const;
const TEXTES = [
  { cle: 'titre', libelle: 'Titre' },
  { cle: 'organisation', libelle: 'Organisation' },
  { cle: 'lieu', libelle: 'Lieu' },
  { cle: 'periode', libelle: 'Période' },
] as const;
/** Formulaire : textes anglais toujours présents ('' = non traduit). */
interface ModeleEtape extends Omit<EtapeSaisie, 'en'> {
  en: { titre: string; organisation: string; lieu: string; periode: string; points: string[] };
}
const VIDE: ModeleEtape = {
  categorie: 'experience', titre: '', organisation: '', lieu: '', periode: '', points: [],
  en: { titre: '', organisation: '', lieu: '', periode: '', points: [] },
};
const versModele = ({ id: _id, ordre: _ordre, en, ...reste }: EtapeAdmin): ModeleEtape => ({
  ...reste,
  en: {
    titre: en?.titre ?? '', organisation: en?.organisation ?? '', lieu: en?.lieu ?? '', periode: en?.periode ?? '',
    points: en?.points ?? [],
  },
});

@Component({
  selector: 'app-parcours-admin',
  imports: [FormField, ChampListe],
  template: `
    <h1 id="titre-parcours" tabindex="-1" [class]="titre + ' outline-none'">Parcours</h1>
    <p aria-live="polite" class="mt-2 font-medium empty:hidden" [class.text-erreur]="annonce() !== 'Étape supprimée.'">{{ annonce() }}</p>

    @if (etapes.hasValue()) {
      @for (categorie of categories; track categorie.id) {
        <section class="mt-8" [attr.aria-labelledby]="'categorie-' + categorie.id">
          <h2 [id]="'categorie-' + categorie.id" class="text-xl font-semibold">{{ categorie.libelle }}</h2>
          <ul class="mt-3 space-y-2">
            @for (etape of parCategorie(categorie.id); track etape.id) {
              <li class="flex flex-wrap items-center justify-between gap-2 rounded border border-trait bg-surface p-3">
                <span class="min-w-0">
                  <span class="font-medium">{{ etape.titre }}</span>
                  <span class="block text-sm text-discret">{{ etape.organisation }} — {{ etape.periode }}</span>
                </span>
                <span class="flex gap-2">
                  <button type="button" [class]="secondaire" [attr.aria-label]="'Modifier « ' + etape.titre + ' »'" (click)="modifier(etape)">
                    Modifier
                  </button>
                  <button type="button" [class]="danger" [attr.aria-label]="'Supprimer « ' + etape.titre + ' »'" (click)="supprimer(etape)">
                    Supprimer
                  </button>
                </span>
              </li>
            } @empty {
              <li class="text-discret">Aucune étape.</li>
            }
          </ul>
        </section>
      }

      <form novalidate (submit)="enregistrer($event)" aria-labelledby="titre-formulaire-etape"
        class="mt-10 space-y-5 rounded border border-trait bg-surface p-4 sm:p-6">
        <h2 id="titre-formulaire-etape" tabindex="-1" class="text-xl font-semibold outline-none">
          {{ edition() ? 'Modifier l’étape' : 'Nouvelle étape' }}
        </h2>

        <div>
          <label for="etape-categorie" class="block font-medium">Catégorie</label>
          <select id="etape-categorie" [formField]="f.categorie" [class]="champ">
            @for (categorie of categories; track categorie.id) { <option [value]="categorie.id">{{ categorie.libelle }}</option> }
          </select>
        </div>

        @for (texte of textes; track texte.cle) {
          @let e = erreur(f[texte.cle]);
          <div>
            <label [for]="'etape-' + texte.cle" class="block font-medium">{{ texte.libelle }}</label>
            <input [id]="'etape-' + texte.cle" type="text" [formField]="f[texte.cle]" [class]="champ"
              [attr.aria-invalid]="e ? 'true' : null" [attr.aria-describedby]="e ? 'erreur-etape-' + texte.cle : null" />
            @if (e) { <p [id]="'erreur-etape-' + texte.cle" class="mt-1 text-sm text-erreur">{{ e }}</p> }
          </div>
        }

        <app-champ-liste id="etape-points" libelle="Points" [valeurs]="modele().points" (valeursChange)="f.points().value.set($event)"
          [erreur]="erreur(f.points, true)" />

        <fieldset [class]="blocAnglais">
          <legend class="px-1 font-medium">Version anglaise (facultatif)</legend>
          <p class="text-sm text-discret">{{ aideAnglais }}</p>
          @for (texte of textes; track texte.cle) {
            <div>
              <label [for]="'etape-en-' + texte.cle" class="block font-medium">{{ texte.libelle }} (anglais)</label>
              <input [id]="'etape-en-' + texte.cle" type="text" lang="en" [formField]="f.en[texte.cle]" [class]="champ" />
            </div>
          }
          <app-champ-liste id="etape-points-en" libelle="Points (anglais : remplacent tous les points français)"
            [valeurs]="modele().en.points" (valeursChange)="f.en.points().value.set($event)" />
        </fieldset>

        <div class="flex flex-wrap gap-3">
          <button type="submit" [disabled]="f().submitting()" [class]="bouton">
            {{ f().submitting() ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
          @if (edition()) {
            <button type="button" [class]="secondaire" (click)="nouvelle()">Annuler</button>
          }
        </div>
        <p aria-live="polite" class="font-medium" [class.text-erreur]="statut() !== enregistre">{{ statut() }}</p>
      </form>
    } @else if (etapes.error()) {
      <p role="alert" class="mt-8 font-medium text-erreur">Le parcours n'a pas pu être chargé. Rechargez la page.</p>
    } @else {
      <p class="mt-8 text-discret">Chargement…</p>
    }
  `,
})
export class ParcoursAdmin {
  private readonly api = inject(AdminApi);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly etapes = resource({ loader: () => this.api.parcours() });
  /** Étape en cours de modification (null : nouvelle étape). */
  protected readonly edition = signal<EtapeAdmin | null>(null);
  protected readonly modele = signal<ModeleEtape>(structuredClone(VIDE));
  protected readonly f = form(this.modele, (c) => {
    for (const { cle } of TEXTES) required(c[cle], OBLIGATOIRE);
    validate(c.points, sansElementVide);
  });
  protected readonly categories = CATEGORIES;
  protected readonly textes = TEXTES;
  protected readonly statut = signal('');
  protected readonly annonce = signal('');
  protected readonly enregistre = ENREGISTRE;
  protected readonly blocAnglais = BLOC_ANGLAIS;
  protected readonly aideAnglais = AIDE_ANGLAIS;
  protected readonly titre = TITRE;
  protected readonly champ = CHAMP;
  protected readonly bouton = BOUTON;
  protected readonly secondaire = BOUTON_SECONDAIRE;
  protected readonly danger = BOUTON_DANGER;

  protected parCategorie(categorie: string): EtapeAdmin[] {
    return this.etapes.hasValue() ? this.etapes.value().filter((e) => e.categorie === categorie) : [];
  }

  protected erreur(champ: FieldTree<unknown>, avecElements = false): string | null {
    return messageErreur(champ, avecElements);
  }

  protected modifier(etape: EtapeAdmin) {
    this.ouvrir(etape, versModele(etape));
  }

  protected nouvelle() {
    this.ouvrir(null, structuredClone(VIDE));
  }

  private ouvrir(etape: EtapeAdmin | null, saisie: ModeleEtape) {
    this.edition.set(etape);
    this.f().reset(saisie);
    this.statut.set('');
    focaliserApresRendu(this.injector, () => this.hote.nativeElement, '#titre-formulaire-etape');
  }

  protected async supprimer(etape: EtapeAdmin) {
    if (!confirm(`Supprimer l'étape « ${etape.titre} » ? Cette action est définitive.`)) return;
    this.annonce.set('');
    try {
      await this.api.supprimerEtape(etape.id);
    } catch (e) {
      this.annonce.set(erreursApi(e, this.f).general || "La suppression n'a pas abouti. Réessayez.");
      return;
    }
    this.etapes.update((liste) => liste?.filter((x) => x.id !== etape.id));
    if (this.edition()?.id === etape.id) this.nouvelle();
    this.annonce.set('Étape supprimée.');
    focaliserApresRendu(this.injector, () => this.hote.nativeElement, '#titre-parcours');
  }

  protected async enregistrer(evenement: Event) {
    evenement.preventDefault();
    this.statut.set('');
    await submit(this.f, async () => {
      const edition = this.edition();
      try {
        const etape = edition
          ? await this.api.enregistrerEtape(edition.id, this.modele())
          : await this.api.creerEtape(this.modele());
        // Nouvelle étape : en fin de sa catégorie, comme sur le site.
        this.etapes.update((liste = []) => (edition ? liste.map((x) => (x.id === etape.id ? etape : x)) : [...liste, etape]));
        this.edition.set(etape);
        this.statut.set(ENREGISTRE);
        return undefined;
      } catch (e) {
        const { parChamp, general } = erreursApi(e, this.f);
        this.statut.set(general);
        return parChamp;
      }
    });
    focaliserApresRendu(this.injector, () => this.hote.nativeElement.querySelector('form') ?? undefined);
  }
}
