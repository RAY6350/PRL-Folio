import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { PROFIL } from './profil';
import { PROJETS } from './projets';

describe('Médias', () => {
  it('chaque fichier référencé existe dans public/', () => {
    const chemins = [PROFIL.cv, PROFIL.photo.src, ...PROJETS.flatMap(p => p.captures.map(c => c.src))];
    chemins.forEach(c => expect(existsSync(join(process.cwd(), 'public', c.replace(/^\//, '')))).toBe(true));
  });
});
