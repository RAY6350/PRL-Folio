import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import axe from 'axe-core';
import { Connexion } from './connexion';

describe('Connexion', () => {
  let fixture: ComponentFixture<Connexion>;
  let racine: HTMLElement;
  let http: HttpTestingController;
  let naviguer: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [Connexion],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    naviguer = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true) as unknown as ReturnType<typeof vi.fn>;
    fixture = TestBed.createComponent(Connexion);
    racine = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  const champ = (id: string) => racine.querySelector<HTMLInputElement>(`#${id}`)!;
  const statut = () => racine.querySelector('[aria-live]')!.textContent!.trim();

  async function seConnecter(email = 'admin@exemple.gn', motDePasse = 'secret-de-test') {
    for (const [id, valeur] of [['connexion-email', email], ['connexion-mot-de-passe', motDePasse], ['connexion-code', '123456']]) {
      champ(id).value = valeur;
      champ(id).dispatchEvent(new Event('input'));
    }
    racine.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
  }

  async function repondre(status: number) {
    const requete = http.expectOne('/api/admin/connexion');
    expect(requete.request.method).toBe('POST');
    expect(requete.request.body).toEqual({ email: 'admin@exemple.gn', motDePasse: 'secret-de-test', code: '123456' });
    requete.flush(status === 204 ? null : { erreur: 'Erreur' }, { status, statusText: 'Réponse' });
    await new Promise((fin) => setTimeout(fin));
    await fixture.whenStable();
  }

  it('connexion réussie → /admin ; 401 → « Email, mot de passe ou code incorrect. »', async () => {
    await seConnecter();
    await repondre(401);
    expect(statut()).toBe('Email, mot de passe ou code incorrect.');
    expect(document.activeElement).toBe(champ('connexion-email'));
    expect(naviguer).not.toHaveBeenCalled();

    await seConnecter();
    await repondre(204);
    expect(naviguer).toHaveBeenCalledWith('/admin');
  });

  it('connexion 429 → « Trop de tentatives. Réessayez dans 15 minutes. »', async () => {
    await seConnecter();
    await repondre(429);
    expect(statut()).toBe('Trop de tentatives. Réessayez dans 15 minutes.');
  });

  it('retour à la page demandée (returnUrl sous /admin seulement)', async () => {
    fixture.componentRef.setInput('returnUrl', '/admin/projets');
    await seConnecter();
    await repondre(204);
    expect(naviguer).toHaveBeenCalledWith('/admin/projets');

    fixture.componentRef.setInput('returnUrl', 'https://ailleurs.exemple');
    await seConnecter();
    await repondre(204);
    expect(naviguer).toHaveBeenLastCalledWith('/admin');
  });

  it('champs vides : erreurs liées aux champs, aucun envoi', async () => {
    await seConnecter('', '');
    const email = champ('connexion-email');
    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(racine.querySelector(`#${email.getAttribute('aria-describedby')}`)?.textContent).toContain('Indiquez votre email.');
    expect(document.activeElement).toBe(email);
    http.expectNone('/api/admin/connexion');
  });

  it('gestionnaire de mots de passe : autocomplete username / current-password', () => {
    expect(champ('connexion-email').autocomplete).toBe('username');
    expect(champ('connexion-mot-de-passe').autocomplete).toBe('current-password');
    expect(champ('connexion-mot-de-passe').type).toBe('password');
  });

  it('afficher / masquer le mot de passe : type, aria-pressed, nom ; pas d’envoi ; axe', async () => {
    const motDePasse = champ('connexion-mot-de-passe');
    const bascule = racine.querySelector<HTMLButtonElement>('button[aria-pressed]')!;
    expect(bascule.type).toBe('button');
    expect(bascule.getAttribute('aria-pressed')).toBe('false');
    expect(bascule.textContent?.trim()).toBe('Afficher le mot de passe');
    expect(bascule.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');

    bascule.click();
    await fixture.whenStable();
    expect(motDePasse.type).toBe('text');
    expect(bascule.getAttribute('aria-pressed')).toBe('true');
    // Nom fixe : l'état est porté par aria-pressed seul.
    expect(bascule.textContent?.trim()).toBe('Afficher le mot de passe');
    expect(motDePasse.autocomplete).toBe('current-password');
    http.expectNone('/api/admin/connexion');
    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);

    bascule.click();
    await fixture.whenStable();
    expect(motDePasse.type).toBe('password');
    expect(bascule.getAttribute('aria-pressed')).toBe('false');
  });

  it('mot de passe affiché → remis masqué à l’envoi (gestionnaires de mots de passe)', async () => {
    racine.querySelector<HTMLButtonElement>('button[aria-pressed]')!.click();
    await fixture.whenStable();
    expect(champ('connexion-mot-de-passe').type).toBe('text');
    await seConnecter();
    expect(champ('connexion-mot-de-passe').type).toBe('password');
    expect(racine.querySelector('button[aria-pressed]')!.getAttribute('aria-pressed')).toBe('false');
    await repondre(401);
  });

  it('pages admin en noindex (connexion), retiré en quittant la page', () => {
    const meta = TestBed.inject(Meta);
    expect(meta.getTag('name="robots"')?.content).toBe('noindex');
    fixture.destroy();
    expect(meta.getTag('name="robots"')).toBeNull();
  });

  it('axe : aucune violation, y compris avec les erreurs affichées', async () => {
    await seConnecter('', '');
    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);
  });
});
