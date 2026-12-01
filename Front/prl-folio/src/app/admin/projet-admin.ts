import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, ElementRef, inject, Injector, input, signal, untracked } from '@angular/core';
import { applyEach, FieldTree, form, FormField, pattern, required, submit, validate } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AdminApi, CaptureAdmin, ProjetAdmin, ProjetSaisi } from '../api/admin';
import { Extrait, StatutProjet } from '../data/types';
import { ChampListe } from './champ-liste';
import {
  AIDE_ANGLAIS,
  BLOC_ANGLAIS,
  BOUTON,
  BOUTON_DANGER,
  BOUTON_LISTE,
  CHAMP,
  deplacer,
  ENREGISTRE,
  erreursApi,
  focaliserApresRendu,
  messageErreur,
  OBLIGATOIRE,
  sansElementVide,
  TITRE,
} from './formulaire';

/** Modèle du formulaire : mêmes clés que l'API (les erreurs « architecture.etapes[0] » trouvent leur champ). */
interface ModeleProjet extends Omit<ProjetSaisi, 'statut' | 'probleme' | 'lien' | 'architecture' | 'captures' | 'extraits' | 'en'> {
  statut: StatutProjet | '';
  probleme: string;
  lien: string;
  architecture: { etapes: string[]; note: string };
  // Texte anglais rangé avec son élément : il le suit quand on déplace ou retire l'élément ('' = non traduit).
  captures: (CaptureAdmin & { altEn: string })[];
  extraits: (Extrait & { titreEn: string })[];
  en: {
    nom: string; resume: string; probleme: string; contexte: string; architectureNote: string;
    fonctionnalites: string[]; realisations: string[]; exploitation: string[]; architecture: string[];
  };
}

const EN_VIDE: ModeleProjet['en'] = {
  nom: '', resume: '', probleme: '', contexte: '', architectureNote: '',
  fonctionnalites: [], realisations: [], exploitation: [], architecture: [],
};

const VIDE: ModeleProjet = {
  slug: '', nom: '', type: 'production', statut: '', resume: '', probleme: '', contexte: '', fonctionnalites: [],
  realisations: [], exploitation: [], stack: [], extraits: [],
  lien: '', architecture: { etapes: [], note: '' }, publie: false, captures: [], en: EN_VIDE,
};

function versModele({ id: _id, ordre: _ordre, statut, probleme, lien, architecture, captures, extraits, en, ...reste }: ProjetAdmin): ModeleProjet {
  return {
    ...reste,
    captures: captures.map((c, i) => ({ ...c, altEn: en?.captures[i] ?? '' })),
    extraits: extraits.map((e, i) => ({ ...e, titreEn: en?.extraits[i] ?? '' })),
    en: {
      nom: en?.nom ?? '', resume: en?.resume ?? '', probleme: en?.probleme ?? '', contexte: en?.contexte ?? '',
      architectureNote: en?.architectureNote ?? '', fonctionnalites: en?.fonctionnalites ?? [],
      realisations: en?.realisations ?? [], exploitation: en?.exploitation ?? [], architecture: en?.architecture ?? [],
    },
    statut: statut ?? '', probleme: probleme ?? '', lien: lien ?? '', architecture: { etapes: architecture?.etapes ?? [], note: architecture?.note ?? '' } };
}

function versSaisie({ statut, probleme, lien, architecture: { etapes, note }, captures, extraits, en, ...reste }: ModeleProjet): ProjetSaisi {
  return {
    ...reste,
    extraits: extraits.map(({ titre, code }) => ({ titre, code })),
    en: { ...en, captures: captures.map((c) => c.altEn), extraits: extraits.map((e) => e.titreEn) },
    statut: statut || null,
    probleme: probleme.trim() || null,
    lien: lien.trim() || null,
    // Sans étape, pas de schéma : la note seule n'est pas publiée.
    architecture: etapes.length ? { etapes, ...(note.trim() ? { note } : {}) } : null,
    captures: captures.map(({ fichierId, alt }, ordre) => ({ fichierId, alt, ordre })),
  };
}

const TEXTES_EN = [
  { cle: 'nom', libelle: 'Nom', long: false },
  { cle: 'resume', libelle: 'Résumé', long: true },
  { cle: 'probleme', libelle: 'Problème traité', long: true },
  { cle: 'contexte', libelle: 'Contexte', long: true },
  { cle: 'architectureNote', libelle: 'Note du schéma', long: false },
] as const;

