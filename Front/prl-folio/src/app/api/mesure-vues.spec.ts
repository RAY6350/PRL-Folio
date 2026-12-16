import { Component, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { DELAI_LECTURE_MS, exclureMoi, marquerProprietaire, mesurerLesVues, moiExclu } from './mesure-vues';

@Component({ template: '' })
class Vide {}

async function naviguer(url: string, plateforme = 'browser') {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [provideRouter([{ path: '**', component: Vide }]), { provide: PLATFORM_ID, useValue: plateforme }],
  });
  TestBed.runInInjectionContext(mesurerLesVues);
  await aller(url);
}

/** Navigue puis reste sur la page le temps qu'elle compte. */
async function aller(url: string, duree = DELAI_LECTURE_MS) {
  await TestBed.inject(Router).navigateByUrl(url);
  await vi.advanceTimersByTimeAsync(duree);
}

describe('mesurerLesVues', () => {
  const sendBeacon = vi.fn((_url: string, _corps: Blob) => true);

  beforeEach(() => {
    sendBeacon.mockClear();
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    Object.defineProperty(navigator, 'sendBeacon', { value: sendBeacon, configurable: true });
  });
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'sendBeacon');
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const envoye = async (i: number) => JSON.parse(await sendBeacon.mock.calls[i][1].text());

  it('mesure : /projets/aga#x → sendBeacon avec le chemin seul, marqué « entrée » (sans provenance)', async () => {
    await naviguer('/projets/aga?source=lien#x');
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const [url, corps] = sendBeacon.mock.calls[0];
    expect(url).toBe('/api/stats/vue');
    expect(corps.type).toBe('application/json');
    expect(await envoye(0)).toEqual({ chemin: '/projets/aga', entree: true });
  });

  it('première page : lien de suivi ?ref= et site référent ; pages suivantes : le chemin seul', async () => {
    vi.spyOn(document, 'referrer', 'get').mockReturnValue('https://www.linkedin.com/feed/?x=1');
    await naviguer('/?ref=linkedin#contact');
    await aller('/projets/aga?ref=autre');
    expect(await envoye(0)).toEqual({ chemin: '/', entree: true, ref: 'linkedin', referent: 'www.linkedin.com' });
    expect(await envoye(1)).toEqual({ chemin: '/projets/aga' });
  });

  it('référent = le site lui-même (rechargement, lien interne) : pas une provenance', async () => {
    vi.spyOn(document, 'referrer', 'get').mockReturnValue(`${location.origin}/projets/aga`);
    await naviguer('/');
    expect(await envoye(0)).toEqual({ chemin: '/', entree: true });
  });

  it('une vue par page : ancres et re-clics sur le même chemin ne comptent pas', async () => {
    await naviguer('/projets/aga');
    await aller('/projets/aga#x');
    await aller('/projets/aga');
    await aller('/');
    expect(sendBeacon).toHaveBeenCalledTimes(2);
  });

  it('page traversée en moins de 5 secondes : pas comptée ; la provenance va à la première page lue', async () => {
    await naviguer('/?ref=linkedin', 'browser');
    sendBeacon.mockClear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: Vide }])] });
    TestBed.runInInjectionContext(mesurerLesVues);
    await aller('/?ref=entreprise', DELAI_LECTURE_MS - 1);
    expect(sendBeacon).not.toHaveBeenCalled();
    await aller('/projets/aga');
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    expect(await envoye(0)).toEqual({ chemin: '/projets/aga', entree: true, ref: 'entreprise' });
  });

  it('signes d’intérêt : e-mail, LinkedIn et élément marqué ; un lien ordinaire ne compte pas', async () => {
    await naviguer('/');
    sendBeacon.mockClear();
    const zone = document.body.appendChild(document.createElement('div'));
    zone.innerHTML =
      '<a href="mailto:a@exemple.gn"><span>Écrire</span></a><a href="https://www.linkedin.com/in/x">in</a>' +
      '<button data-mesure="pdf">PDF</button><a href="/cv">CV</a>';
    zone.addEventListener('click', (e) => e.preventDefault());
    zone.querySelectorAll<HTMLElement>('span, a:nth-of-type(2), button, a:last-child').forEach((e) => e.click());
    zone.remove();
    const actions = await Promise.all(sendBeacon.mock.calls.map((_, i) => envoye(i)));
    expect(actions).toEqual([{ action: 'courriel' }, { action: 'linkedin' }, { action: 'pdf' }]);
  });

  it('téléchargement du CV avant les 5 secondes : la page part d’abord, avec sa provenance, puis le geste', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: Vide }])] });
    TestBed.runInInjectionContext(mesurerLesVues);
    await aller('/?ref=orange', 1000);
    const lien = document.body.appendChild(document.createElement('a'));
    lien.href = '/api/cv';
    lien.setAttribute('href', '/api/cv');
    lien.addEventListener('click', (e) => e.preventDefault());
    lien.click();
    lien.remove();
    expect(sendBeacon).toHaveBeenCalledTimes(2);
    expect(await envoye(0)).toEqual({ chemin: '/', entree: true, ref: 'orange' });
    expect(await envoye(1)).toEqual({ action: 'cv' });
  });

  it('le propriétaire n’est pas compté ; son choix de réglage est respecté', async () => {
    marquerProprietaire();
    expect(moiExclu()).toBe(true);
    await naviguer('/');
    expect(sendBeacon).not.toHaveBeenCalled();
    exclureMoi(false);
    marquerProprietaire();
    expect(moiExclu()).toBe(false);
  });

  it('mesure : rien sous /admin ni côté serveur', async () => {
    await naviguer('/admin/projets');
    await naviguer('/projets/aga', 'server');
    expect(sendBeacon).not.toHaveBeenCalled();
  });

  it('sans sendBeacon : fetch keepalive, et une erreur réseau ne remonte pas', async () => {
    Reflect.deleteProperty(navigator, 'sendBeacon');
    const fetch = vi.fn(() => Promise.reject(new TypeError('réseau')));
    vi.stubGlobal('fetch', fetch);
    await naviguer('/');
    expect(fetch).toHaveBeenCalledWith('/api/stats/vue', expect.objectContaining({ method: 'POST', keepalive: true }));
  });
});
