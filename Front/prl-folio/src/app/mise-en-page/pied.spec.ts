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
    const lien = racine.querySelector<HTMLAnchorElement>('footer li a[href="/admin"]');
    expect(lien?.textContent?.trim()).toBe('Administration');
    expect(lien?.className).toBe(racine.querySelector('footer li a')!.className);
    const { violations } = await axe.run(racine);
    expect(violations.map((v) => v.id)).toEqual([]);
  });
});
