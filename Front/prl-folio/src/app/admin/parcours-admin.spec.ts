import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { EtapeAdmin } from '../api/admin';
import { ParcoursAdmin } from './parcours-admin';

const ETAPES: EtapeAdmin[] = [
  { id: 1, ordre: 1, categorie: 'experience', titre: 'Administrateur réseau', organisation: 'Opérateur', lieu: 'Conakry', periode: '2023 — aujourd’hui', points: ['Supervision'], en: null },
  { id: 2, ordre: 1, categorie: 'formation', titre: 'Licence', organisation: 'Université', lieu: 'Conakry', periode: '2019 — 2022', points: [], en: null },
];

describe('ParcoursAdmin', () => {
  let fixture: ComponentFixture<ParcoursAdmin>;
  let racine: HTMLElement;
  let http: HttpTestingController;
  const stable = async () => {
    await new Promise((fin) => setTimeout(fin));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ParcoursAdmin);
    racine = fixture.nativeElement;
    document.body.appendChild(racine);
    fixture.detectChanges();
    await new Promise((fin) => setTimeout(fin));
    http.expectOne('/api/admin/parcours').flush(ETAPES);
    await stable();
  });
  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
  });

  const champ = (id: string) => racine.querySelector<HTMLInputElement>(`#${id}`)!;
  const saisir = (id: string, valeur: string) => {
    champ(id).value = valeur;
    champ(id).dispatchEvent(new Event('input'));
    champ(id).dispatchEvent(new Event('change'));
  };
  const bouton = (nom: string) => racine.querySelector<HTMLButtonElement>(`button[aria-label="${nom}"]`)!;
  const titres = (categorie: string) =>
    Array.from(racine.querySelectorAll(`section[aria-labelledby="categorie-${categorie}"] li span.font-medium`)).map((e) => e.textContent?.trim());
  const enregistrer = async () => {
    racine.querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();
    await stable();
  };

  it('étapes groupées par catégorie', () => {
    expect(titres('experience')).toEqual(['Administrateur réseau']);
    expect(titres('formation')).toEqual(['Licence']);
    expect(racine.querySelector('section[aria-labelledby="categorie-formation-complementaire"]')?.textContent).toContain('Aucune étape.');
  });

  it('nouvelle étape → POST /api/admin/parcours, ajoutée en fin de catégorie', async () => {
    saisir('etape-categorie', 'formation-complementaire');
    saisir('etape-titre', 'CCNA');
    saisir('etape-organisation', 'Cisco');
    saisir('etape-lieu', 'En ligne');
    saisir('etape-periode', '2024');
    saisir('etape-points-ajout', 'Routage');
    bouton('Ajouter à Points').click();
    await enregistrer();
    const requete = http.expectOne({ method: 'POST', url: '/api/admin/parcours' });
    expect(JSON.parse(JSON.stringify(requete.request.body))).toEqual({
      categorie: 'formation-complementaire', titre: 'CCNA', organisation: 'Cisco', lieu: 'En ligne', periode: '2024', points: ['Routage'],
      en: { titre: '', organisation: '', lieu: '', periode: '', points: [] },
    });
    requete.flush({ ...requete.request.body, id: 3, ordre: 1 }, { status: 201, statusText: 'Created' });
    await stable();
    expect(titres('formation-complementaire')).toEqual(['CCNA']);
    expect(racine.querySelector('form > [aria-live]')?.textContent?.trim()).toBe('Modifications enregistrées.');
  });

  it('modifier → PUT /api/admin/parcours/1 ; champs vides refusés avant envoi', async () => {
    bouton('Modifier « Administrateur réseau »').click();
    await stable();
    expect(document.activeElement?.id).toBe('titre-formulaire-etape');
    expect(champ('etape-titre').value).toBe('Administrateur réseau');

    saisir('etape-lieu', '');
    await enregistrer();
    http.expectNone('/api/admin/parcours/1');
    expect(document.activeElement).toBe(champ('etape-lieu'));
    expect(racine.querySelector(`#${champ('etape-lieu').getAttribute('aria-describedby')}`)?.textContent).toContain('Champ obligatoire.');

    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);

    saisir('etape-lieu', 'Kankan');
    await enregistrer();
    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/parcours/1' });
    expect(requete.request.body.lieu).toBe('Kankan');
    expect(requete.request.body.id).toBeUndefined();
    requete.flush({ ...ETAPES[0], lieu: 'Kankan' });
    await stable();
  });

  it('supprimer après confirmation → DELETE /api/admin/parcours/2', async () => {
    const confirmer = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    bouton('Supprimer « Licence »').click();
    http.expectNone('/api/admin/parcours/2');
    bouton('Supprimer « Licence »').click();
    expect(confirmer).toHaveBeenCalledTimes(2);
    http.expectOne({ method: 'DELETE', url: '/api/admin/parcours/2' }).flush(null, { status: 204, statusText: 'No Content' });
    await stable();
    expect(titres('formation')).toEqual([]);
    expect(racine.querySelector('h1 + [aria-live]')?.textContent?.trim()).toBe('Étape supprimée.');
  });
});