const LISTES_EN = [
  { cle: 'fonctionnalites', libelle: 'Fonctionnalités principales' },
  { cle: 'realisations', libelle: 'Réalisations' },
  { cle: 'exploitation', libelle: 'Déploiement et exploitation' },
  { cle: 'architecture', libelle: 'Schéma de déploiement : étapes' },
] as const;

const LISTES = [
  { cle: 'fonctionnalites', libelle: 'Fonctionnalités principales' },
  { cle: 'realisations', libelle: 'Réalisations' },
  { cle: 'exploitation', libelle: 'Déploiement et exploitation' },
  { cle: 'stack', libelle: 'Stack' },
] as const;

@Component({
  selector: 'app-projet-admin',
  imports: [FormField, RouterLink, ChampListe],
  template: `
    <p><a routerLink="/admin/projets" class="text-accent underline underline-offset-4">Retour aux projets</a></p>
    <h1 [class]="titre + ' mt-4'">{{ nomCharge() ? 'Projet « ' + nomCharge() + ' »' : 'Nouveau projet' }}</h1>

    @switch (etat()) {
      @case ('chargement') { <p class="mt-8 text-discret">Chargement…</p> }
      @case ('introuvable') { <p role="alert" class="mt-8 font-medium text-erreur">Ce projet n'existe pas (ou plus).</p> }
      @case ('erreur') { <p role="alert" class="mt-8 font-medium text-erreur">Le projet n'a pas pu être chargé. Rechargez la page.</p> }
      @default {
        <form novalidate (submit)="enregistrer($event)" class="mt-8 space-y-6 rounded border border-trait bg-surface p-4 sm:p-6">
          @let eSlug = erreur(f.slug);
          <div>
            <label for="projet-slug" class="block font-medium">Slug (adresse de la page)</label>
            <p id="aide-projet-slug" class="text-sm text-discret">Minuscules, chiffres et tirets (ex. lab-reseau).</p>
            <input id="projet-slug" type="text" [formField]="f.slug" [class]="champ" [attr.aria-invalid]="eSlug ? 'true' : null"
              [attr.aria-describedby]="eSlug ? 'aide-projet-slug erreur-projet-slug' : 'aide-projet-slug'" />
            @if (eSlug) { <p id="erreur-projet-slug" class="mt-1 text-sm text-erreur">{{ eSlug }}</p> }
          </div>

          @let eNom = erreur(f.nom);
          <div>
            <label for="projet-nom" class="block font-medium">Nom</label>
            <input id="projet-nom" type="text" [formField]="f.nom" [class]="champ" [attr.aria-invalid]="eNom ? 'true' : null"
              [attr.aria-describedby]="eNom ? 'erreur-projet-nom' : null" />
            @if (eNom) { <p id="erreur-projet-nom" class="mt-1 text-sm text-erreur">{{ eNom }}</p> }
          </div>

          <div>
            <label for="projet-type" class="block font-medium">Type</label>
            <select id="projet-type" [formField]="f.type" [class]="champ">
              <option value="production">Production</option>
              <option value="lab">Lab</option>
            </select>
          </div>

          <div>
            <label for="projet-statut" class="block font-medium">Statut</label>
            <select id="projet-statut" [formField]="f.statut" [class]="champ">
              <option value="">Aucun (lab)</option>
              <option value="en-ligne">En production</option>
              <option value="en-developpement">En développement</option>
              <option value="interne">Projet interne</option>
            </select>
          </div>

          @let eResume = erreur(f.resume);
          <div>
            <label for="projet-resume" class="block font-medium">Résumé</label>
            <textarea id="projet-resume" rows="3" [formField]="f.resume" [class]="champ" [attr.aria-invalid]="eResume ? 'true' : null"
              [attr.aria-describedby]="eResume ? 'erreur-projet-resume' : null"></textarea>
            @if (eResume) { <p id="erreur-projet-resume" class="mt-1 text-sm text-erreur">{{ eResume }}</p> }
          </div>

          @let eContexte = erreur(f.contexte);
          <div>
            <label for="projet-contexte" class="block font-medium">Contexte</label>
            <textarea id="projet-contexte" rows="4" [formField]="f.contexte" [class]="champ" [attr.aria-invalid]="eContexte ? 'true' : null"
              [attr.aria-describedby]="eContexte ? 'erreur-projet-contexte' : null"></textarea>
            @if (eContexte) { <p id="erreur-projet-contexte" class="mt-1 text-sm text-erreur">{{ eContexte }}</p> }
          </div>

          <div>
            <label for="projet-probleme" class="block font-medium">Problème traité (facultatif)</label>
            <textarea id="projet-probleme" rows="3" [formField]="f.probleme" [class]="champ"></textarea>
          </div>

          @let eLien = erreur(f.lien);
          <div>
            <label for="projet-lien" class="block font-medium">Lien en ligne (facultatif)</label>
            <input id="projet-lien" type="url" [formField]="f.lien" [class]="champ" [attr.aria-invalid]="eLien ? 'true' : null"
              [attr.aria-describedby]="eLien ? 'erreur-projet-lien' : null" />
            @if (eLien) { <p id="erreur-projet-lien" class="mt-1 text-sm text-erreur">{{ eLien }}</p> }
          </div>

          <div class="flex items-center gap-2">
            <input id="projet-publie" type="checkbox" [formField]="f.publie" class="size-4 accent-accent" />
            <label for="projet-publie" class="font-medium">Publié (visible sur le site)</label>
          </div>

          @for (liste of listes; track liste.cle) {
            <app-champ-liste [id]="'projet-' + liste.cle" [libelle]="liste.libelle" [valeurs]="modele()[liste.cle]"
              (valeursChange)="f[liste.cle]().value.set($event)" [erreur]="erreur(f[liste.cle], true)" />
          }

          <app-champ-liste id="projet-etapes" libelle="Schéma de déploiement : étapes, de haut en bas" [valeurs]="modele().architecture.etapes"
            (valeursChange)="f.architecture.etapes().value.set($event)" [erreur]="erreur(f.architecture.etapes, true)" />
          <div>
            <label for="projet-note" class="block font-medium">Note du schéma (facultative)</label>
            <p id="aide-projet-note" class="text-sm text-discret">Publiée seulement avec au moins une étape.</p>
            <textarea id="projet-note" rows="2" [formField]="f.architecture.note" [class]="champ" aria-describedby="aide-projet-note"></textarea>
          </div>

          <fieldset>
            <legend class="font-medium">Extraits de configuration (labs)</legend>
            <p class="text-sm text-discret">Affichés en blocs de code. Uniquement des configurations réelles, sans mot de passe ni adresse sensible.</p>
            <ol class="mt-2 space-y-4">
              @for (extrait of modele().extraits; track $index; let i = $index) {
                @let eTitre = erreur(f.extraits[i].titre);
                @let eCode = erreur(f.extraits[i].code);
                <li class="space-y-2 rounded border border-trait p-3">
                  <div>
                    <label [for]="'extrait-titre-' + i" class="block">Titre de l'extrait {{ i + 1 }}</label>
                    <input [id]="'extrait-titre-' + i" type="text" [formField]="f.extraits[i].titre" [class]="champ"
                      [attr.aria-invalid]="eTitre ? 'true' : null" [attr.aria-describedby]="eTitre ? 'erreur-extrait-titre-' + i : null" />
                    @if (eTitre) { <p [id]="'erreur-extrait-titre-' + i" class="mt-1 text-sm text-erreur">{{ eTitre }}</p> }
                  </div>
                  <div>
                    <label [for]="'extrait-code-' + i" class="block">Code de l'extrait {{ i + 1 }}</label>
                    <textarea [id]="'extrait-code-' + i" rows="6" [formField]="f.extraits[i].code" [class]="champ + ' font-mono text-sm'"
                      [attr.aria-invalid]="eCode ? 'true' : null" [attr.aria-describedby]="eCode ? 'erreur-extrait-code-' + i : null"></textarea>
                    @if (eCode) { <p [id]="'erreur-extrait-code-' + i" class="mt-1 text-sm text-erreur">{{ eCode }}</p> }
                  </div>
                  <div>
                    <label [for]="'extrait-titre-en-' + i" class="block">Titre anglais de l'extrait {{ i + 1 }} (facultatif)</label>
                    <input [id]="'extrait-titre-en-' + i" type="text" lang="en" [formField]="f.extraits[i].titreEn" [class]="champ" />
                  </div>
                  <button type="button" [class]="boutonListe" [attr.aria-label]="'Retirer l’extrait ' + (i + 1)" (click)="retirerExtrait(i)">Retirer</button>
                </li>
              } @empty {
                <li class="text-sm text-discret">Aucun extrait.</li>
              }
            </ol>
            <button type="button" [class]="boutonListe + ' mt-3'" (click)="ajouterExtrait()">Ajouter un extrait</button>
          </fieldset>

          <fieldset [class]="blocAnglais">
            <legend class="px-1 font-medium">Version anglaise (facultatif)</legend>
            <p class="text-sm text-discret">{{ aideAnglais }} Une liste anglaise remplace toute la liste française ;
              captures et extraits se traduisent à côté de chacun.</p>
            @for (texte of textesEn; track texte.cle) {
              <div>
                <label [for]="'projet-en-' + texte.cle" class="block font-medium">{{ texte.libelle }} (anglais)</label>
                @if (texte.long) {
                  <textarea [id]="'projet-en-' + texte.cle" rows="3" lang="en" [formField]="f.en[texte.cle]" [class]="champ"></textarea>
                } @else {
                  <input [id]="'projet-en-' + texte.cle" type="text" lang="en" [formField]="f.en[texte.cle]" [class]="champ" />
                }
              </div>
            }
            @for (liste of listesEn; track liste.cle) {
              <app-champ-liste [id]="'projet-en-' + liste.cle" [libelle]="liste.libelle + ' (anglais)'" [valeurs]="modele().en[liste.cle]"
                (valeursChange)="f.en[liste.cle]().value.set($event)" />
            }
          </fieldset>

          @let eCaptures = erreurCapture() || erreur(f.captures);
          <fieldset>
            <legend class="font-medium">Captures d'écran</legend>
            <ol class="mt-2 space-y-4">
              @for (capture of modele().captures; track capture.fichierId; let i = $index, premier = $first, dernier = $last) {
                @let eAlt = erreur(f.captures[i].alt);
                <li class="flex flex-wrap gap-4 rounded border border-trait p-3">
                  <img [src]="capture.src" [width]="capture.largeur" [height]="capture.hauteur" [alt]="capture.alt"
                    class="h-auto w-40 rounded border border-trait" />
                  <div class="min-w-0 flex-1 basis-60">
                    <label [for]="'capture-alt-' + i" class="block">Texte alternatif de la capture {{ i + 1 }} (obligatoire)</label>
                    <input [id]="'capture-alt-' + i" type="text" [formField]="f.captures[i].alt" [class]="champ"
                      [attr.aria-invalid]="eAlt ? 'true' : null" [attr.aria-describedby]="eAlt ? 'erreur-capture-alt-' + i : null" />
                    @if (eAlt) { <p [id]="'erreur-capture-alt-' + i" class="mt-1 text-sm text-erreur">{{ eAlt }}</p> }
                    <label [for]="'capture-alt-en-' + i" class="mt-2 block">Texte alternatif anglais de la capture {{ i + 1 }} (facultatif)</label>
                    <input [id]="'capture-alt-en-' + i" type="text" lang="en" [formField]="f.captures[i].altEn" [class]="champ" />
                    <span class="mt-2 flex flex-wrap gap-2">
                      <button type="button" [class]="boutonListe" data-action="monter" [attr.aria-disabled]="premier ? 'true' : null"
                        [attr.aria-label]="'Monter la capture ' + (i + 1)" (click)="bougerCapture(i, -1)">Monter</button>
                      <button type="button" [class]="boutonListe" data-action="descendre" [attr.aria-disabled]="dernier ? 'true' : null"
                        [attr.aria-label]="'Descendre la capture ' + (i + 1)" (click)="bougerCapture(i, 1)">Descendre</button>
                      <button type="button" [class]="boutonListe" [attr.aria-label]="'Retirer la capture ' + (i + 1)"
                        (click)="retirerCapture(i)">Retirer</button>
                    </span>
                  </div>
                </li>
              } @empty {
                <li class="text-sm text-discret">Aucune capture.</li>
              }
            </ol>
            <label for="projet-capture" class="mt-4 block">Ajouter une capture (WebP, PNG ou JPEG, 5 Mo au plus)</label>
            <input id="projet-capture" type="file" accept="image/webp,image/png,image/jpeg" (change)="televerser($event)"
              class="mt-1 block w-full text-sm" [attr.aria-invalid]="eCaptures ? 'true' : null"
              [attr.aria-describedby]="eCaptures ? 'erreur-projet-capture' : null" />
            @if (eCaptures) { <p id="erreur-projet-capture" class="mt-1 text-sm text-erreur">{{ eCaptures }}</p> }
          </fieldset>
          <p aria-live="polite" class="sr-only">{{ annonce() }}</p>

          <button type="submit" [disabled]="f().submitting() || envoiCapture()" [class]="bouton">
            {{ f().submitting() ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
          <p aria-live="polite" class="font-medium" [class.text-erreur]="statut() !== enregistre">{{ statut() }}</p>
        </form>

        @if (projet(); as p) {
          <section class="mt-10" aria-labelledby="titre-suppression">
            <h2 id="titre-suppression" class="text-xl font-semibold">Supprimer le projet</h2>
            <p class="mt-1 text-sm text-discret">Retire aussi le projet des preuves des domaines et supprime ses captures.</p>
            <button type="button" [class]="danger + ' mt-3'" (click)="supprimer(p)">Supprimer « {{ p.nom }} »</button>
          </section>
        }
      }
    }
  `,
})
export class EditeurProjet {
  /** Paramètre de route : id du projet, ou « nouveau ». */
  readonly id = input.required<string>();

