import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { MessageAdmin } from '../api/admin';
import { MessagesAdmin } from './messages-admin';

// Ordre de l'API : du plus récent au plus ancien.
const MESSAGES: MessageAdmin[] = [
  { id: 3, nom: 'Awa Diallo', email: 'awa@exemple.gn', entreprise: null, texte: 'Déjà lu.', recuLe: '2026-11-30T10:00:00Z', lu: true },
  {
    id: 2,
    nom: 'Mamadou Bah',
    email: 'mamadou@exemple.gn',
    entreprise: 'Orange Guinée',
    texte: 'Bonjour,\n<script>alert(1)</script>\n<b>gras</b>',
    recuLe: '2026-11-29T08:30:00Z',
    lu: false,
  },
  { id: 1, nom: 'Fanta Camara', email: 'fanta@exemple.gn', entreprise: null, texte: 'Ancien.', recuLe: '2026-11-01T09:00:00Z', lu: false },
];

describe('MessagesAdmin', () => {
  let fixture: ComponentFixture<MessagesAdmin>;
  let racine: HTMLElement;
  let http: HttpTestingController;
  const stable = async () => {
    await new Promise((fin) => setTimeout(fin));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MessagesAdmin);
    racine = fixture.nativeElement;
    document.body.appendChild(racine);
    fixture.detectChanges();
    await new Promise((fin) => setTimeout(fin));
    http.expectOne('/api/admin/messages').flush(MESSAGES);
    await stable();
  });
  afterEach(() => fixture.destroy());

  const elements = () => Array.from(racine.querySelectorAll<HTMLLIElement>('ul > li'));
  const elementDe = (nom: string) => elements().find((li) => li.querySelector('summary')?.textContent?.includes(nom))!;
  const bouton = (nom: string) => racine.querySelector<HTMLButtonElement>(`button[aria-label="${nom}"]`)!;
  const annonce = () => racine.querySelector('h1 + [aria-live]')!.textContent!.trim();

  it('liste : non lus d’abord, puis du plus récent ; date, nom, entreprise, « Non lu »', () => {
    expect(elements().map((li) => li.querySelector('summary strong')?.textContent?.trim())).toEqual(['Mamadou Bah', 'Fanta Camara', 'Awa Diallo']);
    const resume = elementDe('Mamadou Bah').querySelector('summary')!.textContent!;
    expect(resume).toContain('Orange Guinée');
    expect(resume).toContain('Non lu');
    expect(resume).toContain('29 nov. 2026');
    expect(elementDe('Mamadou Bah').querySelector('time')?.getAttribute('datetime')).toBe('2026-11-29T08:30:00Z');
    expect(elementDe('Awa Diallo').querySelector('summary')!.textContent).not.toContain('Non lu');
  });

  it('un message contenant <script> est affiché comme texte', () => {
    const texte = elementDe('Mamadou Bah').querySelector('[data-texte]')!;
    expect(texte.textContent).toContain('<script>alert(1)</script>');
    expect(texte.textContent).toContain('<b>gras</b>');
    expect(racine.querySelector('script')).toBeNull();
    expect(racine.querySelector('b')).toBeNull();
  });

  it('ouvrir un message ne le marque pas lu ; « Marquer comme lu » → PUT {lu:true}', async () => {
    elementDe('Mamadou Bah').querySelector('summary')!.click();
    http.expectNone('/api/admin/messages/2/lu');

    bouton('Marquer comme lu le message de Mamadou Bah').click();
    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/messages/2/lu' });
    expect(requete.request.body).toEqual({ lu: true });
    requete.flush(null, { status: 204, statusText: 'No Content' });
    await stable();
    expect(elementDe('Mamadou Bah').querySelector('summary')!.textContent).not.toContain('Non lu');
    expect(bouton('Marquer comme non lu le message de Mamadou Bah')).toBeTruthy();
    expect(annonce()).toBe('Message de Mamadou Bah marqué comme lu.');
  });

  it('Répondre : mailto vers l\'email du visiteur', () => {
    const lien = racine.querySelector<HTMLAnchorElement>('a[aria-label="Répondre à Mamadou Bah"]')!;
    expect(lien.getAttribute('href')).toBe('mailto:mamadou@exemple.gn?subject=Re%3A%20votre%20message%20sur%20le%20portfolio');
  });

  it('Supprimer demande confirmation puis DELETE', async () => {
    const confirmer = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    bouton('Supprimer le message de Mamadou Bah').click();
    http.expectNone('/api/admin/messages/2');
    bouton('Supprimer le message de Mamadou Bah').click();
    expect(confirmer).toHaveBeenCalledTimes(2);
    http.expectOne({ method: 'DELETE', url: '/api/admin/messages/2' }).flush(null, { status: 204, statusText: 'No Content' });
    await stable();
    expect(elementDe('Mamadou Bah')).toBeUndefined();
    expect(annonce()).toBe('Message de Mamadou Bah supprimé.');
  });

  it('axe : aucune violation, message ouvert', async () => {
    elementDe('Mamadou Bah').querySelector('summary')!.click();
    await stable();
    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);
  });
});
