import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import axe from 'axe-core';
import { Stats } from '../api/admin';
import { CadreAdmin } from './cadre-admin';
import { TableauDeBord } from './tableau-de-bord';

const STATS: Stats = {
  // Les jours sans vue sont absents : le tableau de bord les complète par 0.
  vuesParJour: [
    { date: '2026-11-01', total: 2 },
    { date: '2026-11-29', total: 5 },
    { date: '2026-11-30', total: 4 },
  ],
  vuesParPage: [
    { chemin: '/', total: 8 },
    { chemin: '/projets/aga', total: 3 },
  ],
  cvParJour: [{ date: '2026-11-30', total: 1 }],
  messagesNonLus: 2,
  sources: [
    { valeur: 'ref:linkedin', total: 6 },
    { valeur: 'google.com', total: 3 },
    { valeur: 'direct', total: 2 },
  ],
  appareils: [
    { valeur: 'mobile', total: 8 },
    { valeur: 'ordinateur', total: 3 },
  ],
  visiteursParJour: [
    { date: '2026-11-29', total: 3 },
    { date: '2026-11-30', total: 2 },
  ],
  actions: [{ valeur: 'courriel', total: 4 }],
  visites: [
    { debut: '2026-11-30T14:32:00Z', source: 'ref:orange', appareil: 'mobile', ville: 'Conakry, Guinée', reseau: 'Orange Guinée', pages: ['/', '/projets/aga', '/cv/devops'], actions: ['cv', 'courriel'] },
    { debut: '2026-11-29T09:10:00Z', source: 'direct', appareil: 'ordinateur', ville: null, reseau: null, pages: ['/'], actions: [] },
  ],
};

function configurer() {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  return TestBed.inject(HttpTestingController);
}

