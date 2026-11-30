import { DOMAINES } from './domaines';
import { PARCOURS } from './parcours';
import { PROFIL } from './profil';
import { PROJETS, trouverProjet } from './projets';

describe('Données du portfolio', () => {
  it('les slugs de projets sont uniques et en kebab-case', () => {
    const slugs = PROJETS.map(p => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    slugs.forEach(s => expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/));
  });

  it('chaque projet en ligne a au moins une capture, et chaque capture un texte alternatif', () => {
    const enLigne = PROJETS.filter(p => p.type === 'production' && p.lien !== null);
    expect(enLigne.length).toBeGreaterThan(0);
    enLigne.forEach(p => expect(p.captures.length).toBeGreaterThan(0));
    PROJETS.flatMap(p => p.captures).forEach(c => expect(c.alt.trim()).not.toBe(''));
  });

  it('les liens en ligne sont en https et Gestion RH n\'en a pas', () => {
    PROJETS.filter(p => p.lien).forEach(p => expect(p.lien).toMatch(/^https:\/\//));
    expect(trouverProjet('gestion-rh')?.lien).toBeNull();
  });

  it('chaque preuve d\'un domaine pointe vers un projet existant', () => {
    DOMAINES.flatMap(d => d.preuves).forEach(s => expect(trouverProjet(s)).toBeDefined());
  });

  it('chaque étape du parcours a un lieu et une période', () => {
    PARCOURS.forEach(e => {
      expect(e.lieu.trim()).not.toBe('');
      expect(e.periode.trim()).not.toBe('');
    });
  });

  it('MTCNA et MTCRE ne sont jamais présentés comme des certifications obtenues', () => {
    const mikrotik = PARCOURS.filter(e => /MTCNA|MTCRE/.test(JSON.stringify(e)));
    expect(mikrotik.length).toBeGreaterThan(0);
    mikrotik.forEach(e => {
      expect(e.categorie).toBe('formation');
      expect(e.titre).toMatch(/préparation/);
    });
    expect(JSON.stringify({ PROFIL, DOMAINES, PROJETS, PARCOURS })).not.toMatch(/certifié|certification (MikroTik|MTCNA|MTCRE)/i);
  });

  it('« 100 % MikroTik » vise le cœur de réseau, la radio reste Ubiquiti', () => {
    const textes = JSON.stringify({ PROFIL, DOMAINES, PROJETS, PARCOURS }).match(/"[^"]*100\s%\sMikroTik[^"]*"/g) ?? [];
    expect(textes.length).toBeGreaterThan(0);
    textes.forEach(t => expect(t).toMatch(/[Cc]œur de réseau 100\s% MikroTik.*Ubiquiti/));
  });

  it('aucun numéro de téléphone dans les données', () => {
    const tout = JSON.stringify({ PROFIL, DOMAINES, PROJETS, PARCOURS });
    expect(tout).not.toMatch(/\+224|626\s?33/);
  });
});
