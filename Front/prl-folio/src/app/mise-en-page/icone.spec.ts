import { TestBed } from '@angular/core/testing';
import { Icone } from './icone';

describe('Icone', () => {
  it('rend un SVG décoratif (caché des lecteurs d\'écran) avec les formes de l\'icône', async () => {
    const fixture = TestBed.createComponent(Icone);
    fixture.componentRef.setInput('nom', 'reseau');
    fixture.componentRef.setInput('taille', 28);
    await fixture.whenStable();
    const hote = fixture.nativeElement as HTMLElement;
    const svg = hote.querySelector('svg')!;
    expect(hote.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('width')).toBe('28');
    expect(svg.querySelectorAll('rect').length).toBe(3);
    expect(svg.querySelectorAll('path').length).toBe(2);
  });
});
