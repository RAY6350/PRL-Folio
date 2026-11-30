import { Component } from '@angular/core';

@Component({
  selector: 'app-ce-site',
  template: `
    <section id="ce-site" tabindex="-1" aria-labelledby="titre-ce-site" class="border-t border-trait outline-none">
      <div class="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-2 md:items-center">
        <div>
          <h2 id="titre-ce-site" class="text-[1.563rem] font-semibold tracking-tight">Ce site</h2>
          <p class="mt-4 text-discret">
            Ce portfolio est un site statique pré-rendu, servi par nginx dans un conteneur sur mon VPS. Chaque mise à jour
            suit le même chemin :
          </p>
          <ol class="mt-4 list-decimal space-y-2 pl-5">
            <li><code class="text-[0.95em]">git push</code> sur la branche principale.</li>
            <li>GitHub Actions lance les tests, construit le site et l'image Docker.</li>
            <li>L'image est publiée sur GitHub Container Registry (GHCR).</li>
            <li>Sur le VPS, seul le conteneur prl-folio est mis à jour (docker compose pull) ; le nginx déjà en place reçoit le trafic HTTPS et le transmet au conteneur.</li>
          </ol>
        </div>
        <svg
          viewBox="0 0 320 400"
          role="img"
          aria-labelledby="schema-ce-site"
          class="mx-auto w-full max-w-xs text-[14px]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <title id="schema-ce-site">Déploiement : git push, puis GitHub Actions, puis l'image sur GHCR, que le VPS récupère par docker compose pull pour le conteneur prl-folio. Sur le VPS, nginx reçoit le trafic HTTPS et le transmet au conteneur.</title>
          <defs>
            <marker id="fleche-ce-site" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0L10 5L0 10z" class="fill-accent" />
            </marker>
          </defs>
          <g class="fill-surface stroke-trait" stroke-width="1.5">
            <rect x="40" y="8" width="240" height="44" rx="4" />
            <rect x="40" y="80" width="240" height="52" rx="4" />
            <rect x="40" y="160" width="240" height="52" rx="4" />
            <rect x="20" y="240" width="280" height="152" rx="4" stroke-dasharray="5 4" />
            <rect x="40" y="272" width="180" height="40" rx="4" />
            <rect x="40" y="338" width="240" height="40" rx="4" />
          </g>
          <g class="stroke-accent" stroke-width="2" marker-end="url(#fleche-ce-site)">
            <path d="M160 52V78" />
            <path d="M160 132V158" />
            <!-- L'image va au conteneur, pas à nginx : le VPS la tire de GHCR. -->
            <path d="M255 212V336" />
            <path d="M130 312V336" />
          </g>
          <g class="fill-encre" text-anchor="middle">
            <text x="160" y="35" font-family="ui-monospace, monospace">git push</text>
            <text x="160" y="102" font-weight="600">GitHub Actions</text>
            <text x="160" y="182" font-weight="600">GHCR</text>
            <text x="130" y="297">nginx (reverse proxy)</text>
            <text x="160" y="363">conteneur prl-folio</text>
          </g>
          <g class="fill-discret" font-size="12" text-anchor="middle">
            <text x="160" y="121">tests, build, image Docker</text>
            <text x="160" y="201">registre d'images</text>
          </g>
          <text x="247" y="232" class="fill-discret" font-size="12" text-anchor="end" font-family="ui-monospace, monospace">docker compose pull</text>
          <text x="32" y="260" class="fill-discret" font-size="12" font-weight="600">VPS</text>
        </svg>
      </div>
    </section>
  `,
})
export class CeSite {}
