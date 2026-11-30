import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import axe from 'axe-core';
import { PROJETS_ADMIN } from '../api/fixtures.spec-utils';
import { ProjetsAdmin } from './projets-admin';

describe('ProjetsAdmin', () => {
  let fixture: ComponentFixture<ProjetsAdmin>;
  let racine: HTMLElement;
  let http: HttpTestingController;
  const stable = async () => {
    await new Promise((fin) => setTimeout(fin));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProjetsAdmin);
    racine = fixture.nativeElement;
    document.body.appendChild(racine);
    fixture.detectChanges();
    await new Promise((fin) => setTimeout(fin));
    http.expectOne('/api/admin/projets').flush(PROJETS_ADMIN);
    await stable();
  });
  afterEach(() => fixture.destroy());

  const noms = () => Array.from(racine.querySelectorAll('li a')).map((a) => a.textContent?.trim());
  const caseDe = (nom: string) =>
    Array.from(racine.querySelectorAll<HTMLLabelElement>('label')).find((l) => l.textContent?.includes(`« ${nom} »`))!.querySelector('input')!;

  it('liste par ordre, lien d’édition et « Nouveau projet »', () => {
    expect(noms()).toEqual(['AGA', 'Lab réseau']);
    expect(racine.querySelector('a[href="/admin/projets/1"]')?.textContent?.trim()).toBe('AGA');
    expect(racine.querySelector('a[href="/admin/projets/nouveau"]')?.textContent?.trim()).toBe('Nouveau projet');
  });

  it('projets : décocher « Publié » → PUT avec publie=false', async () => {
    const publie = caseDe('AGA');
    expect(publie.checked).toBe(true);
    publie.click();
    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/projets/1' });
    expect(requete.request.body.publie).toBe(false);
    expect(requete.request.body.slug).toBe('aga');
    expect(requete.request.body.captures).toEqual([{ fichierId: 'cap-1', alt: 'Accueil AGA', ordre: 0 }]);
    expect(requete.request.body.id).toBeUndefined();
    requete.flush({ ...PROJETS_ADMIN[0], publie: false });
    await stable();
    expect(caseDe('AGA').checked).toBe(false);
    expect(racine.querySelector('[aria-live]')?.textContent).toContain('« AGA » est retiré du site.');
  });

  it('échec de publication → case rétablie, message', async () => {
    caseDe('AGA').click();
    http.expectOne('/api/admin/projets/1').flush(null, { status: 500, statusText: 'Erreur' });
    await stable();
    expect(caseDe('AGA').checked).toBe(true);
    expect(racine.querySelector('[aria-live]')?.textContent).toContain("n'a pas changé");
  });

  it('Descendre → PUT /api/admin/projets/ordre, focus sur le bouton du projet déplacé ; axe', async () => {
    racine.querySelector<HTMLButtonElement>('button[aria-label="Descendre « AGA »"]')!.click();
    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/projets/ordre' });
    expect(requete.request.body).toEqual([2, 1]);
    requete.flush(null, { status: 204, statusText: 'No Content' });
    await stable();
    expect(noms()).toEqual(['Lab réseau', 'AGA']);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Descendre « AGA »');

    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);
  });
});
