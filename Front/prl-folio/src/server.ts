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
