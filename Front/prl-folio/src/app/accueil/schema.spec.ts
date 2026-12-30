import { Diagramme, hauteur } from './schema';
import { hebergement, lab, reseau } from './schemas';

const tous = (['fr', 'en'] as const).flatMap((l) => [
  reseau(l), hebergement(l),
  ...['lab-active-directory', 'lab-supervision-linux', 'lab-mikrotik-cisco'].map((s) => lab(s, l)!),
]);

describe('Schémas', () => {
  it('chaque liaison relie deux boîtes existantes et chaque boîte tient dans le cadre sans en chevaucher une autre', () => {
    for (const d of tous as Diagramme[]) {
      const ids = d.noeuds.map((n) => n.id);
      d.liens.forEach((l) => expect(ids).toEqual(expect.arrayContaining([l.de, l.a])));
      d.noeuds.forEach((a, i) => {
        expect(a.x + a.l).toBeLessThanOrEqual(d.largeur);
        expect(a.y + hauteur(a)).toBeLessThanOrEqual(d.hauteur);
        d.noeuds.slice(i + 1).forEach((b) =>
          expect(a.x + a.l <= b.x || b.x + b.l <= a.x || a.y + hauteur(a) <= b.y || b.y + hauteur(b) <= a.y).toBe(true),
        );
      });
    }
  });

  it('pas de schéma pour un lab inconnu', () => {
    expect(lab('autre', 'fr')).toBeUndefined();
  });
});
