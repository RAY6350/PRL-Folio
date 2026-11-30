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
  });

  it('mesure : /projets/aga#x → sendBeacon avec {chemin:"/projets/aga"}', async () => {
    await naviguer('/projets/aga?source=lien#x');
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const [url, corps] = sendBeacon.mock.calls[0];
    expect(url).toBe('/api/stats/vue');
    expect(corps.type).toBe('application/json');
    expect(JSON.parse(await corps.text())).toEqual({ chemin: '/projets/aga' });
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
