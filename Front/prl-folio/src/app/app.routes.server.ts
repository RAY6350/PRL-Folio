import { RenderMode, ServerRoute } from '@angular/ssr';
import { PROJETS } from './data/projets';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'projets/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => PROJETS.map((p) => ({ slug: p.slug })),
  },
  { path: 'introuvable', renderMode: RenderMode.Prerender },
  { path: '', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
