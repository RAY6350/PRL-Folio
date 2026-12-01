import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, inject, Injector, resource, signal } from '@angular/core';
import { email, FieldTree, form, FormField, pattern, required, submit, validate } from '@angular/forms/signals';
import { AdminApi, ProfilAdmin } from '../api/admin';
import { AIDE_ANGLAIS, BLOC_ANGLAIS, BOUTON, CHAMP, ENREGISTRE, erreursApi, focaliserApresRendu, messageErreur, OBLIGATOIRE, pasDeTelephone, TITRE } from './formulaire';

const TEXTES = ['nom', 'titre', 'accroche', 'ville', 'email', 'linkedin'] as const;
const TEXTES_EN = ['titre', 'accroche', 'ville'] as const;

/** Formulaire : textes anglais toujours présents ('' = non traduit). photoAlt n'est pas modifiable ici : renvoyé tel quel. */
interface ModeleProfil extends Omit<ProfilAdmin, 'en'> {
  en: { titre: string; accroche: string; ville: string; photoAlt: string };
}
const versModele = (p: ProfilAdmin): ModeleProfil => ({
  ...p,
  en: { titre: p.en?.titre ?? '', accroche: p.en?.accroche ?? '', ville: p.en?.ville ?? '', photoAlt: p.en?.photoAlt ?? '' },
});
const LIBELLES: Record<(typeof TEXTES)[number], string> = {
  nom: 'Nom',
  titre: 'Titre',
  accroche: 'Accroche',
  ville: 'Ville',
  email: 'Email public',
  linkedin: 'Profil LinkedIn',
};

@Component({
  selector: 'app-profil-admin',
  imports: [FormField],
  template: `
    <h1 [class]="titre">Profil</h1>
    @if (charge.hasValue()) {
      <form novalidate (submit)="enregistrer($event)" class="mt-8 space-y-5 rounded border border-trait bg-surface p-4 sm:p-6">
        @for (cle of textes; track cle) {
          @let e = erreur(f[cle]);
          <div>
            <label [for]="'profil-' + cle" class="block font-medium">{{ libelles[cle] }}</label>
            @if (cle === 'accroche') {
              <textarea [id]="'profil-' + cle" rows="3" [formField]="f.accroche" [class]="champ"
                [attr.aria-invalid]="e ? 'true' : null" [attr.aria-describedby]="e ? 'erreur-profil-' + cle : null"></textarea>
            } @else {
              <input [id]="'profil-' + cle" [type]="cle === 'email' ? 'email' : cle === 'linkedin' ? 'url' : 'text'" [formField]="f[cle]"
                [class]="champ" [attr.aria-invalid]="e ? 'true' : null" [attr.aria-describedby]="e ? 'erreur-profil-' + cle : null" />
            }
            @if (e) { <p [id]="'erreur-profil-' + cle" class="mt-1 text-sm text-erreur">{{ e }}</p> }
          </div>
        }

        <fieldset [class]="blocAnglais">
          <legend class="px-1 font-medium">Version anglaise (facultatif)</legend>
          <p class="text-sm text-discret">{{ aideAnglais }}</p>
          @for (cle of textesEn; track cle) {
            @let e = erreur(f.en[cle]);
            <div>
              <label [for]="'profil-en-' + cle" class="block font-medium">{{ libelles[cle] }} (anglais)</label>
              @if (cle === 'accroche') {
                <textarea [id]="'profil-en-' + cle" rows="3" lang="en" [formField]="f.en.accroche" [class]="champ"
                  [attr.aria-invalid]="e ? 'true' : null" [attr.aria-describedby]="e ? 'erreur-profil-en-' + cle : null"></textarea>
              } @else {
                <input [id]="'profil-en-' + cle" type="text" lang="en" [formField]="f.en[cle]" [class]="champ"
                  [attr.aria-invalid]="e ? 'true' : null" [attr.aria-describedby]="e ? 'erreur-profil-en-' + cle : null" />
              }
              @if (e) { <p [id]="'erreur-profil-en-' + cle" class="mt-1 text-sm text-erreur">{{ e }}</p> }
            </div>
          }
        </fieldset>

        @let ePhoto = erreurPhoto() || erreur(f.photoId);
        <div>
          <p class="font-medium">Photo</p>
          <!-- Aperçu d'un fichier téléversé (taille inconnue ici) : simple img, pas NgOptimizedImage. -->
          <img [src]="'/api/fichiers/' + modele().photoId" width="160" height="160" alt="Photo de profil actuelle"
            class="mt-2 size-40 rounded border border-trait object-cover" />
          <label for="profil-photo" class="mt-3 block">Remplacer la photo (WebP, PNG ou JPEG, 5 Mo au plus)</label>
          <input id="profil-photo" type="file" accept="image/webp,image/png,image/jpeg" (change)="televerser($event)"
            class="mt-1 block w-full text-sm" [attr.aria-invalid]="ePhoto ? 'true' : null"
            [attr.aria-describedby]="ePhoto ? 'aide-profil-photo erreur-profil-photo' : 'aide-profil-photo'" />
          <button type="button" class="mt-3 rounded border border-accent px-3 py-1.5 text-sm font-medium text-accent disabled:opacity-60"
            [disabled]="envoiPhoto()" (click)="photoOrigine()">Reprendre la photo d'origine</button>
          <p id="aide-profil-photo" class="mt-1 text-sm text-discret">
            Le texte alternatif de la photo ne se modifie pas ici : il reste celui déjà publié.
          </p>
          @if (ePhoto) { <p id="erreur-profil-photo" class="mt-1 text-sm text-erreur">{{ ePhoto }}</p> }
        </div>

        <button type="submit" [disabled]="f().submitting() || envoiPhoto()" [class]="bouton">
          {{ f().submitting() ? 'Enregistrement…' : 'Enregistrer' }}
        </button>
        <p aria-live="polite" class="font-medium" [class.text-erreur]="statut() !== enregistre">{{ statut() }}</p>
      </form>
    } @else if (charge.error()) {
      <p role="alert" class="mt-8 font-medium text-erreur">Le profil n'a pas pu être chargé. Rechargez la page.</p>
    } @else {
      <p class="mt-8 text-discret">Chargement…</p>
    }
  `,
})
export class EditeurProfil {
  private readonly api = inject(AdminApi);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly modele = signal<ModeleProfil>(versModele({ nom: '', titre: '', accroche: '', ville: '', email: '', linkedin: '', photoId: '', en: null }));
  /** Le profil chargé remplit le formulaire (valeur : true une fois prêt). */
  protected readonly charge = resource({
    loader: async () => {
      this.modele.set(versModele(await this.api.profil()));
      return true;
    },
  });
  protected readonly f = form(this.modele, (c) => {
    for (const cle of TEXTES) {
      required(c[cle], OBLIGATOIRE);
      validate(c[cle], pasDeTelephone);
    }
    for (const cle of TEXTES_EN) validate(c.en[cle], pasDeTelephone);
    email(c.email, { message: 'Adresse email invalide.' });
    pattern(c.linkedin, /^https:\/\/\S+$/, { message: 'Adresse https:// attendue.' });
    required(c.photoId, { message: 'Choisissez une photo.' });
  });
  protected readonly textes = TEXTES;
  protected readonly textesEn = TEXTES_EN;
  protected readonly blocAnglais = BLOC_ANGLAIS;
  protected readonly aideAnglais = AIDE_ANGLAIS;
  protected readonly libelles = LIBELLES;
  protected readonly statut = signal('');
  protected readonly erreurPhoto = signal('');
  protected readonly envoiPhoto = signal(false);
  protected readonly enregistre = ENREGISTRE;
  protected readonly titre = TITRE;
  protected readonly champ = CHAMP;
  protected readonly bouton = BOUTON;

