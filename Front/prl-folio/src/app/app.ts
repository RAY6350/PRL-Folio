import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { mesurerLesVues } from './api/mesure-vues';
import { Entete } from './mise-en-page/entete';
import { Pied } from './mise-en-page/pied';

const estAdmin = (url: string) => url.startsWith('/admin');

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Entete, Pied],
  templateUrl: './app.html',
  host: { class: 'flex min-h-dvh flex-col' },
})
export class App {
  /** Page d'administration affichée. Valeur initiale lue dans l'adresse : sous /admin, l'en-tête public n'est jamais créé. */
  protected readonly admin = toSignal(
    inject(Router).events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => estAdmin(e.urlAfterRedirects)),
    ),
    { initialValue: estAdmin(inject(Location).path()) },
  );

  constructor() {
    mesurerLesVues();
  }
}
