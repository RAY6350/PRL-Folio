import { Component, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { mesurerLesVues } from './mesure-vues';

@Component({ template: '' })
class Vide {}

async function naviguer(url: string, plateforme = 'browser') {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [provideRouter([{ path: '**', component: Vide }]), { provide: PLATFORM_ID, useValue: plateforme }],
  });
  TestBed.runInInjectionContext(mesurerLesVues);
  await TestBed.inject(Router).navigateByUrl(url);
}

describe('mesurerLesVues', () => {
  const sendBeacon = vi.fn((_url: string, _corps: Blob) => true);

  beforeEach(() => {
    sendBeacon.mockClear();
    Object.defineProperty(navigator, 'sendBeacon', { value: sendBeacon, configurable: true });
  });
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'sendBeacon');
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
    await TestBed.inject(Router).navigateByUrl('/projets/aga?ref=autre');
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
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/projets/aga#x');
    await router.navigateByUrl('/projets/aga');
    await router.navigateByUrl('/');
    expect(sendBeacon).toHaveBeenCalledTimes(2);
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
