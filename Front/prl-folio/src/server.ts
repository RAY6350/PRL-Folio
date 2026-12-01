import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

// En-têtes de sécurité que posait le nginx de la v1, sur toutes les réponses.
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

// Moteurs de recherche : robots.txt et sitemap.xml, construits avec l'origine de la requête (domaine non figé)
// et la liste des projets publiés. Hôte vérifié contre NG_ALLOWED_HOSTS, comme pour le rendu Angular.
const API = process.env['API_INTERNE_URL'] ?? 'http://localhost:8080';
const hotesAutorises = (process.env['NG_ALLOWED_HOSTS'] ?? 'localhost').split(',').map((h) => h.trim()).filter(Boolean);
function origineDe(req: express.Request): string | null {
  const hote = (req.headers.host ?? '').split(':')[0];
  if (!hotesAutorises.includes(hote)) return null;
  const proto = process.env['NG_TRUST_PROXY_HEADERS']?.includes('x-forwarded-proto')
    ? String(req.headers['x-forwarded-proto'] ?? req.protocol).split(',')[0].trim()
    : req.protocol;
  return `${proto === 'https' ? 'https' : 'http'}://${req.headers.host}`;
}

app.get('/robots.txt', (req, res) => {
  const origine = origineDe(req);
  if (!origine) return void res.sendStatus(400);
  res.type('text/plain').set('Cache-Control', 'public, max-age=86400')
    .send(`User-agent: *
Allow: /
Disallow: /admin

Sitemap: ${origine}/sitemap.xml
`);
});

app.get('/sitemap.xml', async (req, res) => {
  const origine = origineDe(req);
  if (!origine) return void res.sendStatus(400);
  try {
    const reponse = await fetch(`${API}/api/public/projets`, { signal: AbortSignal.timeout(5000) });
    if (!reponse.ok) throw new Error(String(reponse.status));
    const projets = (await reponse.json()) as { slug: string }[];
    const slugs = projets.map((p) => encodeURIComponent(p.slug));
    // Pages françaises puis leurs versions anglaises (/en).
    const adresses = ['/', ...slugs.map((s) => `/projets/${s}`), '/en', ...slugs.map((s) => `/en/projects/${s}`)];
    const lignes = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...adresses.map((a) => `  <url><loc>${origine}${a}</loc></url>`),
      '</urlset>',
      '',
    ];
    res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(lignes.join('\n'));
  } catch {
    res.sendStatus(503);
  }
});

// Administration : jamais indexée, même par un robot qui n'exécute pas le JavaScript (la balise meta robots
// n'est posée que côté navigateur).
app.use('/admin', (_req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});

/**
 * Fichiers du navigateur. Les fichiers produits par Angular ont une empreinte dans leur nom
 * (ils ne changent jamais) : cache d'un an, immuable. Le reste de public/ (favicon) n'en a pas :
 * un même nom peut changer de contenu, donc 7 jours seulement. Images et CV viennent de l'API.
 */
app.use(
  express.static(browserDistFolder, {
    index: false,
    redirect: false,
    setHeaders: (res, chemin) => {
      res.setHeader(
        'Cache-Control',
        /\.(js|css|woff2)$/i.test(chemin) ? 'public, max-age=31536000, immutable' : 'public, max-age=604800',
      );
    },
  }),
);

/**
 * Toutes les autres requêtes : rendu de l'application Angular. Le HTML dépend du contenu de l'API,
 * modifiable à tout moment depuis l'administration : no-cache (le navigateur revalide à chaque visite).
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => {
      if (!response) return next();
      response.headers.set('Cache-Control', 'no-cache');
      return writeResponseToNodeResponse(response, res);
    })
    .catch(next);
});

/**
 * Démarre le serveur si ce module est le point d'entrée. Port : variable PORT, sinon 4000.
 */
if (isMainModule(import.meta.url)) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }
    console.log(`Serveur Node Express à l'écoute sur http://localhost:${port}`);
  });
}

/**
 * Gestionnaire utilisé par le CLI Angular (serveur de développement et build).
 */
export const reqHandler = createNodeRequestHandler(app);
