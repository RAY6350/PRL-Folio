import { Component } from '@angular/core';

type Mode = 'auto' | 'manuel';
interface Etape { titre: string; detail: string; mode: Mode; code?: string; }

// Chaîne réelle de ce portfolio (voir .github/workflows et deploiement/) : rien d'inventé.
const ETAPES: Etape[] = [
  { titre: 'Git push', detail: 'Je pousse sur la branche principale.', mode: 'manuel', code: 'git push origin main' },
  { titre: 'GitHub Actions', detail: 'Lancé à chaque push sur main.', mode: 'auto' },
  { titre: 'Tests du front et de l\'API', detail: 'Vitest (Angular) et JUnit (Spring Boot). Un test en échec arrête tout.', mode: 'auto' },
  { titre: 'Images Docker', detail: 'Deux images : le front Node (rendu serveur) et l\'API Spring Boot.', mode: 'auto' },
  { titre: 'GitHub Container Registry', detail: 'Publication des deux images, étiquetées par commit.', mode: 'auto' },
  { titre: 'Récupération sur le VPS', detail: 'Connexion SSH avec une clé limitée à une seule commande.', mode: 'auto', code: 'docker compose pull' },
  { titre: 'Déploiement Docker Compose', detail: 'Seuls les conteneurs du portfolio sont remplacés. Si l\'API ne démarre pas, le déploiement échoue.', mode: 'auto', code: 'docker compose up -d --wait' },
  { titre: 'En service', detail: 'nginx (TLS) → front Node → API Spring Boot → PostgreSQL.', mode: 'auto' },
  { titre: 'Sauvegardes de la base', detail: 'Avant chaque mise à jour et chaque nuit ; restauration par script.', mode: 'auto' },
];

const MANUEL = [
  'Préparer le VPS : utilisateur de déploiement, DNS, certificat TLS.',
  'Activer le déploiement automatique (variable GitHub).',
  'Restaurer une sauvegarde, si besoin, avec le script prévu.',
];

