import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Server },
  { path: 'projets/:slug', renderMode: RenderMode.Server },
  { path: 'cv', renderMode: RenderMode.Server },
  { path: 'cv/devops', renderMode: RenderMode.Server },
  { path: 'en/cv/devops', renderMode: RenderMode.Server },
  { path: 'en/cv', renderMode: RenderMode.Server },
  { path: 'en', renderMode: RenderMode.Server },
  { path: 'en/projects/:slug', renderMode: RenderMode.Server },
  { path: 'introuvable', renderMode: RenderMode.Server },
  // L'administration ne se rend que dans le navigateur (session, formulaires).
  { path: 'admin/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server },
];
