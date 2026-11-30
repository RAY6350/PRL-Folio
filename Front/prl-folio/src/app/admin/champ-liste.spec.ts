import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { ChampListe } from './champ-liste';

@Component({
  imports: [ChampListe],
  template: `
    <app-champ-liste id="stack" libelle="Stack" [(valeurs)]="stack" [erreur]="erreur()" />
    <app-champ-liste id="preuves" libelle="Preuves" [(valeurs)]="preuves" [choix]="['aga', 'lab', 'ce-site']" />
  `,
})
class Hote {
  readonly stack = signal(['Angular', 'Docker', 'nginx']);
  readonly preuves = signal(['lab']);
  readonly erreur = signal<string | null>(null);
}

describe('ChampListe', () => {
  async function creer() {
    const fixture = TestBed.createComponent(Hote);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    return { fixture, racine: fixture.nativeElement as HTMLElement, hote: fixture.componentInstance };
  }
  const bouton = (racine: HTMLElement, nom: string) => racine.querySelector<HTMLButtonElement>(`button[aria-label="${nom}"]`)!;

  it("ChampListe : monter un élément change l'ordre et garde le focus sur le bouton", async () => {
    const { fixture, racine, hote } = await creer();
    bouton(racine, 'Monter « Docker »').focus();
    bouton(racine, 'Monter « Docker »').click();
    await fixture.whenStable();
    expect(hote.stack()).toEqual(['Docker', 'Angular', 'nginx']);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Monter « Docker »');
    expect(racine.querySelector('[aria-live]')?.textContent).toContain('position 1 sur 3');

    // En tête de liste : bouton inactif (aria-disabled, le focus reste), aucun changement.
    expect(bouton(racine, 'Monter « Docker »').getAttribute('aria-disabled')).toBe('true');
    bouton(racine, 'Monter « Docker »').click();
    await fixture.whenStable();
    expect(hote.stack()).toEqual(['Docker', 'Angular', 'nginx']);

    bouton(racine, 'Descendre « Angular »').click();
    await fixture.whenStable();
    expect(hote.stack()).toEqual(['Docker', 'nginx', 'Angular']);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Descendre « Angular »');
    fixture.destroy();
  });

  it('ajouter (Entrée ou bouton), modifier et supprimer', async () => {
    const { fixture, racine, hote } = await creer();
    const ajout = racine.querySelector<HTMLInputElement>('#stack-ajout')!;
    ajout.value = '  PostgreSQL  ';
    ajout.dispatchEvent(new Event('input'));
    ajout.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await fixture.whenStable();
    expect(hote.stack()).toEqual(['Angular', 'Docker', 'nginx', 'PostgreSQL']);
    expect(ajout.value).toBe('');

    const premier = racine.querySelector<HTMLInputElement>('#stack-0')!;
    expect(premier.getAttribute('aria-label')).toBe('Stack, élément 1');
    premier.value = 'Angular 22';
    premier.dispatchEvent(new Event('change'));
    bouton(racine, 'Supprimer « Docker »').click();
    await fixture.whenStable();
    expect(hote.stack()).toEqual(['Angular 22', 'nginx', 'PostgreSQL']);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Supprimer « nginx »');
    fixture.destroy();
  });

  it('liste fermée : seules les valeurs restantes sont proposées', async () => {
    const { fixture, racine, hote } = await creer();
    const choix = racine.querySelector<HTMLSelectElement>('#preuves-ajout')!;
    expect(Array.from(choix.options).map((o) => o.value)).toEqual(['', 'aga', 'ce-site']);
    choix.value = 'aga';
    choix.dispatchEvent(new Event('change'));
    bouton(racine, 'Ajouter à Preuves').click();
    await fixture.whenStable();
    expect(hote.preuves()).toEqual(['lab', 'aga']);
    fixture.destroy();
  });

  it('erreur liée aux champs (aria-describedby) ; axe : aucune violation', async () => {
    const { fixture, racine, hote } = await creer();
    hote.erreur.set('Élément 2 : Champ obligatoire.');
    await fixture.whenStable();
    const ajout = racine.querySelector('#stack-ajout')!;
    expect(ajout.getAttribute('aria-invalid')).toBe('true');
    expect(racine.querySelector(`#${ajout.getAttribute('aria-describedby')}`)?.textContent).toContain('Champ obligatoire.');
    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);
    fixture.destroy();
  });
});
