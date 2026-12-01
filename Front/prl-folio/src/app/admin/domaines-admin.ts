import { Component, computed, ElementRef, inject, Injector, input, linkedSignal, resource, signal } from '@angular/core';
import { FieldTree, form, FormField, required, submit, validate } from '@angular/forms/signals';
import { AdminApi, DomaineAdmin } from '../api/admin';
import { ChampCompetences, CompetenceEditee } from './champ-competences';
import { ChampListe } from './champ-liste';
import { AIDE_ANGLAIS, BLOC_ANGLAIS, BOUTON, CHAMP, ENREGISTRE, erreursApi, focaliserApresRendu, messageErreur, OBLIGATOIRE, TITRE } from './formulaire';

/** Formulaire : textes anglais toujours présents ('' = non traduit) ; celui de chaque compétence la suit. */
interface ModeleDomaine extends Omit<DomaineAdmin, 'competences' | 'en'> {
  competences: CompetenceEditee[];
  en: { titre: string; resume: string };
}
const versModele = (d: DomaineAdmin): ModeleDomaine => ({
  ...d,
  competences: d.competences.map((c, i) => ({ ...c, texteEn: d.en?.competences[i] ?? '' })),
  en: { titre: d.en?.titre ?? '', resume: d.en?.resume ?? '' },
});
const versSaisie = ({ competences, en, ...reste }: ModeleDomaine): DomaineAdmin => ({
  ...reste,
  competences: competences.map(({ texte, statut }) => ({ texte, statut })),
  en: { ...en, competences: competences.map((c) => c.texteEn) },
});

/** Un domaine (titre, résumé, compétences, preuves) avec son propre bouton « Enregistrer ». */
@Component({
  selector: 'app-formulaire-domaine',
  imports: [FormField, ChampListe, ChampCompetences],
  template: `
    @let id = domaine().id;
    <form novalidate (submit)="enregistrer($event)" class="space-y-5 rounded border border-trait bg-surface p-4 sm:p-6"
      [attr.aria-labelledby]="'domaine-' + id + '-nom'">
      <h2 [id]="'domaine-' + id + '-nom'" class="text-xl font-semibold">{{ domaine().titre }}</h2>

      @let eTitre = erreur(f.titre);
      <div>
        <label [for]="'domaine-' + id + '-titre'" class="block font-medium">Titre</label>
        <input [id]="'domaine-' + id + '-titre'" type="text" [formField]="f.titre" [class]="champ"
          [attr.aria-invalid]="eTitre ? 'true' : null" [attr.aria-describedby]="eTitre ? 'domaine-' + id + '-erreur-titre' : null" />
        @if (eTitre) { <p [id]="'domaine-' + id + '-erreur-titre'" class="mt-1 text-sm text-erreur">{{ eTitre }}</p> }
      </div>

      @let eResume = erreur(f.resume);
      <div>
        <label [for]="'domaine-' + id + '-resume'" class="block font-medium">Résumé</label>
        <textarea [id]="'domaine-' + id + '-resume'" rows="3" [formField]="f.resume" [class]="champ"
          [attr.aria-invalid]="eResume ? 'true' : null" [attr.aria-describedby]="eResume ? 'domaine-' + id + '-erreur-resume' : null"></textarea>
        @if (eResume) { <p [id]="'domaine-' + id + '-erreur-resume'" class="mt-1 text-sm text-erreur">{{ eResume }}</p> }
      </div>

      <fieldset [class]="blocAnglais">
        <legend class="px-1 font-medium">Version anglaise (facultatif)</legend>
        <p class="text-sm text-discret">{{ aideAnglais }} Les compétences se traduisent ci-dessous, à côté de chacune.</p>
        <div>
          <label [for]="'domaine-' + id + '-titre-en'" class="block font-medium">Titre (anglais)</label>
          <input [id]="'domaine-' + id + '-titre-en'" type="text" lang="en" [formField]="f.en.titre" [class]="champ" />
        </div>
        <div>
          <label [for]="'domaine-' + id + '-resume-en'" class="block font-medium">Résumé (anglais)</label>
          <textarea [id]="'domaine-' + id + '-resume-en'" rows="3" lang="en" [formField]="f.en.resume" [class]="champ"></textarea>
        </div>
      </fieldset>

      <app-champ-competences [id]="'domaine-' + id + '-competences'" [valeurs]="modele().competences"
        (valeursChange)="f.competences().value.set($event)" [erreur]="erreur(f.competences, true)" />
      <app-champ-liste [id]="'domaine-' + id + '-preuves'" libelle="Preuves (projets, dans l'ordre d'affichage)"
        [valeurs]="modele().preuves" (valeursChange)="f.preuves().value.set($event)" [choix]="slugs()" [erreur]="erreur(f.preuves, true)" />

      <button type="submit" [disabled]="f().submitting()" [class]="bouton">
        {{ f().submitting() ? 'Enregistrement…' : 'Enregistrer' }}
      </button>
      <p aria-live="polite" class="font-medium" [class.text-erreur]="statut() !== enregistre">{{ statut() }}</p>
    </form>
  `,
})
export class FormulaireDomaine {
  readonly domaine = input.required<DomaineAdmin>();
  /** Slugs de tous les projets (publiés ou non). */
  readonly slugs = input.required<string[]>();

  private readonly api = inject(AdminApi);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly modele = linkedSignal(() => versModele(this.domaine()));
  protected readonly titreAffiche = computed(() => this.domaine().titre);
  protected readonly f = form(this.modele, (c) => {
    required(c.titre, OBLIGATOIRE);
    required(c.resume, OBLIGATOIRE);
    validate(c.competences, ({ value }) =>
      value().some((x) => !x.texte.trim()) ? { kind: 'vide', message: 'Aucune compétence ne peut être vide.' } : undefined,
    );
  });
  protected readonly statut = signal('');
  protected readonly enregistre = ENREGISTRE;
  protected readonly blocAnglais = BLOC_ANGLAIS;
  protected readonly aideAnglais = AIDE_ANGLAIS;
  protected readonly champ = CHAMP;
  protected readonly bouton = BOUTON;

  protected erreur(champ: FieldTree<unknown>, avecElements = false): string | null {
    return messageErreur(champ, avecElements);
  }

  protected async enregistrer(evenement: Event) {
    evenement.preventDefault();
    this.statut.set('');
    await submit(this.f, async () => {
      try {
        this.modele.set(versModele(await this.api.enregistrerDomaine(versSaisie(this.modele()))));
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

/** Les 4 domaines fixes du site (ni ajout ni suppression). */
@Component({
  selector: 'app-domaines-admin',
  imports: [FormulaireDomaine],
  template: `
    <h1 [class]="titre">Domaines</h1>
    @if (donnees.hasValue()) {
      <div class="mt-8 space-y-8">
        @for (domaine of donnees.value().domaines; track domaine.id) {
          <app-formulaire-domaine [domaine]="domaine" [slugs]="donnees.value().slugs" />
        }
      </div>
    } @else if (donnees.error()) {
      <p role="alert" class="mt-8 font-medium text-erreur">Les domaines n'ont pas pu être chargés. Rechargez la page.</p>
    } @else {
      <p class="mt-8 text-discret">Chargement…</p>
    }
  `,
})
export class DomainesAdmin {
  private readonly api = inject(AdminApi);
  protected readonly titre = TITRE;
  protected readonly donnees = resource({
    loader: async () => {
      const [domaines, projets] = await Promise.all([this.api.domaines(), this.api.projets()]);
      return { domaines, slugs: projets.map((p) => p.slug) };
    },
  });
}
