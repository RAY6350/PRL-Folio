import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import axe from 'axe-core';
import { servir } from '../api/fixtures.spec-utils';
import { Pied } from './pied';

describe('Pied', () => {
  let racine: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [Pied],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    racine = await servir(TestBed.createComponent(Pied));
  });

  it('lien discret « Administration » vers /admin, comme les autres liens ; axe', async () => {
    const lien = racine.querySelector<HTMLAnchorElement>('footer a[href="/admin"]');
    expect(lien?.textContent?.trim()).toBe('Administration');
    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);
  });

  it('pied complet : sections, CV (PDF, Réseaux, DevOps en ligne) et contact', () => {
    const liens = Array.from(racine.querySelectorAll('footer a')).map((a) => a.getAttribute('href'));
    expect(liens).toEqual(expect.arrayContaining(['/#domaines', '/#projets', '/#parcours', '/#contact', '/api/cv', '/cv', '/cv/devops']));
    expect(racine.querySelector('footer a[href^="mailto:"]')).not.toBeNull();
    expect(racine.querySelector('footer a[href^="https://www.linkedin.com"]')).not.toBeNull();
    expect(racine.querySelector('footer nav[aria-label="Explorer"]')).not.toBeNull();
  });
});
