import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import axe from 'axe-core';
import { Stats } from '../api/admin';
import { FichiersAdmin } from './fichiers-admin';

const STATS: Stats = {
  vuesParJour: [],
  vuesParPage: [],
  cvParJour: [
    { date: '2026-11-28', total: 2 },
    { date: '2026-11-30', total: 3 },
  ],
  messagesNonLus: 0,
  sources: [],
  appareils: [],
  visiteursParJour: [], actions: [], visites: [],
};

describe('FichiersAdmin', () => {
  let fixture: ComponentFixture<FichiersAdmin>;
  let racine: HTMLElement;
  let http: HttpTestingController;
  const stable = async () => {
    await new Promise((fin) => setTimeout(fin));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FichiersAdmin);
    racine = fixture.nativeElement;
    document.body.appendChild(racine);
    fixture.detectChanges();
    await new Promise((fin) => setTimeout(fin));
    http.expectOne('/api/admin/stats?jours=30').flush(STATS);
    // Pas encore de CV anglais : le profil anglais renvoie le CV français.
    http.expectOne('/api/public/profil?lang=en').flush({ cvLangue: 'fr' });
    await stable();
  });
  afterEach(() => fixture.destroy());

  const entree = () => racine.querySelector<HTMLInputElement>('#fichier-cv')!;
  const choisir = (fichier: File) => {
    Object.defineProperty(entree(), 'files', { value: [fichier], configurable: true });
    entree().dispatchEvent(new Event('change'));
  };
  const statut = () => racine.querySelector('[aria-live]')!.textContent!.trim();

  it('CV actuel, téléchargements sur 30 jours, lien vers le Profil pour la photo', () => {
    expect(racine.querySelector('a[href="/api/cv"]')?.textContent?.trim()).toBe('Voir le CV actuel (compte un téléchargement)');
    expect(racine.textContent).toContain('Téléchargements des CV sur 30 jours : 5');
    expect(racine.querySelector('a[href="/admin/profil"]')).toBeTruthy();
  });

  it('remplacer le CV : refuse un fichier non PDF avant envoi', async () => {
    choisir(new File(['x'], 'cv.png', { type: 'image/png' }));
    await stable();
    choisir(new File(['x'], 'cv.txt', { type: 'application/pdf' }));
    await stable();
    http.expectNone('/api/admin/fichiers');
    expect(statut()).toBe('Choisissez un fichier PDF.');
    expect(entree().getAttribute('aria-invalid')).toBe('true');
  });

  it('type MIME vide mais extension .pdf → accepté (le serveur vérifie les premiers octets)', () => {
    choisir(new File(['%PDF'], 'cv.pdf'));
    expect((http.expectOne('/api/admin/fichiers').request.body as FormData).get('usage')).toBe('cv');
  });

  it('remplacer le CV : téléversement (usage=cv) puis PUT /api/admin/cv ; axe', async () => {
    const fichier = new File(['%PDF'], 'CV.PDF', { type: 'application/pdf' });
    choisir(fichier);
    const envoi = http.expectOne({ method: 'POST', url: '/api/admin/fichiers' });
    expect((envoi.request.body as FormData).get('usage')).toBe('cv');
    expect((envoi.request.body as FormData).get('fichier')).toBe(fichier);
    envoi.flush({ id: 'nouveau-cv', src: null, largeur: null, hauteur: null }, { status: 201, statusText: 'Created' });
    await stable();
    const remplacement = http.expectOne({ method: 'PUT', url: '/api/admin/cv' });
    expect(remplacement.request.body).toEqual({ fichierId: 'nouveau-cv' });
    remplacement.flush(null, { status: 204, statusText: 'No Content' });
    await stable();
    expect(statut()).toBe('CV remplacé.');

    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);
  });

  it('fichier refusé (413) → message de l’API, champ vidé ; axe avec l’erreur affichée', async () => {
    const vider = vi.spyOn(entree(), 'value', 'set');
    choisir(new File(['x'], 'gros.pdf', { type: 'application/pdf' }));
    http.expectOne('/api/admin/fichiers').flush({ erreurs: { fichier: 'Le fichier dépasse 5 Mo.' } }, { status: 413, statusText: 'Too Large' });
    await stable();
    http.expectNone('/api/admin/cv');
    expect(statut()).toBe('Le fichier dépasse 5 Mo.');
    expect(vider).toHaveBeenCalledWith('');
    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);
  });
});