describe('TableauDeBord', () => {
  let fixture: ComponentFixture<TableauDeBord>;
  let racine: HTMLElement;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-30T10:00:00Z'));
    const http = configurer();
    fixture = TestBed.createComponent(TableauDeBord);
    racine = fixture.nativeElement;
    fixture.detectChanges();
    await new Promise((fin) => setTimeout(fin));
    http.expectOne('/api/admin/stats?jours=30').flush(STATS);
    await new Promise((fin) => setTimeout(fin));
    await fixture.whenStable();
  });
  afterEach(() => vi.useRealTimers());

  const total = (libelle: string) =>
    Array.from(racine.querySelectorAll('dt'))
      .find((dt) => dt.textContent?.includes(libelle))
      ?.nextElementSibling?.textContent?.trim();

  it('tableau de bord : totaux affichés et tableau de données présent', () => {
    expect(total('Vues')).toBe('11');
    expect(total('Téléchargements du CV')).toBe('1');
    expect(total('Messages non lus')).toContain('2');
    expect(racine.querySelector('a[href="/admin/messages"]')).not.toBeNull();

    const tableau = Array.from(racine.querySelectorAll('table')).find((t) => t.caption?.textContent?.includes('par jour'))!;
    const lignes = Array.from(tableau.querySelectorAll('tbody tr'));
    expect(lignes.length).toBe(30);
    const cellules = (i: number) => Array.from(lignes[i].querySelectorAll('th, td')).map((c) => c.textContent?.trim());
    // 1er au 30 novembre : le 2 sans vue vaut 0, le 30 compte 4 vues et 1 CV.
    expect(cellules(0).slice(1)).toEqual(['2', '0']);
    expect(cellules(1).slice(1)).toEqual(['0', '0']);
    expect(cellules(29).slice(1)).toEqual(['4', '1']);
  });

  it('crée le lien de suivi d’un recruteur et montre la ville et le réseau', async () => {
    const champ = racine.querySelector<HTMLInputElement>('#nom-lien')!;
    champ.value = 'M. Diallo — Société Générale';
    champ.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(racine.querySelector('code')?.textContent).toBe(`${location.origin}/?ref=m-diallo-societe-generale`);
    expect(racine.textContent).toContain('Orange Guinée');
    expect(racine.textContent).toContain('Conakry, Guinée');
  });

  it('graphique SVG accessible : role img, titre et description', () => {
    const svg = racine.querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.querySelector('title')?.textContent).toBeTruthy();
    expect(svg.querySelector('desc')?.textContent).toContain('11');
    expect(svg.querySelectorAll('rect').length).toBe(30);
  });

  it('vues par page, de la plus vue à la moins vue', () => {
    const pages = Array.from(racine.querySelectorAll('table')).find((t) => t.caption?.textContent?.includes('par page'))!;
    expect(Array.from(pages.querySelectorAll('tbody th')).map((c) => c.textContent?.trim())).toEqual(['/', '/projets/aga']);
  });

  it('visiteurs différents, provenance (lien de suivi, site, direct) et appareils', () => {
    expect(total('Visiteurs différents')).toContain('5');
    const tableau = (mot: string) =>
      Array.from(racine.querySelectorAll('table')).find((t) => t.caption?.textContent?.includes(mot))!;
    const lignes = (t: HTMLTableElement) =>
      Array.from(t.querySelectorAll('tbody tr')).map((tr) => Array.from(tr.children).map((c) => c.textContent?.trim()));
    expect(lignes(tableau('provenance'))).toEqual([
      ['Lien de suivi ?ref=linkedin', '6'],
      ['google.com', '3'],
      ['Direct (adresse tapée, favori, application)', '2'],
    ]);
    expect(lignes(tableau('appareil'))).toEqual([['Mobile', '8'], ['Ordinateur', '3']]);
  });

  it('dernières visites : provenance, appareil, pages dans l’ordre et gestes, en clair', () => {
    const tableau = Array.from(racine.querySelectorAll('table')).find((t) => t.caption?.textContent?.includes('dernières visites'))!;
    const lignes = Array.from(tableau.querySelectorAll('tbody tr')).map((tr) => Array.from(tr.querySelectorAll('td')).map((c) => c.textContent?.trim()));
    expect(lignes).toEqual([
      ['orange', 'Conakry, Guinée', 'Orange Guinée', 'Mobile', 'Accueil → aga → CV DevOps', 'a téléchargé ton CV, a cliqué sur ton e-mail'],
      ['Direct', '—', '—', 'Ordinateur', 'Accueil', '—'],
    ]);
  });

  it('signes d’intérêt : les cinq gestes, à 0 quand personne ne les a faits', () => {
    const tableau = Array.from(racine.querySelectorAll('table')).find((t) => t.caption?.textContent?.includes('intérêt'))!;
    expect(Array.from(tableau.querySelectorAll('tbody td')).map((c) => c.textContent?.trim())).toEqual(['0', '4', '0', '0', '0']);
  });

  it('réglages : ce navigateur exclu à la demande, remise à zéro seulement après confirmation', async () => {
    const case_ = racine.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    case_.click();
    expect(localStorage.getItem('prl-moi')).toBe(case_.checked ? '1' : '0');
    localStorage.clear();

    const bouton = Array.from(racine.querySelectorAll('button')).find((b) => b.textContent?.includes('zéro'))!;
    const http = TestBed.inject(HttpTestingController);
    const confirmer = vi.fn(() => false);
    vi.stubGlobal('confirm', confirmer);
    bouton.click();
    http.expectNone({ method: 'DELETE', url: '/api/admin/stats' });
    confirmer.mockReturnValue(true);
    bouton.click();
    http.expectOne({ method: 'DELETE', url: '/api/admin/stats' }).flush(null, { status: 204, statusText: 'No Content' });
    vi.unstubAllGlobals();
  });

  it('axe : aucune violation', async () => {
    racine.querySelector('details')!.open = true;
    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);
    // axe sur 30 lignes de tableau + le graphique : plus de 5 s quand la machine est chargée.
  }, 20_000);
});

describe('CadreAdmin', () => {
  it('pages admin en noindex, navigation et déconnexion', async () => {
    const http = configurer();
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(CadreAdmin);
    await fixture.whenStable();
    const racine: HTMLElement = fixture.nativeElement;
    const meta = TestBed.inject(Meta);
    expect(meta.getTag('name="robots"')?.content).toBe('noindex');

    const nav = racine.querySelector('nav[aria-label="Administration"]')!;
    const liens = Array.from(nav.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(liens).toEqual(['/admin', '/admin/profil', '/admin/domaines', '/admin/projets', '/admin/parcours', '/admin/messages', '/admin/fichiers']);
    expect(racine.querySelector('a[href="/"]')?.textContent).toContain('Voir le site');

    Array.from(racine.querySelectorAll('button')).find((b) => b.textContent?.includes('Se déconnecter'))!.click();
    http.expectOne({ method: 'POST', url: '/api/admin/deconnexion' }).flush(null, { status: 204, statusText: 'No Content' });
    await new Promise((fin) => setTimeout(fin));
    expect(naviguer).toHaveBeenCalledWith('/admin/connexion');

    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);

    fixture.destroy();
    expect(meta.getTag('name="robots"')).toBeNull();
  });
});
