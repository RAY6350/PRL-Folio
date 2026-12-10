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
    // Colonne principale, puis colonne latérale (contact, compétences, langues) : même structure que le CV PDF.
    expect(titres).toEqual(['Expériences', 'Formations', 'Formations complémentaires', 'Projets', 'Contact', 'Compétences', 'Langues']);
    expect(racine.textContent).toContain('Français');
    expect(racine.textContent).toContain('technique');
    // Le résumé dépend de la version du CV (ici Réseaux, par défaut).
    expect(racine.textContent).toContain('cœur MikroTik RouterOS v7');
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
    expect(titres).toEqual(['Experience', 'Education', 'Additional training', 'Projects', 'Contact', 'Skills', 'Languages']);
    expect(racine.querySelector('a[href="/en"]')?.textContent?.trim()).toBe('Back to the site');
    expect(Array.from(racine.querySelectorAll('button')).some((b) => b.textContent?.includes('Save as PDF'))).toBe(true);
  });

  const ordreDomaines = (racine: HTMLElement) => Array.from(racine.querySelectorAll('aside h3')).map((h) => h.textContent?.trim());
  const ordreProjets = (racine: HTMLElement) =>
    Array.from(racine.querySelectorAll('#cv-projets ~ ul > li > p .font-semibold')).map((s) => s.textContent?.trim());

  it('deux orientations du même contenu : CV Réseaux (par défaut) et CV DevOps — ordre, titre et résumé', async () => {
    const reseau = await servir(creer(), API);
    expect(ordreDomaines(reseau)).toEqual(['Réseau & Télécom', 'Supervision & Observabilité', 'Systèmes', 'DevOps & Web']);
    expect(ordreProjets(reseau)[0]).toBe('Lab Active Directory');
    expect(reseau.querySelector('#cv-titre')?.textContent?.trim()).toBe('Administrateur Systèmes et Réseaux');
    expect(reseau.querySelector('#cv-resume')?.textContent).toContain('MikroTik RouterOS v7');
    TestBed.resetTestingModule();

    const fixture = creer();
    fixture.componentRef.setInput('orientation', 'devops');
    const devops = await servir(fixture, API);
    expect(ordreDomaines(devops)).toEqual(['DevOps & Web', 'Systèmes', 'Supervision & Observabilité', 'Réseau & Télécom']);
    expect(ordreProjets(devops)[0]).toBe('AGA');
    expect(devops.querySelector('#cv-titre')?.textContent?.trim()).toBe(PROFIL.titre);
    expect(devops.querySelector('#cv-resume')?.textContent).toContain('Docker Compose');
    // Rien n'est retiré : les mêmes compétences et les mêmes projets dans les deux versions.
    expect(ordreDomaines(devops).sort()).toEqual(ordreDomaines(reseau).sort());
    expect(ordreProjets(devops).sort()).toEqual(ordreProjets(reseau).sort());
    // Sélecteur de version : la version affichée est signalée.
    expect(devops.querySelector('nav a[aria-current="page"]')?.textContent?.trim()).toBe('CV DevOps');
    expect(devops.querySelector('nav a[href="/cv"]')).not.toBeNull();
  });

  it('axe : aucune violation', async () => {
    const racine = await servir(creer(), API);
    document.body.appendChild(racine);
    const { violations } = await axe.run(racine);
    racine.remove();
    expect(violations.map((v) => v.id)).toEqual([]);
  }, 20_000);
});
