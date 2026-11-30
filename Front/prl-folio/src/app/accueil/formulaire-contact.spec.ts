import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { FormulaireContact } from './formulaire-contact';

const VALIDE = { nom: 'Awa Camara', email: 'awa@exemple.gn', message: 'Bonjour, je vous contacte pour un poste.' };

describe('FormulaireContact', () => {
  let fixture: ComponentFixture<FormulaireContact>;
  let racine: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [FormulaireContact], providers: [provideHttpClient(), provideHttpClientTesting()] });
    fixture = TestBed.createComponent(FormulaireContact);
    racine = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  const champ = (id: string) => racine.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#contact-${id}`)!;
  const statut = () => racine.querySelector('[aria-live="polite"]')!.textContent!.trim();

  function remplir(valeurs: Record<string, string>) {
    for (const [id, valeur] of Object.entries(valeurs)) {
      champ(id).value = valeur;
      champ(id).dispatchEvent(new Event('input'));
    }
  }

  async function envoyer() {
    racine.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
  }

  /** La réponse traverse des promesses (firstValueFrom, submit) : on laisse la file se vider avant de regarder. */
  async function apresReponse() {
    await new Promise((fin) => setTimeout(fin));
    await fixture.whenStable();
  }

  async function repondre(status: number, corps: object | null = null) {
    http.expectOne('/api/contact').flush(corps, { status, statusText: 'Réponse' });
    await apresReponse();
  }

  it('message trop court : erreur liée au champ, aucun envoi', async () => {
    remplir({ ...VALIDE, message: 'Trop court' });
    await envoyer();
    const message = champ('message');
    expect(message.getAttribute('aria-invalid')).toBe('true');
    const ids = message.getAttribute('aria-describedby')!.split(' ');
    const erreur = ids.map((id) => racine.querySelector(`#${id}`)?.textContent).join(' ');
    expect(erreur).toContain('Entre 20 et 3000 caractères.');
    expect(document.activeElement).toBe(message);
    http.expectNone('/api/contact');
  });

  it('les champs obligatoires le disent en toutes lettres', () => {
    const libelle = (id: string) => racine.querySelector(`label[for="contact-${id}"]`)?.textContent;
    ['nom', 'email', 'message'].forEach((id) => expect(libelle(id)).toContain('(obligatoire)'));
    expect(libelle('entreprise')).toContain('(facultatif)');
  });

  it('envoi valide : POST /api/contact avec siteWeb vide et ouvertDepuisMs, puis message de succès', async () => {
    remplir(VALIDE);
    await envoyer();
    const requete = http.expectOne('/api/contact');
    expect(requete.request.method).toBe('POST');
    expect(requete.request.body).toMatchObject({ ...VALIDE, siteWeb: '' });
    expect(requete.request.body.ouvertDepuisMs).toBeGreaterThanOrEqual(0);
    expect(racine.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true);
    requete.flush(null, { status: 201, statusText: 'Created' });
    await apresReponse();
    expect(statut()).toBe('Merci, votre message est bien arrivé. Je vous réponds rapidement.');
    expect(champ('message').value).toBe('');
  });

  it('202 (ignoré par le serveur) : même message de succès', async () => {
    remplir(VALIDE);
    await envoyer();
    await repondre(202);
    expect(statut()).toBe('Merci, votre message est bien arrivé. Je vous réponds rapidement.');
  });

  it('400 : chaque erreur du serveur s\'affiche sous son champ', async () => {
    remplir(VALIDE);
    await envoyer();
    await repondre(400, { erreurs: { email: 'Adresse email invalide.' } });
    const email = champ('email');
    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(racine.querySelector(`#${email.getAttribute('aria-describedby')}`)?.textContent).toContain('Adresse email invalide.');
    expect(document.activeElement).toBe(email);
  });

  it('429 : message « Trop de messages envoyés… »', async () => {
    remplir(VALIDE);
    await envoyer();
    await repondre(429);
    expect(statut()).toBe('Trop de messages envoyés. Réessayez dans une heure, ou écrivez-moi directement par email.');
  });

  it('autre erreur : invite à écrire par email', async () => {
    remplir(VALIDE);
    await envoyer();
    await repondre(500);
    expect(statut()).toBe("L'envoi n'a pas fonctionné. Écrivez-moi directement par email.");
  });

  it('axe : aucune violation, y compris avec les erreurs affichées', async () => {
    await envoyer();
    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);
  });

  it('le champ piège n\'est pas atteignable au clavier', () => {
    const piege = champ('site-web');
    expect(piege.getAttribute('tabindex')).toBe('-1');
    expect(piege.getAttribute('autocomplete')).toBe('off');
    expect(piege.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
