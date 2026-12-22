import { Component } from '@angular/core';
import { textes } from '../i18n/textes';

// Chaîne réelle de ce portfolio (voir .github/workflows et deploiement/) : rien d'inventé. Textes : i18n/textes.ts.
@Component({
  selector: 'app-ce-site',
  template: `
    <section id="ce-site" tabindex="-1" aria-labelledby="titre-ce-site" class="bg-nuit text-neutral-300 outline-none">
      <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 id="titre-ce-site" class="text-3xl font-bold text-white sm:text-4xl">{{ t().ceSite.titre }}</h2>
        <p class="mt-4 max-w-3xl text-lg text-white">{{ t().ceSite.enBref }}</p>
        <p class="mt-3 max-w-3xl">{{ t().ceSite.intro }}</p>

        <ul class="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm" [attr.aria-label]="t().ceSite.legende">
          <li class="inline-flex items-center gap-2"><span aria-hidden="true" class="inline-block size-2.5 rounded-full bg-cyan"></span>{{ t().ceSite.auto }}</li>
          <li class="inline-flex items-center gap-2"><span aria-hidden="true" class="inline-block size-2.5 rounded-full border-2 border-amber-300"></span>{{ t().ceSite.manuel }}</li>
        </ul>

        <ol class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (etape of t().ceSite.etapes; track etape.titre; let i = $index) {
            <li class="apparition relative rounded-xl border border-white/10 bg-white/[0.04] p-5">
              <div class="flex items-center justify-between gap-3">
                <span class="font-mono text-sm text-cyan">{{ (i + 1).toString().padStart(2, '0') }}</span>
                <span class="inline-flex items-center gap-1.5 text-xs">
                  @if (etape.mode === 'auto') {
                    <span aria-hidden="true" class="inline-block size-2 rounded-full bg-cyan"></span>{{ t().ceSite.auto }}
                  } @else {
                    <span aria-hidden="true" class="inline-block size-2 rounded-full border-2 border-amber-300"></span>{{ t().ceSite.manuel }}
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
            <h3 class="text-xl font-semibold text-white">{{ t().ceSite.operations }}</h3>
            <p class="mt-2 text-sm">{{ t().ceSite.uneFois }}</p>
            <ul class="mt-4 space-y-2">
              @for (op of t().ceSite.manuelles; track op) {
                <li class="relative pl-5 before:absolute before:left-0 before:top-[0.6em] before:size-2 before:rounded-full before:border-2 before:border-amber-300">{{ op }}</li>
              }
            </ul>
          </div>

          <svg viewBox="0 0 520 330" role="img" aria-labelledby="schema-ce-site" aria-describedby="schema-ce-site-desc"
            class="w-full text-[14px]" xmlns="http://www.w3.org/2000/svg">
            <title id="schema-ce-site">{{ t().ceSite.schema.titre }}</title>
            <desc id="schema-ce-site-desc">{{ t().ceSite.schema.description }}</desc>
            <defs>
              <marker id="fleche-ce-site" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0 0L10 5L0 10z" class="fill-cyan" />
              </marker>
            </defs>
            <g fill="rgb(255 255 255 / 0.06)" stroke="rgb(255 255 255 / 0.25)" stroke-width="1.5">
              <rect x="4" y="8" width="104" height="52" rx="8" />
              <rect x="140" y="8" width="104" height="52" rx="8" />
              <rect x="276" y="8" width="104" height="52" rx="8" />
              <rect x="412" y="8" width="104" height="52" rx="8" />
            </g>
            <rect x="2" y="102" width="516" height="226" rx="12" fill="none" stroke="rgb(255 255 255 / 0.15)" stroke-dasharray="5 4" />
            <text x="18" y="126" fill="#a1a1a1" font-size="12" font-weight="600">VPS · Docker Compose</text>
            <g fill="rgb(255 255 255 / 0.06)" stroke="rgb(255 255 255 / 0.25)" stroke-width="1.5">
              <rect x="18" y="194" width="110" height="52" rx="8" />
              <rect x="168" y="150" width="150" height="52" rx="8" />
              <rect x="168" y="240" width="150" height="52" rx="8" />
              <rect x="362" y="240" width="140" height="52" rx="8" />
              <rect x="362" y="150" width="140" height="52" rx="8" />
            </g>
            <g class="stroke-cyan" stroke-width="2" fill="none" marker-end="url(#fleche-ce-site)">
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
              <text x="56" y="31">{{ t().ceSite.schema.monPc }}</text>
              <text x="192" y="31">GitHub</text>
              <text x="328" y="31">Actions</text>
              <text x="464" y="31">GHCR</text>
              <text x="73" y="218">nginx</text>
              <text x="243" y="174">Front Node</text>
              <text x="243" y="264">API</text>
              <text x="432" y="264">PostgreSQL</text>
              <text x="432" y="174">{{ t().ceSite.schema.sauvegardes }}</text>
            </g>
            <g fill="#a1a1a1" font-size="12" text-anchor="middle">
              <text x="56" y="48">git push</text>
              <text x="192" y="48">{{ t().ceSite.schema.depot }}</text>
              <text x="328" y="48">tests + build</text>
              <text x="464" y="48">2 images</text>
              <text x="73" y="234">TLS</text>
              <text x="243" y="190">{{ t().ceSite.schema.rendu }}</text>
              <text x="243" y="280">Spring Boot</text>
              <text x="432" y="280">{{ t().ceSite.schema.base }}</text>
              <text x="432" y="190">{{ t().ceSite.schema.restauration }}</text>
              <text x="452" y="86" text-anchor="end">docker compose pull</text>
            </g>
          </svg>
        </div>
      </div>
    </section>
  `,
})
export class CeSite {
  protected readonly t = textes();
}