  private readonly api = inject(AdminApi);
  private readonly router = inject(Router);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  /** Projet enregistré (null : création). */
  protected readonly projet = signal<ProjetAdmin | null>(null);
  protected readonly etat = signal<'chargement' | 'pret' | 'introuvable' | 'erreur'>('chargement');
  protected readonly modele = signal<ModeleProjet>(VIDE);
  protected readonly f = form(this.modele, (c) => {
    required(c.slug, OBLIGATOIRE);
    pattern(c.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, { message: 'Minuscules, chiffres et tirets seulement (ex. lab-reseau).' });
    required(c.nom, OBLIGATOIRE);
    required(c.resume, OBLIGATOIRE);
    required(c.contexte, OBLIGATOIRE);
    validate(c.lien, ({ value }) =>
      value().trim() && !/^https?:\/\/\S+$/.test(value().trim()) ? { kind: 'lien', message: 'Adresse http(s):// attendue.' } : undefined,
    );
    for (const { cle } of LISTES) validate(c[cle], sansElementVide);
    validate(c.architecture.etapes, sansElementVide);
    applyEach(c.extraits, (extrait) => {
      required(extrait.titre, { message: 'Chaque extrait doit avoir un titre.' });
      required(extrait.code, { message: 'Chaque extrait doit contenir du code.' });
    });
    applyEach(c.captures, (capture) => required(capture.alt, { message: 'Chaque capture doit avoir un texte alternatif.' }));
  });
  protected readonly nomCharge = signal('');
  protected readonly statut = signal('');
  protected readonly annonce = signal('');
  protected readonly erreurCapture = signal('');
  protected readonly envoiCapture = signal(false);
  protected readonly listes = LISTES;
  protected readonly textesEn = TEXTES_EN;
  protected readonly listesEn = LISTES_EN;
  protected readonly blocAnglais = BLOC_ANGLAIS;
  protected readonly aideAnglais = AIDE_ANGLAIS;
  protected readonly enregistre = ENREGISTRE;
  protected readonly titre = TITRE;
  protected readonly champ = CHAMP;
  protected readonly bouton = BOUTON;
  protected readonly boutonListe = BOUTON_LISTE;
  protected readonly danger = BOUTON_DANGER;

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.charger(id));
    });
  }

  private async charger(id: string) {
    // Projet qu'on vient de créer : déjà à jour, on garde le formulaire (et le focus) tel quel.
    if (String(this.projet()?.id) === id) return;
    this.statut.set('');
    if (id === 'nouveau') {
      this.afficher(null);
      return;
    }
    this.etat.set('chargement');
    try {
      // L'API n'a pas de GET par id : on prend le projet dans la liste complète.
      const projet = (await this.api.projets()).find((p) => String(p.id) === id);
      if (projet) this.afficher(projet);
      else this.etat.set('introuvable');
    } catch {
      this.etat.set('erreur');
    }
  }

  private afficher(projet: ProjetAdmin | null) {
    this.projet.set(projet);
    this.nomCharge.set(projet?.nom ?? '');
    this.f().reset(projet ? versModele(projet) : structuredClone(VIDE));
    this.etat.set('pret');
  }

  protected erreur(champ: FieldTree<unknown>, avecElements = false): string | null {
    return messageErreur(champ, avecElements);
  }

  protected async televerser(evenement: Event) {
    const entree = evenement.target as HTMLInputElement;
    const fichier = entree.files?.[0];
    if (!fichier) return;
    this.erreurCapture.set('');
    this.envoiCapture.set(true);
    try {
      const { id, src, largeur, hauteur } = await this.api.televerser(fichier, 'image');
      const captures = this.modele().captures;
      this.f.captures().value.set([...captures, { fichierId: id, alt: '', altEn: '', ordre: captures.length, src: src ?? '', largeur: largeur ?? 0, hauteur: hauteur ?? 0 }]);
      // Le texte alternatif est obligatoire : on y va directement.
      focaliserApresRendu(this.injector, () => this.hote.nativeElement, `#capture-alt-${captures.length}`);
    } catch (e) {
      this.erreurCapture.set((e instanceof HttpErrorResponse && e.error?.erreurs?.fichier) || "Le téléversement n'a pas abouti. Réessayez.");
    } finally {
      this.envoiCapture.set(false);
      // Permet de choisir à nouveau le même fichier (sinon aucun événement change).
      entree.value = '';
    }
  }

  protected ajouterExtrait() {
    const n = this.modele().extraits.length;
    this.f.extraits().value.update((extraits) => [...extraits, { titre: '', code: '', titreEn: '' }]);
    focaliserApresRendu(this.injector, () => this.hote.nativeElement, `#extrait-titre-${n}`);
  }

  protected retirerExtrait(i: number) {
    this.f.extraits().value.update((extraits) => extraits.filter((_, j) => j !== i));
    this.annonce.set(`Extrait ${i + 1} retiré (effectif à l'enregistrement).`);
  }

  protected bougerCapture(i: number, sens: -1 | 1) {
    const captures = this.modele().captures;
    const vers = i + sens;
    if (vers < 0 || vers >= captures.length) return;
    this.f.captures().value.set(deplacer(captures, i, vers));
    this.annonce.set(`Capture déplacée en position ${vers + 1} sur ${captures.length}.`);
    const action = sens < 0 ? 'monter' : 'descendre';
    focaliserApresRendu(this.injector, () => this.hote.nativeElement, `fieldset li:nth-child(${vers + 1}) [data-action="${action}"]`);
  }

  protected retirerCapture(i: number) {
    this.f.captures().value.update((captures) => captures.filter((_, j) => j !== i));
    this.annonce.set(`Capture ${i + 1} retirée (effectif à l'enregistrement).`);
    focaliserApresRendu(this.injector, () => this.hote.nativeElement, '#projet-capture');
  }

  protected async enregistrer(evenement: Event) {
    evenement.preventDefault();
    this.statut.set('');
    await submit(this.f, async () => {
      const projet = this.projet();
      try {
        const saisie = versSaisie(this.modele());
        const enregistre = projet ? await this.api.enregistrerProjet(projet.id, saisie) : await this.api.creerProjet(saisie);
        this.projet.set(enregistre);
        this.nomCharge.set(enregistre.nom);
        this.modele.set(versModele(enregistre));
        this.statut.set(ENREGISTRE);
        if (!projet) void this.router.navigate(['/admin/projets', enregistre.id], { replaceUrl: true });
        return undefined;
      } catch (e) {
        const { parChamp, general } = erreursApi(e, this.f);
        this.statut.set(general);
        return parChamp;
      }
    });
    focaliserApresRendu(this.injector, () => this.hote.nativeElement.querySelector('form') ?? undefined);
  }

  protected async supprimer(projet: ProjetAdmin) {
    if (!confirm(`Supprimer le projet « ${projet.nom} » ? Cette action est définitive.`)) return;
    this.statut.set('');
    try {
      await this.api.supprimerProjet(projet.id);
    } catch (e) {
      this.statut.set(erreursApi(e, this.f).general);
      return;
    }
    await this.router.navigateByUrl('/admin/projets');
  }
}
