import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { mesurerLesVues } from './api/mesure-vues';
import { Entete } from './mise-en-page/entete';
import { Pied } from './mise-en-page/pied';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Entete, Pied],
  templateUrl: './app.html',
  host: { class: 'flex min-h-dvh flex-col' },
})
export class App {
  constructor() {
    mesurerLesVues();
  }
}
