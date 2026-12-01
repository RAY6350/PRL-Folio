import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { ProfilAdmin } from '../api/admin';
import { EditeurProfil } from './profil-admin';

const PROFIL: ProfilAdmin = {
  nom: 'Pepe Raymond Lamah',
  titre: 'Administrateur Systèmes et Réseaux',
  accroche: 'Exploitation d’infrastructures télécoms.',
  ville: 'Conakry, Guinée',
  email: 'contact@exemple.gn',
  linkedin: 'https://www.linkedin.com/in/exemple',
  photoId: '00000000-0000-4000-8000-000000000001',
  en: null,
};
/** Ce que l'éditeur renvoie : textes anglais vides (non traduits). */
const ENVOYE = { ...PROFIL, en: { titre: '', accroche: '', ville: '', photoAlt: '' } };

describe('EditeurProfil', () => {
  let fixture: ComponentFixture<EditeurProfil>;
  let racine: HTMLElement;
  let http: HttpTestingController;
  const stable = async () => {
    await new Promise((fin) => setTimeout(fin));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EditeurProfil);
    racine = fixture.nativeElement;
    document.body.appendChild(racine);
    fixture.detectChanges();
    await new Promise((fin) => setTimeout(fin));
    http.expectOne('/api/admin/profil').flush(PROFIL);
    await stable();
  });
  afterEach(() => fixture.destroy());

  const champ = (id: string) => racine.querySelector<HTMLInputElement>(`#${id}`)!;
  const saisir = (id: string, valeur: string) => {
    champ(id).value = valeur;
    champ(id).dispatchEvent(new Event('input'));
  };
  const enregistrer = async () => {
    racine.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await stable();
  };
  const statut = () => racine.querySelector('form > [aria-live]')!.textContent!.trim();
  const erreurDe = (id: string) => racine.querySelector(`#${champ(id).getAttribute('aria-describedby')?.split(' ').at(-1)}`)?.textContent?.trim();

  it('profil : 400 téléphone → message « Le profil public ne doit pas contenir de numéro de téléphone. »', async () => {
    expect(champ('profil-nom').value).toBe('Pepe Raymond Lamah');
    await enregistrer();
    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/profil' });
    expect(JSON.parse(JSON.stringify(requete.request.body))).toEqual(ENVOYE);
    requete.flush(
      { erreurs: { accroche: 'Le profil public ne doit pas contenir de numéro de téléphone.' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await stable();
    expect(champ('profil-accroche').getAttribute('aria-invalid')).toBe('true');
    expect(erreurDe('profil-accroche')).toBe('Le profil public ne doit pas contenir de numéro de téléphone.');
    expect(document.activeElement).toBe(champ('profil-accroche'));
  });

  it('téléphone saisi → refusé avant envoi (même règle que l’API)', async () => {
    saisir('profil-ville', 'Conakry +224 600 00 00 00');
    await enregistrer();
    http.expectNone('/api/admin/profil');
    expect(erreurDe('profil-ville')).toBe('Le profil public ne doit pas contenir de numéro de téléphone.');
  });

  it('nouvelle photo : téléversement (usage=image) puis photoId dans le PUT ; « Modifications enregistrées. »', async () => {
    const entree = champ('profil-photo');
    expect(entree.accept).toBe('image/webp,image/png,image/jpeg');
    const fichier = new File(['x'], 'photo.webp', { type: 'image/webp' });
    Object.defineProperty(entree, 'files', { value: [fichier] });
    entree.dispatchEvent(new Event('change'));
    const envoi = http.expectOne({ method: 'POST', url: '/api/admin/fichiers' });
    const corps = envoi.request.body as FormData;
    expect(corps.get('usage')).toBe('image');
    expect(corps.get('fichier')).toBe(fichier);
    envoi.flush({ id: 'nouvelle-photo', src: '/api/fichiers/nouvelle-photo', largeur: 480, hauteur: 480 }, { status: 201, statusText: 'Created' });
    await stable();
    expect(racine.querySelector('img')?.getAttribute('src')).toBe('/api/fichiers/nouvelle-photo');

    await enregistrer();
    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/profil' });
    expect(requete.request.body.photoId).toBe('nouvelle-photo');
    requete.flush({ ...PROFIL, photoId: 'nouvelle-photo' });
    await stable();
    expect(statut()).toBe('Modifications enregistrées.');
  });

  it("« Reprendre la photo d'origine » : nouvelle photo dans l'aperçu, publiée à l'enregistrement", async () => {
    const bouton = Array.from(racine.querySelectorAll('button')).find((b) => b.textContent?.includes("photo d'origine"))!;
    bouton.click();
    const envoi = http.expectOne({ method: 'POST', url: '/api/admin/fichiers/photo-origine' });
    envoi.flush({ id: 'photo-origine', src: '/api/fichiers/photo-origine', largeur: 480, hauteur: 480 }, { status: 201, statusText: 'Created' });
    await stable();
    expect(racine.querySelector('img')?.getAttribute('src')).toBe('/api/fichiers/photo-origine');
    await enregistrer();
    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/profil' });
    expect(requete.request.body.photoId).toBe('photo-origine');
    requete.flush({ ...PROFIL, photoId: 'photo-origine' });
    await stable();
  });

  it('fichier refusé (413) → message sous le champ photo', async () => {
    const entree = champ('profil-photo');
    Object.defineProperty(entree, 'files', { value: [new File(['x'], 'grosse.png')] });
    entree.dispatchEvent(new Event('change'));
    http.expectOne('/api/admin/fichiers').flush({ erreurs: { fichier: 'Le fichier dépasse 5 Mo.' } }, { status: 413, statusText: 'Too Large' });
    await stable();
    expect(erreurDe('profil-photo')).toBe('Le fichier dépasse 5 Mo.');
  });

  it('axe : aucune violation, y compris avec les erreurs affichées', async () => {
    saisir('profil-nom', '');
    saisir('profil-linkedin', 'http://non-securise');
    await enregistrer();
    expect(erreurDe('profil-linkedin')).toBe('Adresse https:// attendue.');
    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);
  });
});
