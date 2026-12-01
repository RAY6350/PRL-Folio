import { HttpErrorResponse } from '@angular/common/http';
import { afterNextRender, Injector } from '@angular/core';
import { FieldTree, TreeValidationResult, ValidationError } from '@angular/forms/signals';

// Outils communs aux éditeurs d'administration (même apparence que le formulaire de contact public).
export const CHAMP = 'champ';
export const BOUTON = 'bouton bouton-primaire disabled:opacity-60';
export const BOUTON_SECONDAIRE = 'rounded border border-accent px-3 py-1.5 font-medium text-accent disabled:opacity-60';
export const BOUTON_DANGER = 'rounded border border-erreur px-3 py-1.5 font-medium text-erreur disabled:opacity-60';
/** Petits boutons de liste (Monter, Descendre, Supprimer) ; aria-disabled garde le focus en bout de liste. */
export const BOUTON_LISTE = 'rounded border border-trait px-2 py-1 text-sm aria-disabled:opacity-50';
export const TITRE = 'text-[1.953rem] font-semibold leading-tight tracking-tight';
export const ENREGISTRE = 'Modifications enregistrées.';
/** Bloc « Version anglaise » des éditeurs (pages /en du site). */
export const BLOC_ANGLAIS = 'space-y-4 rounded border border-dashed border-trait p-4';
export const AIDE_ANGLAIS = 'Affichée sur les pages /en du site. Un champ laissé vide y affiche le texte français.';

export const OBLIGATOIRE = { message: 'Champ obligatoire.' };
/** Même motif que l'API : aucun numéro de téléphone dans le profil public. */
const TELEPHONE = /\+?\d[\d\s.-]{7,}\d/;
export const pasDeTelephone = ({ value }: { value: () => string }) =>
  TELEPHONE.test(value())
    ? { kind: 'telephone', message: 'Le profil public ne doit pas contenir de numéro de téléphone.' }
    : undefined;
/** Listes de textes : l'API refuse un élément vide. */
export const sansElementVide = ({ value }: { value: () => string[] }) =>
  value().some((v) => !v.trim()) ? { kind: 'vide', message: 'Aucun élément ne peut être vide.' } : undefined;

/**
 * Message à afficher sous un champ (après un premier passage ou un envoi).
 * `avecElements` : inclut les erreurs des éléments d'une liste (« competences[1] » renvoyé par l'API).
 */
export function messageErreur(champ: FieldTree<unknown>, avecElements = false): string | null {
  const etat = champ();
  if (!etat.touched()) return null;
  const erreurs = avecElements ? etat.errorSummary() : etat.errors();
  return erreurs.length ? erreurs.map((e) => e.message ?? 'Valeur invalide.').join(' ') : null;
}

/**
 * Réponse d'erreur de l'API → erreurs rangées sous leurs champs (400/409 `{erreurs:{champ:msg}}`,
 * champs indexés « captures[0].alt » compris), et message général pour le reste.
 */
export function erreursApi(e: unknown, racine: FieldTree<unknown>): { parChamp: TreeValidationResult; general: string } {
  const status = e instanceof HttpErrorResponse ? e.status : 0;
  const erreurs: Record<string, string> = (e instanceof HttpErrorResponse && e.error?.erreurs) || {};
  const parChamp: ValidationError.WithFieldTree[] = [];
  const autres: string[] = [];
  for (const [cle, message] of Object.entries(erreurs)) {
    const segments = cle.match(/[^.[\]]+/g) ?? [];
    let champ: unknown = racine;
    for (const s of segments) champ = (champ as Record<string, unknown> | undefined)?.[s];
    const dernier = segments.at(-1) ?? '';
    const texte = /^\d+$/.test(dernier) ? `Élément ${Number(dernier) + 1} : ${message}` : message;
    if (typeof champ === 'function') parChamp.push({ fieldTree: champ as FieldTree<unknown>, kind: 'serveur', message: texte });
    else autres.push(texte);
  }
  const general = autres.length
    ? autres.join(' ')
    : parChamp.length
      ? ''
      : status === 401
        ? 'Session expirée : reconnectez-vous.'
        : status === 404
          ? "Cet élément n'existe plus. Rechargez la page."
          : "L'enregistrement n'a pas abouti. Réessayez.";
  return { parChamp, general };
}

/** Après le rendu : focus sur le premier champ en erreur du formulaire, ou sur l'élément donné. */
export function focaliserApresRendu(injector: Injector, racine: () => HTMLElement | undefined, selecteur = '[aria-invalid="true"]') {
  afterNextRender(() => racine()?.querySelector<HTMLElement>(selecteur)?.focus(), { injector });
}

/** Copie de la liste avec l'élément `de` déplacé à la position `vers`. */
export function deplacer<T>(liste: readonly T[], de: number, vers: number): T[] {
  const copie = [...liste];
  copie.splice(vers, 0, ...copie.splice(de, 1));
  return copie;
}