  protected erreur(champ: FieldTree<string>): string | null {
    return messageErreur(champ);
  }

  /** La photo est d'abord téléversée ; son id part ensuite avec le profil (« Enregistrer »). */
  protected async televerser(evenement: Event) {
    const entree = evenement.target as HTMLInputElement;
    const fichier = entree.files?.[0];
    if (!fichier) return;
    this.erreurPhoto.set('');
    this.envoiPhoto.set(true);
    try {
      const { id } = await this.api.televerser(fichier, 'image');
      this.f.photoId().value.set(id);
    } catch (e) {
      this.erreurPhoto.set(
        (e instanceof HttpErrorResponse && e.error?.erreurs?.fichier) || "Le téléversement n'a pas abouti. Réessayez.",
      );
    } finally {
      this.envoiPhoto.set(false);
      // Permet de choisir à nouveau le même fichier (sinon aucun événement change).
      entree.value = '';
    }
  }

  /** Raccourci : la photo du CV revient dans l'aperçu ; « Enregistrer » la publie. */
  protected async photoOrigine() {
    this.erreurPhoto.set('');
    this.envoiPhoto.set(true);
    try {
      const { id } = await this.api.photoOrigine();
      this.f.photoId().value.set(id);
    } catch {
      this.erreurPhoto.set("La photo d'origine n'a pas pu être reprise. Réessayez.");
    } finally {
      this.envoiPhoto.set(false);
    }
  }

  protected async enregistrer(evenement: Event) {
    evenement.preventDefault();
    this.statut.set('');
    await submit(this.f, async () => {
      try {
        this.modele.set(versModele(await this.api.enregistrerProfil(this.modele())));
        this.statut.set(ENREGISTRE);
        return undefined;
      } catch (e) {
        const { parChamp, general } = erreursApi(e, this.f);
        this.statut.set(general);
        return parChamp;
      }
    });
    focaliserApresRendu(this.injector, () => this.hote.nativeElement);
  }
}
