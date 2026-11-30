import { Component } from '@angular/core';

@Component({
  selector: 'app-ce-site',
  template: `
    <section id="ce-site" tabindex="-1" aria-labelledby="titre-ce-site" class="border-t border-trait outline-none">
      <div class="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-2 md:items-center">
        <div>
          <h2 id="titre-ce-site" class="text-[1.563rem] font-semibold tracking-tight">Ce site</h2>
          <p class="mt-4 text-discret">
            Ce portfolio tourne dans des conteneurs sur mon VPS : un front Angular avec rendu serveur sous Node, une API
            Spring Boot et une base PostgreSQL. Chaque mise à jour suit le même chemin :
          </p>
          <ol class="mt-4 list-decimal space-y-2 pl-5">
            <li><code class="text-[0.95em]">git push</code> sur la branche principale.</li>
            <li>GitHub Actions teste le front et l'API, puis construit deux images Docker.</li>
            <li>Les images sont publiées sur GitHub Container Registry (GHCR).</li>
            <li>
              Sur le VPS, la base est sauvegardée (avant chaque mise à jour, et chaque nuit), puis seuls les conteneurs
              du portfolio sont remplacés (docker compose pull).
            </li>
            <li>
              Le nginx déjà en place reçoit le trafic HTTPS : il transmet les pages au front et /api à l'API, qui
              s'appuie sur PostgreSQL.
            </li>
          </ol>
        </div>
        <svg
          viewBox="0 0 320 480"
          role="img"
          aria-labelledby="schema-ce-site"
          aria-describedby="schema-ce-site-desc"
          class="mx-auto w-full max-w-xs text-[14px]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <title id="schema-ce-site">Déploiement : git push, GitHub Actions, GHCR, puis le VPS, avec nginx, le front, l'API et PostgreSQL.</title>
          <desc id="schema-ce-site-desc">GitHub Actions teste le front et l'API et construit deux images, publiées sur GHCR ; le VPS les récupère par docker compose pull. Sur le VPS, nginx (TLS) transmet les pages au front Node (rendu serveur) et /api à l'API Spring Boot ; le front interroge aussi l'API, qui utilise PostgreSQL. La base est sauvegardée avant chaque mise à jour et chaque nuit.</desc>
          <defs>
            <marker id="fleche-ce-site" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0L10 5L0 10z" class="fill-accent" />
            </marker>
          </defs>
          <g class="fill-surface stroke-trait" stroke-width="1.5">
            <rect x="40" y="8" width="240" height="40" rx="4" />
            <rect x="40" y="72" width="240" height="52" rx="4" />
            <rect x="40" y="148" width="240" height="52" rx="4" />
            <rect x="10" y="224" width="300" height="248" rx="4" stroke-dasharray="5 4" />
            <rect x="70" y="250" width="180" height="40" rx="4" />
            <rect x="22" y="322" width="124" height="52" rx="4" />
            <rect x="174" y="322" width="124" height="52" rx="4" />
            <rect x="22" y="402" width="124" height="40" rx="4" />
            <rect x="174" y="402" width="124" height="40" rx="4" />
          </g>
          <g class="stroke-accent" stroke-width="2" marker-end="url(#fleche-ce-site)">
            <path d="M160 48V70" />
            <path d="M160 124V146" />
            <!-- Les images vont aux conteneurs, pas à nginx : le VPS les tire de GHCR. -->
            <path d="M160 200V222" />
            <path d="M110 290V320" />
            <path d="M210 290V320" />
            <path d="M146 348H172" />
            <path d="M236 374V400" />
            <path d="M174 422H148" />
          </g>
          <g class="fill-encre" text-anchor="middle">
            <text x="160" y="33" font-family="ui-monospace, monospace">git push</text>
            <text x="160" y="94" font-weight="600">GitHub Actions</text>
            <text x="160" y="170" font-weight="600">GHCR</text>
            <text x="160" y="275">nginx (TLS)</text>
            <text x="84" y="344">front Node</text>
            <text x="236" y="344">API</text>
            <text x="84" y="427">sauvegardes</text>
            <text x="236" y="427">PostgreSQL</text>
          </g>
          <g class="fill-discret" font-size="12" text-anchor="middle">
            <text x="160" y="113">tests front + API, 2 images</text>
            <text x="160" y="189">registre d'images</text>
            <text x="84" y="363">rendu serveur</text>
            <text x="236" y="363">Spring Boot</text>
            <text x="160" y="462">avant chaque mise à jour et chaque nuit</text>
          </g>
          <text x="168" y="216" class="fill-discret" font-size="12" font-family="ui-monospace, monospace">docker compose pull</text>
          <text x="20" y="242" class="fill-discret" font-size="12" font-weight="600">VPS</text>
        </svg>
      </div>
    </section>
  `,
})
export class CeSite {}
