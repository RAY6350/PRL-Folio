import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import axe from 'axe-core';
import { PROJETS_ADMIN } from '../api/fixtures.spec-utils';
import { EditeurProjet } from './projet-admin';

describe('EditeurProjet', () => {
  let fixture: ComponentFixture<EditeurProjet>;
  let racine: HTMLElement;
  let http: HttpTestingController;
  let router: Router;
  const stable = async () => {
    await new Promise((fin) => setTimeout(fin));
    await fixture.whenStable();
  };

  async function ouvrir(id: string) {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(EditeurProjet);
    fixture.componentRef.setInput('id', id);
    racine = fixture.nativeElement;
    document.body.appendChild(racine);
    fixture.detectChanges();
    await new Promise((fin) => setTimeout(fin));
    if (id !== 'nouveau') http.expectOne('/api/admin/projets').flush(PROJETS_ADMIN);
    await stable();
  }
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
  const enregistrer = async () => {
    racine.querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();
    await stable();
  };
  const erreurDe = (id: string) => racine.querySelector(`#${champ(id).getAttribute('aria-describedby')?.split(' ').at(-1)}`)?.textContent?.trim();
  const statut = () => racine.querySelector('form > p[aria-live]:not(.sr-only)')?.textContent?.trim();

  async function ajouterCapture() {
    const entree = champ('projet-capture');
    Object.defineProperty(entree, 'files', { value: [new File(['x'], 'capture.png', { type: 'image/png' })], configurable: true });
    entree.dispatchEvent(new Event('change'));
    const envoi = http.expectOne({ method: 'POST', url: '/api/admin/fichiers' });
    expect((envoi.request.body as FormData).get('usage')).toBe('image');
    envoi.flush({ id: 'cap-2', src: '/api/fichiers/cap-2', largeur: 800, hauteur: 600 }, { status: 201, statusText: 'Created' });
    await stable();
  }

  it("projet : enregistrement → PUT /api/admin/projets/:id avec les listes dans l'ordre", async () => {
    await ouvrir('1');
    expect(racine.querySelector('h1')?.textContent).toContain('AGA');
    expect(champ('projet-slug').value).toBe('aga');
    bouton('Monter « API Spring Boot »').click();
    bouton('Descendre « Angular »').click();
    bouton('Monter « nginx »').click();
    saisir('projet-lien', '');
    await enregistrer();

    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/projets/1' });
    expect(requete.request.body).toEqual({
      slug: 'aga', nom: 'AGA', type: 'production', statut: 'en-ligne', resume: 'Plateforme.', probleme: null,
      contexte: 'Auto-école.', publie: true, fonctionnalites: [], extraits: [],
      realisations: ['API Spring Boot', 'Front Angular'], exploitation: ['Docker Compose'], stack: ['Docker', 'Angular'],
      lien: null, architecture: { etapes: ['nginx', 'Visiteur'], note: 'Un seul VPS.' },
      captures: [{ fichierId: 'cap-1', alt: 'Accueil AGA', ordre: 0 }],
      // Pas de traduction : textes anglais vides, un par capture (liste alignée).
      en: {
        nom: '', resume: '', probleme: '', contexte: '', architectureNote: '',
        fonctionnalites: [], realisations: [], exploitation: [], architecture: [], captures: [''], extraits: [],
      },
    });
    requete.flush({ ...PROJETS_ADMIN[0], lien: null });
    await stable();
    expect(statut()).toBe('Modifications enregistrées.');
  });

  it('extraits : ajout, code obligatoire, puis envoi avec statut et problème', async () => {
    await ouvrir('2');
    racine.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.textContent?.trim() === 'Ajouter un extrait' && b.click());
    await stable();
    expect(document.activeElement).toBe(champ('extrait-titre-0'));
    saisir('extrait-titre-0', 'Pare-feu');
    await enregistrer();
    http.expectNone('/api/admin/projets/2');
    expect(erreurDe('extrait-code-0')).toBe('Chaque extrait doit contenir du code.');

    saisir('extrait-code-0', '/ip firewall filter print');
    saisir('projet-probleme', '  ');
    saisir('projet-statut', 'en-developpement');
    await enregistrer();
    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/projets/2' });
    expect(JSON.parse(JSON.stringify(requete.request.body.extraits))).toEqual([{ titre: 'Pare-feu', code: '/ip firewall filter print' }]);
    expect(requete.request.body.statut).toBe('en-developpement');
    expect(requete.request.body.probleme).toBeNull();
    requete.flush(PROJETS_ADMIN[1]);
    await stable();
  });

  it('projet : capture sans texte alternatif → enregistrement bloqué, message lié au champ', async () => {
    await ouvrir('1');
    await ajouterCapture();
    const alt = champ('capture-alt-1');
    expect(document.activeElement).toBe(alt);
    expect(racine.querySelectorAll('fieldset img').length).toBe(2);

    await enregistrer();
    http.expectNone('/api/admin/projets/1');
    expect(alt.getAttribute('aria-invalid')).toBe('true');
    expect(erreurDe('capture-alt-1')).toBe('Chaque capture doit avoir un texte alternatif.');
    expect(document.activeElement).toBe(alt);

    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);

    saisir('capture-alt-1', 'Tableau de bord');
    bouton('Monter la capture 2').click();
    await enregistrer();
    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/projets/1' });
    expect(requete.request.body.captures).toEqual([
      { fichierId: 'cap-2', alt: 'Tableau de bord', ordre: 0 },
      { fichierId: 'cap-1', alt: 'Accueil AGA', ordre: 1 },
    ]);
    requete.flush(PROJETS_ADMIN[0]);
    // axe sur le formulaire complet (français + anglais) : plus de 5 s quand la machine est chargée.
  }, 20_000);

  it('projet : 409 slug pris → erreur affichée sous le champ slug', async () => {
    await ouvrir('2');
    saisir('projet-slug', 'aga');
    await enregistrer();
    http.expectOne('/api/admin/projets/2').flush({ erreurs: { slug: 'Ce slug est déjà utilisé.' } }, { status: 409, statusText: 'Conflict' });
    await stable();
    expect(champ('projet-slug').getAttribute('aria-invalid')).toBe('true');
    expect(erreurDe('projet-slug')).toBe('Ce slug est déjà utilisé.');
    expect(document.activeElement).toBe(champ('projet-slug'));
  });

  it('400 sur un élément de liste ou une capture → message près de la liste ; autres erreurs → zone aria-live', async () => {
    await ouvrir('1');
    await enregistrer();
    http.expectOne('/api/admin/projets/1').flush(null, { status: 500, statusText: 'Erreur' });
    await stable();
    expect(statut()).toBe("L'enregistrement n'a pas abouti. Réessayez.");

    await enregistrer();
    http.expectOne('/api/admin/projets/1').flush(
      { erreurs: { 'stack[1]': 'Champ obligatoire.', 'captures[0].alt': 'Chaque capture doit avoir un texte alternatif.' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await stable();
    expect(erreurDe('projet-stack-ajout')).toBe('Élément 2 : Champ obligatoire.');
    expect(erreurDe('capture-alt-0')).toBe('Chaque capture doit avoir un texte alternatif.');
  });

  it('nouveau projet : validation locale, POST puis adresse du projet créé', async () => {
    await ouvrir('nouveau');
    expect(racine.querySelector('h1')?.textContent).toContain('Nouveau projet');
    expect(racine.querySelector('#titre-suppression')).toBeNull();
    saisir('projet-slug', 'Lab Réseau');
    saisir('projet-lien', 'ftp://exemple');
    await enregistrer();
    http.expectNone('/api/admin/projets');
    expect(erreurDe('projet-slug')).toBe('Minuscules, chiffres et tirets seulement (ex. lab-reseau).');
    expect(erreurDe('projet-lien')).toBe('Adresse http(s):// attendue.');
    expect(erreurDe('projet-nom')).toBe('Champ obligatoire.');

    saisir('projet-slug', 'lab-wifi');
    saisir('projet-nom', 'Lab Wi-Fi');
    saisir('projet-type', 'lab');
    saisir('projet-resume', 'Lab.');
    saisir('projet-contexte', 'Contexte.');
    saisir('projet-lien', '');
    await enregistrer();
    const requete = http.expectOne({ method: 'POST', url: '/api/admin/projets' });
    expect(requete.request.body).toMatchObject({ slug: 'lab-wifi', type: 'lab', lien: null, architecture: null, publie: false, captures: [] });
    requete.flush({ ...requete.request.body, id: 9, ordre: 3, captures: [] }, { status: 201, statusText: 'Created' });
    await stable();
    expect(router.navigate).toHaveBeenCalledWith(['/admin/projets', 9], { replaceUrl: true });
    expect(statut()).toBe('Modifications enregistrées.');
  });

  it('supprimer après confirmation → DELETE puis retour à la liste', async () => {
    await ouvrir('2');
    const confirmer = vi.spyOn(window, 'confirm').mockReturnValue(true);
    Array.from(racine.querySelectorAll('button')).find((b) => b.textContent?.includes('Supprimer « Lab réseau »'))!.click();
    expect(confirmer).toHaveBeenCalled();
    http.expectOne({ method: 'DELETE', url: '/api/admin/projets/2' }).flush(null, { status: 204, statusText: 'No Content' });
    await stable();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/admin/projets');
  });

  it('projet inconnu → message', async () => {
    await ouvrir('42');
    expect(racine.querySelector('[role="alert"]')?.textContent).toContain("n'existe pas");
  });
});
