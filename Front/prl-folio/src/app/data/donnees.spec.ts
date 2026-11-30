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
      // Le CV la range dans les « Formations complémentaires » : une préparation, pas un diplôme ni une certification.
      expect(e.categorie).toBe('formation-complementaire');
      expect(e.titre).toMatch(/préparation/);
    });
    expect(JSON.stringify({ PROFIL, DOMAINES, PROJETS, PARCOURS })).not.toMatch(/certifié|certification (MikroTik|MTCNA|MTCRE)/i);
  });

  it('« 100 % MikroTik » vise le cœur de réseau, la radio reste Ubiquiti', () => {
    const textes = JSON.stringify({ PROFIL, DOMAINES, PROJETS, PARCOURS }).match(/"[^"]*100\s%\sMikroTik[^"]*"/g) ?? [];
    expect(textes.length).toBeGreaterThan(0);
    textes.forEach(t => expect(t).toMatch(/[Cc]œur de réseau 100\s% MikroTik.*Ubiquiti/));
  });

  it('Orange Guinée est une expérience professionnelle, pas un stage', () => {
    const orange = PARCOURS.find(e => e.organisation === 'Orange Guinée');
    expect(orange?.categorie).toBe('experience');
    expect(orange?.titre).toBe('Monitoring des services et du réseau');
  });

  it("le domaine Systèmes s'appuie sur une preuve en production (AGA)", () => {
    expect(DOMAINES.find(d => d.id === 'systemes')?.preuves).toContain('aga');
  });

  it("Gestion RH, application interne, n'annonce aucune exploitation", () => {
    expect(trouverProjet('gestion-rh')?.exploitation).toEqual([]);
  });

  it('seuls AGA et MyANSG (déployés en production) ont un schéma de déploiement', () => {
    expect(PROJETS.filter(p => p.architecture).map(p => p.slug)).toEqual(['aga', 'ansg']);
  });

  it('aucun numéro de téléphone dans les données', () => {
    const tout = JSON.stringify({ PROFIL, DOMAINES, PROJETS, PARCOURS });
    expect(tout).not.toMatch(/\+224|626\s?33/);
  });
});
