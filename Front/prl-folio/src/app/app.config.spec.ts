import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter } from 'rxjs';
import { appConfig } from './app.config';

describe('appConfig (routeur)', () => {
  it('re-cliquer la même ancre relance la navigation sans recréer l\'accueil', async () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    let fins = 0;
    router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => fins++);

    const accueil = await harness.navigateByUrl('/#projets');
    await harness.navigateByUrl('/#projets');

    expect(fins).toBe(2);
    expect(harness.routeDebugElement?.componentInstance).toBe(accueil);
  });
});
