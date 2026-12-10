import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Meta } from '@angular/platform-browser';
import { AGA_EN, API, servir } from '../api/fixtures.spec-utils';
import { PageProjet } from '../projet/page-projet';
import { equivalent, LangueCourante, langueDe } from './langue';

describe('Langue', () => {
  it('langueDe : /en et ses pages sont en anglais, le reste en français', () => {
    expect(['/en', '/en/', '/en/projects/aga', '/en?x=1', '/en#projets'].map(langueDe)).toEqual(['en', 'en', 'en', 'en', 'en']);
    expect(['/', '/projets/aga', '/entreprise', '/admin', '/english'].map(langueDe)).toEqual(['fr', 'fr', 'fr', 'fr', 'fr']);
  });

  it('equivalent : accueil et projets ont une version dans chaque langue, pas les autres pages', () => {
    expect(equivalent('/')).toEqual({ fr: '/', en: '/en' });
    expect(equivalent('/en#contact')).toEqual({ fr: '/', en: '/en' });
    expect(equivalent('/projets/aga')).toEqual({ fr: '/projets/aga', en: '/en/projects/aga' });
    expect(equivalent('/en/projects/aga?x=1')).toEqual({ fr: '/projets/aga', en: '/en/projects/aga' });
    expect(equivalent('/cv')).toEqual({ fr: '/cv', en: '/en/cv' });
    expect(equivalent('/en/cv#x')).toEqual({ fr: '/cv', en: '/en/cv' });
    expect(equivalent('/cv/devops')).toEqual({ fr: '/cv/devops', en: '/en/cv/devops' });
    expect(equivalent('/en/cv/devops')).toEqual({ fr: '/cv/devops', en: '/en/cv/devops' });
    expect(equivalent('/introuvable')).toBeNull();
  });
});

describe('PageProjet en anglais (/en/projects/aga)', () => {
  it('demande ?lang=en, textes de la page en anglais, liens vers les pages anglaises', async () => {
    TestBed.configureTestingModule({
      imports: [PageProjet],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LangueCourante, useValue: { actuelle: signal('en'), url: signal('/en/projects/aga') } },
      ],
    });
    const fixture = TestBed.createComponent(PageProjet);
    fixture.componentRef.setInput('slug', 'aga');
    // Seule l'adresse anglaise répond : une demande sans ?lang=en tomberait en 404.
    const racine = await servir(fixture, { '/api/public/projets/aga?lang=en': AGA_EN });
    expect(racine.querySelector('h1')?.textContent?.trim()).toBe('AGA');
    const titres = Array.from(racine.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(titres).toContain('Context');
    expect(titres).toContain('Problem solved');
    expect(racine.textContent).toContain(AGA_EN.resume);
    const fil = racine.querySelector('nav[aria-label="Breadcrumb"]')!;
    expect(fil.querySelector('a')?.getAttribute('href')).toBe('/en');
    expect(fil.querySelector('a')?.textContent?.trim()).toBe('Home');
    expect(TestBed.inject(Meta).getTag('property="og:locale"')?.content).toBe('en_US');
    expect(API['/api/public/projets/aga?lang=en']).toBeUndefined();
  });
});