@Component({
  selector: 'app-ce-site',
  template: `
    <section id="ce-site" tabindex="-1" aria-labelledby="titre-ce-site" class="bg-nuit text-slate-300 outline-none">
      <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 id="titre-ce-site" class="text-3xl font-bold text-white sm:text-4xl">Architecture &amp; pipeline CI/CD</h2>
        <p class="mt-4 max-w-3xl text-lg text-white">
          En bref : je modifie le site sur mon PC et je l'envoie sur GitHub. Tout le reste — tests, construction,
          mise en ligne et sauvegardes — se fait automatiquement, sans que j'aie à me connecter au serveur.
        </p>
        <p class="mt-3 max-w-3xl">
          Ce site tourne sur mon VPS, dans des conteneurs Docker : un front Angular (rendu serveur sous Node), une API
          Spring Boot et une base PostgreSQL. Voici ce qui se passe à chaque mise à jour.
        </p>

        <ul class="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm" aria-label="Légende">
          <li class="inline-flex items-center gap-2"><span aria-hidden="true" class="inline-block size-2.5 rounded-full bg-cyan"></span>Automatisé</li>
          <li class="inline-flex items-center gap-2"><span aria-hidden="true" class="inline-block size-2.5 rounded-full border-2 border-amber-300"></span>Manuel</li>
        </ul>

        <ol class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (etape of etapes; track etape.titre; let i = $index) {
            <li class="apparition relative rounded-xl border border-white/10 bg-white/[0.04] p-5">
              <div class="flex items-center justify-between gap-3">
                <span class="font-mono text-sm text-cyan">{{ (i + 1).toString().padStart(2, '0') }}</span>
                <span class="inline-flex items-center gap-1.5 text-xs">
                  @if (etape.mode === 'auto') {
                    <span aria-hidden="true" class="inline-block size-2 rounded-full bg-cyan"></span>Automatisé
                  } @else {
                    <span aria-hidden="true" class="inline-block size-2 rounded-full border-2 border-amber-300"></span>Manuel
                  }
                </span>
              </div>
              <h3 class="mt-3 font-semibold text-white">{{ etape.titre }}</h3>
              <p class="mt-1 text-sm">{{ etape.detail }}</p>
              @if (etape.code) {
                <p class="mt-3"><code class="rounded bg-black/30 px-2 py-1 text-[0.8rem] text-cyan">$ {{ etape.code }}</code></p>
              }
            </li>
          }
        </ol>

        <div class="mt-12 grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <h3 class="text-xl font-semibold text-white">Opérations manuelles</h3>
            <p class="mt-2 text-sm">Faites une seule fois, à la main :</p>
            <ul class="mt-4 space-y-2">
              @for (op of manuel; track op) {
                <li class="relative pl-5 before:absolute before:left-0 before:top-[0.6em] before:size-2 before:rounded-full before:border-2 before:border-amber-300">{{ op }}</li>
              }
            </ul>
          </div>

          <svg viewBox="0 0 520 330" role="img" aria-labelledby="schema-ce-site" aria-describedby="schema-ce-site-desc"
            class="w-full text-[14px]" xmlns="http://www.w3.org/2000/svg">
            <title id="schema-ce-site">Chaîne complète : de mon PC à GitHub, GitHub Actions et GHCR, puis le VPS : nginx, le front, l'API, PostgreSQL et les sauvegardes.</title>
            <desc id="schema-ce-site-desc">Je pousse le code de mon PC vers GitHub. GitHub Actions teste le front et l'API et construit deux images, publiées sur GHCR. Le VPS les récupère par docker compose pull. Sur le VPS, nginx (TLS) transmet les pages au front Node (rendu serveur) et /api à l'API Spring Boot ; le front interroge aussi l'API, qui utilise PostgreSQL. La base est sauvegardée avant chaque mise à jour et chaque nuit, et se restaure par script.</desc>
            <defs>
              <marker id="fleche-ce-site" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0 0L10 5L0 10z" fill="#06b6d4" />
              </marker>
            </defs>
            <g fill="rgb(255 255 255 / 0.06)" stroke="rgb(255 255 255 / 0.25)" stroke-width="1.5">
              <rect x="4" y="8" width="104" height="52" rx="8" />
              <rect x="140" y="8" width="104" height="52" rx="8" />
              <rect x="276" y="8" width="104" height="52" rx="8" />
              <rect x="412" y="8" width="104" height="52" rx="8" />
            </g>
            <rect x="2" y="102" width="516" height="226" rx="12" fill="none" stroke="rgb(255 255 255 / 0.15)" stroke-dasharray="5 4" />
            <text x="18" y="126" fill="#94a3b8" font-size="12" font-weight="600">VPS · Docker Compose</text>
            <g fill="rgb(255 255 255 / 0.06)" stroke="rgb(255 255 255 / 0.25)" stroke-width="1.5">
              <rect x="18" y="194" width="110" height="52" rx="8" />
              <rect x="168" y="150" width="150" height="52" rx="8" />
              <rect x="168" y="240" width="150" height="52" rx="8" />
              <rect x="362" y="240" width="140" height="52" rx="8" />
              <rect x="362" y="150" width="140" height="52" rx="8" />
            </g>
            <g stroke="#06b6d4" stroke-width="2" fill="none" marker-end="url(#fleche-ce-site)">
              <path d="M108 34H138" />
              <path d="M244 34H274" />
              <path d="M380 34H410" />
              <path d="M464 60V100" />
              <path d="M128 212L166 182" />
              <path d="M128 228L166 260" />
              <path d="M243 202V238" />
              <path d="M318 266H360" />
              <path d="M432 240V204" />
            </g>
            <g fill="#ffffff" text-anchor="middle" font-weight="600">
              <text x="56" y="31">Mon PC</text>
              <text x="192" y="31">GitHub</text>
              <text x="328" y="31">Actions</text>
              <text x="464" y="31">GHCR</text>
              <text x="73" y="218">nginx</text>
              <text x="243" y="174">Front Node</text>
              <text x="243" y="264">API</text>
              <text x="432" y="264">PostgreSQL</text>
              <text x="432" y="174">Sauvegardes</text>
            </g>
            <g fill="#94a3b8" font-size="12" text-anchor="middle">
              <text x="56" y="48">git push</text>
              <text x="192" y="48">dépôt</text>
              <text x="328" y="48">tests + build</text>
              <text x="464" y="48">2 images</text>
              <text x="73" y="234">TLS</text>
              <text x="243" y="190">rendu serveur</text>
              <text x="243" y="280">Spring Boot</text>
              <text x="432" y="280">base de données</text>
              <text x="432" y="190">+ restauration</text>
              <text x="452" y="86" text-anchor="end">docker compose pull</text>
            </g>
          </svg>
        </div>
      </div>
    </section>
  `,
})
export class CeSite {
  protected readonly etapes = ETAPES;
  protected readonly manuel = MANUEL;
}
