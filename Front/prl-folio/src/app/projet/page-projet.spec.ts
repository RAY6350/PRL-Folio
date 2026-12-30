import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { REQUEST, RESPONSE_INIT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { API, ErreurApi, ID_CAPTURE_AGA, PROJETS, servir } from '../api/fixtures.spec-utils';
import { PageProjet } from './page-projet';

describe('PageProjet', () => {
  function creer(slug: string, providers: unknown[] = []) {
    TestBed.configureTestingModule({
      imports: [PageProjet],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), ...(providers as never[])],
    });
    const fixture = TestBed.createComponent(PageProjet);
    fixture.componentRef.setInput('slug', slug);
    return fixture;
  }
  const rendre = (slug: string, reponses = API) => servir(creer(slug), reponses);

  const section = (racine: HTMLElement, titre: string) =>
    Array.from(racine.querySelectorAll('section')).find((s) => s.querySelector('h2')?.textContent?.trim() === titre);

  afterEach(() => {
    const meta = TestBed.inject(Meta);
    ['property="og:image"', 'property="og:title"', 'property="og:description"'].forEach((t) => meta.removeTag(t));
  });

  it('affiche le projet AGA reçu de /api/public/projets/aga, avec son lien en ligne', async () => {
    const racine = await rendre('aga');
    expect(racine.querySelector('h1')?.textContent?.trim()).toBe('AGA');
    expect(racine.querySelector('a[href="https://aga-plus.com"]')).not.toBeNull();
    expect(section(racine, 'Déploiement et exploitation')?.querySelectorAll('li').length).toBeGreaterThan(0);
    expect(racine.querySelector('img')?.getAttribute('src')).toBe(`/api/fichiers/${ID_CAPTURE_AGA}`);
    expect(TestBed.inject(Title).getTitle()).toBe('AGA — Pepe Raymond Lamah');
  });

  it("AGA : problème traité et fonctionnalités principales ; pas d'extraits", async () => {
    const racine = await rendre('aga');
    expect(section(racine, 'Problème traité')?.textContent).toContain('Une auto-école');
    expect(section(racine, 'Fonctionnalités principales')?.querySelectorAll('li').length).toBe(2);
    expect(section(racine, 'Extraits de configuration')).toBeUndefined();
  });

  it('lab : extraits de configuration en blocs de code atteignables au clavier', async () => {
    const racine = await rendre('lab-active-directory');
    const extraits = section(racine, 'Extraits de configuration')!;
    expect(extraits.querySelector('figcaption')?.textContent?.trim()).toBe("Création d'une unité d'organisation");
    const bloc = extraits.querySelector('pre')!;
    expect(bloc.getAttribute('tabindex')).toBe('0');
    expect(bloc.textContent).toBe('New-ADOrganizationalUnit -Name "Utilisateurs"');
    expect(section(racine, 'Problème traité')).toBeUndefined();
  });

  it('a un fil d\'Ariane Accueil → Projets → projet courant', async () => {
    const racine = await rendre('aga');
    const fil = racine.querySelector('nav[aria-label="Fil d\'Ariane"]')!;
    expect(fil.querySelector('a[href="/"]')?.textContent?.trim()).toBe('Accueil');
    expect(fil.querySelector('a[href="/#projets"]')?.textContent?.trim()).toBe('Projets');
    expect(fil.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('AGA');
  });

  it('Gestion RH sans capture : pas de lien en ligne, « Application interne, non publiée. »', async () => {
    const racine = await rendre('gestion-rh');
    expect(racine.querySelector('a[href^="http"]')).toBeNull();
    expect(racine.querySelector('img')).toBeNull();
    expect(racine.textContent).toContain('Application interne, non publiée.');
    expect(racine.textContent).not.toMatch(/captures?/i);
    expect(racine.textContent).not.toContain('Voir le site');
  });

  it('en ligne mais sans lien (ce portfolio) : jamais présenté comme une application interne', async () => {
    const rh = PROJETS.find((p) => p.slug === 'gestion-rh')!;
    const racine = await rendre('gestion-rh', { ...API, '/api/public/projets/gestion-rh': { ...rh, statut: 'en-ligne' } });
    expect(racine.textContent).not.toContain('non publiée');
  });

  it('application interne avec captures : précise qu\'elles utilisent des données fictives', async () => {
    const rh = PROJETS.find((p) => p.slug === 'gestion-rh')!;
    const avecCapture = { ...rh, captures: [{ src: '/api/fichiers/x', alt: 'Tableau de bord', largeur: 1440, hauteur: 900 }] };
    const racine = await rendre('gestion-rh', { '/api/public/projets/gestion-rh': avecCapture });
    expect(racine.textContent).toContain('Application interne, non publiée : captures réalisées avec des données fictives.');
  });

  it('un lab sans exploitation n\'affiche ni exploitation ni architecture, mais son schéma de principe', async () => {
    const racine = await rendre('lab-active-directory');
    expect(section(racine, 'Déploiement et exploitation')).toBeUndefined();
    expect(section(racine, 'Architecture de déploiement')).toBeUndefined();
    expect(section(racine, 'Environnement')).toBeDefined();
    expect(section(racine, 'Mis en place')).toBeDefined();
    expect(racine.textContent).toContain('Laboratoire technique');
    expect(section(racine, 'Schéma de principe')?.querySelector('svg[role="img"]')).toBeTruthy();
  });

  it('AGA affiche son schéma « Architecture de déploiement » accessible', async () => {
    const racine = await rendre('aga');
    const svg = section(racine, 'Architecture de déploiement')?.querySelector('svg[role="img"]');
    expect(svg).toBeTruthy();
    expect(svg?.querySelector('title')?.textContent).toContain('agaplus-prod');
    expect(svg?.textContent).toContain('rclone');
  });

  it('description et og:* reprennent le projet ; pas d\'og:image dans le navigateur', async () => {
    await rendre('ansg');
    const meta = TestBed.inject(Meta);
    const resume = PROJETS.find((p) => p.slug === 'ansg')!.resume;
    expect(meta.getTag('name="description"')?.content).toBe(resume);
    expect(meta.getTag('property="og:title"')?.content).toBe('MyANSG — Pepe Raymond Lamah');
    expect(meta.getTag('property="og:description"')?.content).toBe(resume);
    expect(meta.getTag('property="og:image"')).toBeNull();
  });

  // L'URL de REQUEST porte déjà le protocole (x-forwarded-proto de confiance) et l'hôte vérifié : Angular les y a mis.
  it('page projet AGA : og:image absolue https://exemple.test/api/fichiers/<id> quand la requête vient de exemple.test', async () => {
    const requete = new Request('https://exemple.test/projets/aga');
    await servir(creer('aga', [{ provide: REQUEST, useValue: requete }]));
    expect(TestBed.inject(Meta).getTag('property="og:image"')?.content).toBe(`https://exemple.test/api/fichiers/${ID_CAPTURE_AGA}`);
  });

  it('projet sans capture : l\'image de partage du site (aperçu LinkedIn soigné), absolue côté serveur', async () => {
    const requete = new Request('https://exemple.test/projets/ansg');
    await servir(creer('ansg', [{ provide: REQUEST, useValue: requete }]));
    expect(TestBed.inject(Meta).getTag('property="og:image"')?.content).toBe('https://exemple.test/partage.jpg');
  });

  it('suite de la visite : invitation à écrire, projet précédent et suivant dans l\'ordre du site', async () => {
    const racine = await rendre('ansg');
    const suite = racine.querySelector('aside')!;
    expect(suite.querySelector('a[href="/#contact"]')?.textContent?.trim()).toBe('Me contacter');
    const [precedent, suivant] = Array.from(suite.querySelectorAll('nav a')).map((a) => a.textContent?.replace(/\s+/g, ' ').trim());
    // Ordre de l'API de test : AGA, Lab AD, MyANSG, Gestion RH.
    expect(precedent).toContain('Lab Active Directory');
    expect(suivant).toContain('Gestion RH');
    expect(suite.querySelector('nav a[href="/projets/gestion-rh"]')).not.toBeNull();
  });

  it('premier projet : pas de « précédent », seulement le suivant', async () => {
    const racine = await rendre('aga');
    const liens = Array.from(racine.querySelectorAll('aside nav a'));
    expect(liens.length).toBe(1);
    expect(liens[0].textContent).toContain('Projet suivant');
  });

  it('slug inconnu → contenu Introuvable et statut 404', async () => {
    const reponse: ResponseInit = {};
    const racine = await servir(creer('nimporte-quoi', [{ provide: RESPONSE_INIT, useValue: reponse }]));
    expect(racine.textContent).toContain('Page introuvable');
    expect(racine.querySelector('a[href="/"]')).not.toBeNull();
    expect(TestBed.inject(Title).getTitle()).toBe('Page introuvable — Pepe Raymond Lamah');
    expect(reponse.status).toBe(404);
  });

  it('API en erreur 500 → Indisponible et statut 503', async () => {
    const reponse: ResponseInit = {};
    const racine = await servir(creer('aga', [{ provide: RESPONSE_INIT, useValue: reponse }]), {
      '/api/public/projets/aga': new ErreurApi(500),
    });
    expect(racine.textContent).toContain('Le site est momentanément indisponible. Réessayez dans quelques minutes.');
    expect(racine.textContent).not.toContain('Page introuvable');
    expect(reponse.status).toBe(503);
  });

  it('pendant le chargement : rien, ni projet ni erreur', () => {
    const fixture = creer('aga');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('');
  });

  it("slug inconnu : la page n'est pas indexée, et le redevient en quittant l'erreur", async () => {
    const fixture = creer('nimporte-quoi');
    const meta = TestBed.inject(Meta);
    await servir(fixture);
    expect(meta.getTag('name="robots"')?.content).toBe('noindex');
    fixture.componentRef.setInput('slug', 'aga');
    await servir(fixture);
    expect(meta.getTag('name="robots"')).toBeNull();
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
