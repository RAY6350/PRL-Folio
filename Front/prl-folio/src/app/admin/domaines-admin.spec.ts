import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { DomaineAdmin } from '../api/admin';
import { DomainesAdmin } from './domaines-admin';

const DOMAINES: DomaineAdmin[] = [
  { id: 'reseau', titre: 'Réseau', resume: 'Routage et commutation.', competences: [{ texte: 'OSPF', statut: 'production' }, { texte: 'VLAN', statut: 'lab' }], preuves: ['aga'], en: null },
  { id: 'systemes', titre: 'Systèmes', resume: 'Linux.', competences: [{ texte: 'Debian', statut: 'production' }], preuves: [], en: null },
  { id: 'devops-web', titre: 'DevOps et web', resume: 'Docker.', competences: [{ texte: 'Docker', statut: 'production' }], preuves: [], en: null },
  { id: 'supervision', titre: 'Supervision', resume: 'Zabbix.', competences: [{ texte: 'Zabbix', statut: 'production' }], preuves: [], en: null },
];

describe('DomainesAdmin', () => {
  let fixture: ComponentFixture<DomainesAdmin>;
  let racine: HTMLElement;
  let http: HttpTestingController;
  const stable = async () => {
    await new Promise((fin) => setTimeout(fin));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DomainesAdmin);
    racine = fixture.nativeElement;
    document.body.appendChild(racine);
    fixture.detectChanges();
    await new Promise((fin) => setTimeout(fin));
    http.expectOne('/api/admin/domaines').flush(DOMAINES);
    http.expectOne('/api/admin/projets').flush([{ id: 1, slug: 'aga' }, { id: 2, slug: 'lab-reseau' }]);
    await stable();
  });
  afterEach(() => fixture.destroy());

  const formulaire = (id: string) => racine.querySelector<HTMLFormElement>(`form[aria-labelledby="domaine-${id}-nom"]`)!;
  const bouton = (nom: string) => racine.querySelector<HTMLButtonElement>(`button[aria-label="${nom}"]`)!;

  it('version anglaise : le texte anglais suit sa compétence quand on la déplace', async () => {
    const en = (i: number) => racine.querySelector<HTMLInputElement>(`#domaine-reseau-competences-${i}-en`)!;
    en(1).value = 'VLANs';
    en(1).dispatchEvent(new Event('change'));
    const titreEn = racine.querySelector<HTMLInputElement>('#domaine-reseau-titre-en')!;
    titreEn.value = 'Networks';
    titreEn.dispatchEvent(new Event('input'));
    bouton('Monter « VLAN »').click();
    await stable();
    expect(en(0).value).toBe('VLANs');
    formulaire('reseau').querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await stable();
    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/domaines/reseau' });
    const corps = JSON.parse(JSON.stringify(requete.request.body));
    expect(corps.competences).toEqual([{ texte: 'VLAN', statut: 'lab' }, { texte: 'OSPF', statut: 'production' }]);
    expect(corps.en).toEqual({ titre: 'Networks', resume: '', competences: ['VLANs', ''] });
    requete.flush({ ...DOMAINES[0], en: corps.en, competences: corps.competences });
    await stable();
  });

  it('4 domaines fixes, chacun avec son formulaire', () => {
    expect(racine.querySelectorAll('form').length).toBe(4);
    expect(racine.querySelector('button[aria-label^="Supprimer le domaine"]')).toBeNull();
  });

  it('domaine : compétences et preuves dans l’ordre → PUT /api/admin/domaines/reseau', async () => {
    bouton('Monter « VLAN »').click();
    const choix = racine.querySelector<HTMLSelectElement>('#domaine-reseau-preuves-ajout')!;
    expect(Array.from(choix.options).map((o) => o.value)).toEqual(['', 'lab-reseau']);
    choix.value = 'lab-reseau';
    choix.dispatchEvent(new Event('change'));
    bouton('Ajouter à Preuves (projets, dans l\'ordre d\'affichage)').click();
    await stable();
    bouton('Monter « lab-reseau »').click();
    await stable();

    formulaire('reseau').querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await stable();
    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/domaines/reseau' });
    // Ce qui part réellement sur le réseau (JSON) : Signal Forms marque les objets de liste avec des symboles internes.
    expect(JSON.parse(JSON.stringify(requete.request.body))).toEqual({
      titre: 'Réseau',
      resume: 'Routage et commutation.',
      competences: [{ texte: 'VLAN', statut: 'lab' }, { texte: 'OSPF', statut: 'production' }],
      preuves: ['lab-reseau', 'aga'],
      en: { titre: '', resume: '', competences: ['', ''] },
    });
    requete.flush({ ...DOMAINES[0], competences: [{ texte: 'VLAN', statut: 'lab' }, { texte: 'OSPF', statut: 'production' }], preuves: ['lab-reseau', 'aga'] });
    await stable();
    expect(formulaire('reseau').querySelector('form > [aria-live]')?.textContent?.trim()).toBe('Modifications enregistrées.');
  });

  it('400 sur preuves → message lié à la liste des preuves', async () => {
    formulaire('systemes').querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await stable();
    http
      .expectOne('/api/admin/domaines/systemes')
      .flush({ erreurs: { preuves: 'Projet inconnu : « x ».' } }, { status: 400, statusText: 'Bad Request' });
    await stable();
    const choix = racine.querySelector('#domaine-systemes-preuves-ajout')!;
    expect(choix.getAttribute('aria-invalid')).toBe('true');
    expect(racine.querySelector(`#${choix.getAttribute('aria-describedby')}`)?.textContent).toContain('Projet inconnu');

    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);
    // axe sur quatre formulaires (français + anglais) : plus de 5 s quand la machine est chargée.
  }, 20_000);
});
