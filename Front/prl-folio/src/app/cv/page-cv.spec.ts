import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import axe from 'axe-core';
import { API, DOMAINES, PARCOURS, PROFIL, PROJETS, servir } from '../api/fixtures.spec-utils';
import { LangueCourante } from '../i18n/langue';
import { PageCv } from './page-cv';

function creer(langue: 'fr' | 'en' = 'fr') {
  TestBed.configureTestingModule({
    imports: [PageCv],
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: LangueCourante, useValue: { actuelle: signal(langue), url: signal(langue === 'en' ? '/en/cv' : '/cv') } },
    ],
  });
  return TestBed.createComponent(PageCv);
}

describe('PageCv', () => {
  afterEach(() => TestBed.inject(Meta).removeTag('name="robots"'));

  it('profil, parcours par catégorie, compétences avec statut et projets, à partir des données du site', async () => {
    const racine = await servir(creer(), API);
    expect(racine.querySelector('h1')?.textContent?.trim()).toBe(PROFIL.nom);
    const titres = Array.from(racine.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(titres).toEqual(['Profil', 'Expériences', 'Formations', 'Formations complémentaires', 'Compétences', 'Projets']);
    expect(racine.textContent).toContain(PROFIL.accroche);
    expect(racine.textContent).toContain(PARCOURS[0].titre);
    expect(racine.textContent).toContain(PARCOURS[0].periode);
    expect(racine.textContent).toContain(DOMAINES[0].competences[0].texte);
    expect(racine.textContent).toContain('(en production)');
    for (const projet of PROJETS) expect(racine.textContent).toContain(projet.nom);
    // Projet en ligne : son adresse sans « https:// ».
    expect(racine.textContent).toContain('aga-plus.com');
  });

  it("ne montre aucun numéro de téléphone, et propose « Enregistrer en PDF » qui lance l'impression", async () => {
    const fixture = creer();
    const racine = await servir(fixture, API);
    expect(racine.textContent).not.toMatch(/\+?\d[\d\s.-]{7,}\d/);
    const impression = vi.spyOn(document.defaultView!, 'print').mockImplementation(() => undefined);
    Array.from(racine.querySelectorAll('button')).find((b) => b.textContent?.includes('Enregistrer en PDF'))!.click();
    expect(impression).toHaveBeenCalledTimes(1);
    impression.mockRestore();
  });

  it('page non indexée, et l\'en-tête / le pied du site sont masqués à l\'impression (boutons et liens de la page aussi)', async () => {
    const racine = await servir(creer(), API);
    expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toBe('noindex');
    expect(racine.querySelector('button')?.parentElement?.className).toContain('print:hidden');
  });

  it('version anglaise : ?lang=en, titres anglais', async () => {
    const reponses = Object.fromEntries(Object.entries(API).map(([url, corps]) => [url + '?lang=en', corps]));
    const racine = await servir(creer('en'), reponses);
    const titres = Array.from(racine.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(titres).toEqual(['Profile', 'Experience', 'Education', 'Additional training', 'Skills', 'Projects']);
    expect(racine.querySelector('a[href="/en"]')?.textContent?.trim()).toBe('Back to the site');
    expect(Array.from(racine.querySelectorAll('button')).some((b) => b.textContent?.includes('Save as PDF'))).toBe(true);
  });

  it('axe : aucune violation', async () => {
    const racine = await servir(creer(), API);
    document.body.appendChild(racine);
    const { violations } = await axe.run(racine);
    racine.remove();
    expect(violations.map((v) => v.id)).toEqual([]);
  }, 20_000);
});
