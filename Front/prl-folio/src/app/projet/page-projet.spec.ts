import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { PROJETS, trouverProjet } from '../data/projets';
import { PageProjet } from './page-projet';

describe('PageProjet', () => {
  async function rendre(slug: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({ imports: [PageProjet], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(PageProjet);
    fixture.componentRef.setInput('slug', slug);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const section = (racine: HTMLElement, titre: string) =>
    Array.from(racine.querySelectorAll('section')).find((s) => s.querySelector('h2')?.textContent?.trim() === titre);

  it('affiche le projet AGA avec son lien en ligne', async () => {
    const racine = await rendre('aga');
    expect(racine.querySelector('h1')?.textContent?.trim()).toBe('AGA');
    expect(racine.querySelector('a[href="https://aga-plus.com"]')).not.toBeNull();
    expect(section(racine, 'Déploiement et exploitation')?.querySelectorAll('li').length).toBeGreaterThan(0);
    expect(TestBed.inject(Title).getTitle()).toBe('AGA — Pepe Raymond Lamah');
  });

  it('a un fil d\'Ariane Accueil → Projets → projet courant', async () => {
    const racine = await rendre('aga');
    const fil = racine.querySelector('nav[aria-label="Fil d\'Ariane"]')!;
    expect(fil.querySelector('a[href="/"]')?.textContent?.trim()).toBe('Accueil');
    expect(fil.querySelector('a[href="/#projets"]')?.textContent?.trim()).toBe('Projets');
    expect(fil.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('AGA');
  });

  it('Gestion RH : pas de lien en ligne, mention « application interne »', async () => {
    const racine = await rendre('gestion-rh');
    expect(racine.querySelector('a[href^="http"]')).toBeNull();
    expect(racine.textContent).toMatch(/application interne/i);
    expect(racine.textContent).not.toContain('Voir le site');
  });

  it('Gestion RH sans capture : n\'annonce aucune capture', async () => {
    const racine = await rendre('gestion-rh');
    expect(racine.querySelector('img')).toBeNull();
    expect(racine.textContent).toContain('Application interne, non publiée.');
    expect(racine.textContent).not.toMatch(/captures?/i);
  });

  it('application interne avec captures : précise qu\'elles utilisent des données fictives', async () => {
    const rh = trouverProjet('gestion-rh')!;
    const avant = rh.captures;
    rh.captures = [{ src: '/images/projets/gestion-rh/1.webp', alt: 'Tableau de bord', largeur: 1440, hauteur: 900 }];
    try {
      const racine = await rendre('gestion-rh');
      expect(racine.textContent).toContain('Application interne, non publiée : captures réalisées avec des données fictives.');
    } finally {
      rh.captures = avant;
    }
  });

  it('un lab sans exploitation n\'affiche pas la section « Déploiement et exploitation »', async () => {
    const racine = await rendre('lab-active-directory');
    expect(section(racine, 'Déploiement et exploitation')).toBeUndefined();
    expect(section(racine, 'Contexte')).toBeDefined();
  });

  it('AGA affiche son schéma « Architecture de déploiement » accessible', async () => {
    const racine = await rendre('aga');
    const svg = section(racine, 'Architecture de déploiement')?.querySelector('svg[role="img"]');
    expect(svg).toBeTruthy();
    expect(svg?.querySelector('title')?.textContent).toContain('agaplus-prod');
    expect(svg?.textContent).toContain('rclone');
  });

  it("Gestion RH et les labs n'ont ni schéma de déploiement ni section d'exploitation", async () => {
    for (const slug of ['gestion-rh', 'lab-active-directory']) {
      TestBed.resetTestingModule();
      const racine = await rendre(slug);
      expect(section(racine, 'Architecture de déploiement')).toBeUndefined();
      expect(section(racine, 'Déploiement et exploitation')).toBeUndefined();
      expect(racine.querySelector('svg')).toBeNull();
    }
  });

  it('la description de la page reprend le résumé du projet', async () => {
    await rendre('ansg');
    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toBe(trouverProjet('ansg')!.resume);
  });

  it("slug inconnu : la page n'est pas indexée, et le redevient en quittant l'erreur", async () => {
    TestBed.configureTestingModule({ imports: [PageProjet], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(PageProjet);
    const meta = TestBed.inject(Meta);
    fixture.componentRef.setInput('slug', 'nimporte-quoi');
    await fixture.whenStable();
    expect(meta.getTag('name="robots"')?.content).toBe('noindex');
    fixture.componentRef.setInput('slug', 'aga');
    await fixture.whenStable();
    expect(meta.getTag('name="robots"')).toBeNull();
  });

  it('slug inconnu : message « Page introuvable » et lien vers l\'accueil', async () => {
    const racine = await rendre('nimporte-quoi');
    expect(racine.textContent).toContain('Page introuvable');
    expect(racine.querySelector('a[href="/"]')).not.toBeNull();
    expect(TestBed.inject(Title).getTitle()).toBe('Page introuvable — Pepe Raymond Lamah');
  });

  it('chaque capture a un texte alternatif', async () => {
    for (const projet of PROJETS.filter((p) => p.captures.length > 0)) {
      TestBed.resetTestingModule();
      const imgs = (await rendre(projet.slug)).querySelectorAll('img');
      expect(imgs.length).toBe(projet.captures.length);
      imgs.forEach((img) => expect(img.getAttribute('alt')?.trim()).toBeTruthy());
    }
  });
});
