# Astro starter kit

Astro 7 SSR template with React 19 islands, Strapi auth plumbing, PWA support, and Sentry. Vite+ (`vp`) is the toolchain. Bun is the package manager. Tests run through Vitest (`vp test`).

## Setup

```bash
cp .env.example .env   # then fill in the values
make install           # vp i + vp config
make dev               # Astro dev server at localhost:4321
```

`make install` installs dependencies and Git hooks. `make dev` runs `astro dev --host`. Do not use `vp dev`.

### Environment variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `STRAPI_URL` | Yes (prod) | `https://api.your-project.fr` | Base URL of the Strapi backend. The default lets `make build` succeed without a real backend. Set it for any real run. |
| `STRAPI_TOKEN` | Yes (prod) | `replace-me-with-a-strapi-api-token` | Strapi API token. The placeholder keeps the build green out of the box. Replace it before talking to a real backend. |
| `COOKIE_SIGNING_SECRET` | Yes | none | HMAC secret for session cookies, at least 32 characters (`openssl rand -hex 32`). `start.mjs` exits with code 1 at boot if this, `TURNSTILE_SITE_KEY` or `TURNSTILE_SECRET_KEY` is unset or blank, or if the secret is shorter, so a misconfigured deployment fails its release instead of answering `/api/health` and failing every sign-in. |
| `TURNSTILE_SITE_KEY` | Yes | none | Public key of the Cloudflare Turnstile widget. Read at runtime, so one image serves every environment. Prerendered pages make the build check every secret, so a build needs a value too, as for `COOKIE_SIGNING_SECRET`. `make verify` passes the test keys. |
| `TURNSTILE_SECRET_KEY` | Yes | none | Secret key of the same widget. The server checks every form token with it. |
| `TRUST_PROXY` | No | none (`cloudflare` in the Docker image) | `cloudflare` to rate-limit on `CF-Connecting-IP`. `1` or `forwarded` to use `X-Forwarded-For`. `none` or unset uses the socket address and ignores spoofable forwarded headers: behind a proxy, every visitor then shares one login bucket. |
| `PUBLIC_SENTRY_DSN` | No | none | Sentry DSN, read at build time and inlined in the client and server bundles. Empty keeps Sentry off. |
| `SENTRY_AUTH_TOKEN` | No | none | Build-time token for Sentry source-map upload. Pass it as a BuildKit secret, never as an image ARG or ENV. |
| `SENTRY_RELEASE` | No | none | Deployed git SHA, so errors map to the commit that introduced them. |
| `SENTRY_TRACES_SAMPLE_RATE` | No | `0.1` | Share of traces sent to Sentry, 0 to 1, read at build time for both SDKs. An empty or out-of-range value falls back to `0.1`. Keep it at or below `0.1`: the Sentry quota is shared by the whole organisation. |

The `STRAPI_*` defaults exist only so a fresh clone builds and boots without configuration. They point at no real backend. Auth and data calls fail until you set real values in `.env`.

## New project checklist

When you start a real project from this template:

- [ ] Rename the project: `name` in `package.json`.
- [ ] Set the canonical site URL: `site` in `astro.config.mjs` (and the `image.domains` / `remotePatterns` host).
- [ ] Fill `.env` from `.env.example`: `STRAPI_URL`, `STRAPI_TOKEN`, `COOKIE_SIGNING_SECRET`.
- [ ] Create a Turnstile widget in the Cloudflare dashboard with the project hostnames. Set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` at runtime.
- [ ] Wire Sentry: org/project in `astro.config.mjs`, `PUBLIC_SENTRY_DSN` as a build arg.
- [ ] Run `make install` once per clone so Git hooks (staged checks on commit, `make verify` on push) land in `.vite-hooks/`.
- [ ] Regenerate PWA assets from your own icon: `vp run generate-pwa-assets`.

## Project structure

```text
/
├── public/                 # Static assets (favicon, icons, PWA assets)
├── src/
│   ├── actions/            # Astro server actions (auth, password, user)
│   ├── assets/             # Imported assets (images, icons)
│   ├── components/         # React + Astro components
│   ├── data/               # Static data (menus, routes, cookie/user options)
│   ├── interfaces/         # Shared TypeScript types
│   ├── layouts/            # Astro layouts
│   ├── lib/                # Helpers (strapi client, cookies, session, PWA, cn)
│   ├── middleware/         # Astro middleware chain
│   ├── pages/              # Routes (file-based)
│   ├── stores/             # Client-side helpers (consent)
│   ├── styles/             # Tailwind + globals
│   ├── pwa.ts              # Service worker registration
│   └── sw.ts               # Service worker (workbox, injectManifest)
├── server/                 # Production HTTP server (security headers, precompressed files, SIGTERM drain)
├── scripts/                # check-test-portability.sh (run by `make verify`)
├── docs/                   # Error handling notes
├── tools/oxlint/           # Vendored lint plugins (anti-slop, no-comments)
├── .vite-hooks/            # Git hooks (pre-commit, pre-push)
├── .github/workflows/      # versionning.yml (semantic-release)
├── tests/                  # Vitest suite (`vp test`), e2e golden paths in tests/e2e
├── e2e.config.ts           # e2e runner config (`vp run test:e2e`)
├── Makefile                # install, hooks, dev, check, test, verify, build
├── astro.config.mjs
├── vite.config.ts          # Vite+ (`vp`) config. Lint, fmt, typecheck.
├── pwa-assets.config.ts    # PWA asset generation preset
├── start.mjs               # Production entry (`bun ./start.mjs`)
├── tsconfig.json
└── Dockerfile              # Production multi-stage build (bun)
```

Astro looks for `.astro` or `.md` files in `src/pages/`. Each page is a route based on its file name.

## Commands

Type `make` (or `make help`) to list targets.

| Command | Action |
|---------|--------|
| `make install` | Install dependencies (`vp i`) and Git hooks (`vp config`) |
| `make hooks` | Reinstall Git hooks only (`vp config`) |
| `make dev` | Dev server at `localhost:4321` (`astro dev --host`) |
| `make check` | Oxlint + Oxfmt + tsgo (`vp check`) |
| `make test` | Run all tests (`vp test`) |
| `make verify` | Pre-push gate: `astro sync`, `vp check`, `astro check`, tests, build |
| `vp run test:e2e` | e2e golden paths against a stub Strapi (`tests/e2e`) |
| `make build` | Production build to `./dist/` (`astro build`) |
| `make preview` | Preview the production build (`astro preview`) |
| `vp run generate-pwa-assets` | Generate PWA icons/splash from `public/icon.png` |
| `vp check --fix` | Same as `make check`, with auto-fix |

The test script is `vp test`. Tests import from `vitest`. The Makefile target is `vp test`, not `vp run test`.

The E2E suite in `tests/e2e` runs through the [e2e](https://e2e.tester.army) runner, not Vitest. Run `vp run test:e2e`. The runner starts `tests/e2e/serve.sh`, which starts the Bun stub Strapi on port 41337, builds the app (skipped with `E2E_PREBUILT=1`, which the pre-push hook sets after `make verify` built it) and serves it on port 44321. No real Strapi is needed and, once Chromium is downloaded on the first run, no network: a stand-in replaces Turnstile's widget script and siteverify (`tests/e2e/turnstile.ts`, `tests/e2e/siteverify-stub.ts`). Three workers run the files. `vp run test:e2e:ci` skips the `agent`-tagged test, whose `agent.act` steps need a model login (`bunx e2e login spacexai`). Every test ends with a page-error guard (`tests/e2e/fixtures.ts`): it fails on `console.error`, uncaught errors, failed same-origin loads (HTTP 4xx/5xx) and CSP violations, and a test that expects one pushes a pattern onto `allowedPageErrors`. Results land in `.e2e/report.json`, failure traces and screenshots in `.e2e/artifacts/`, the app log in `.e2e/logs/app.log`.

## Bot protection (Turnstile)

Every public form carries a [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) widget: login, register, mail confirmation, forgot password, the resend page and reset password. The widget is a managed one with explicit rendering and `appearance: 'interaction-only'`: most visitors pass in the background and never see it, and it takes no room in the form until Cloudflare asks for a click. It fills a `cf-turnstile-response` field and renews an expired token on its own (`refresh-expired: 'auto'`).

A submit made before the token exists is held, never posted without it. A line under the widget tells the visitor what happens:

| Widget | What the visitor sees |
| --- | --- |
| Challenge still running | "Vérification anti-robot en cours…", then the form sends itself when the token arrives |
| Cloudflare asks for a click | The checkbox and "Cochez la case ci-dessus pour envoyer le formulaire.", then the form sends itself once it is ticked |
| No token after 8 seconds | The submit is dropped with a notice to retry, and the button stays usable |
| Challenge failed | A failure notice. Turnstile retries on its own, and the next submit resets the widget |
| Script blocked (content blocker, network) | A notice asking to disable the blocker or reload the page |
 The action verifies the token with Cloudflare's siteverify endpoint before it calls Strapi. It fails closed: a missing or refused token answers `FORBIDDEN`, and an unreachable or misconfigured siteverify answers `SERVICE_UNAVAILABLE` and logs the cause.

Forms behind a login (profile, dashboard) are not covered.

To protect a new public form:

1. Put `<Turnstile />` (`@components/site/global/input/Turnstile.astro`) inside the `<form>`, before the submit button.
2. Spread `...turnstile` (`@actions/schema/turnstile`) into the form's Zod schema.
3. Call `await assertTurnstile(context, input['cf-turnstile-response'])` (`@lib/turnstile`) in the action handler, after the rate limit and before any Strapi call.

Keep the page server-rendered (the default). A prerendered page would carry the build's site key in its HTML.

Local development and tests use Cloudflare's test keys, pre-filled in `.env.example`. The site key `1x00000000000000000000AA` with the secret `1x0000000000000000000000000000000AA` always passes. The site key `2x00000000000000000000AB` always blocks, the site key `3x00000000000000000000FF` always asks for a click (the widget then shows), and the secret `2x0000000000000000000000000000000AA` always fails.

The production server sets a Content Security Policy on every response (`server/securityHeaders.ts`). It already allows `https://challenges.cloudflare.com`. Edit it there when you add origins.

## Checks

There is no CI workflow. Checks run on your machine in the `pre-push` Git hook (`.vite-hooks/pre-push`): `make verify` first, then the e2e suite (`vp run test:e2e:ci`) when the push touches app code. A push that only changes docs or Markdown skips the gate. Hooks install themselves with the dependencies (`prepare` runs `vp config`); `make hooks` reinstalls them; projects started from this template inherit them. `git push --no-verify` bypasses the gate once.

`make verify` runs `astro sync`, `vp check`, `astro check`, `vp test run`, the test portability guard (`scripts/check-test-portability.sh`) and `make build`, with dummy `STRAPI_*` and `COOKIE_SIGNING_SECRET` values, so it needs no `.env`. Releases stay on GitHub: `.github/workflows/versionning.yml` runs semantic-release on `ubuntu-latest`.

## Toolchain

- **Façade**: Vite+ (`vp` / `vpx`). Type `vp` in this repo. Do not type `npm i` / `npx` / `bun add`.
- **Package manager**: bun (`bun.lock`)
- **Quality**: Oxlint + Oxfmt + tsgo via `vp check`. Vendored [anti-slop](https://github.com/dmmulroy/anti-slop). Tailwind also uses `@shadcn/lint` and npm `cn`. Comments are linted by the vendored `tools/oxlint/no-comments` (English only, no commented-out code, no caller lists, suppressions name a reason).
- **Git hooks**: `.vite-hooks/` (`make install` or `vp config`)
- **State**: React `useState` per island (Zustand v5 only for state shared between islands)
- **API**: Strapi (`STRAPI_URL` / `STRAPI_TOKEN`)
- **Commits**: Conventional Commits (`cz` / `ga`)

## Monitoring

Error monitoring via Sentry (`@sentry/astro`, prod-only). The DSN comes from `PUBLIC_SENTRY_DSN` at build time (empty keeps Sentry off); set the org/project in `astro.config.mjs`. Source maps and release tagging need `SENTRY_AUTH_TOKEN` and `SENTRY_RELEASE` (git SHA) at build time.

Traces are sampled at `SENTRY_TRACES_SAMPLE_RATE` (build time, default `0.1`, parsed in `src/lib/sentrySampling.ts`); health checks are never traced and a child span follows its parent's decision. No profiling. Session Replay records no ordinary session (`replaysSessionSampleRate: 0`): the replay integration loads only once the visitor accepts analytics cookies in the cookie banner (`hasAnalyticsConsent()` in `src/stores/consentStore.ts`), and then keeps the moments before an error (`replaysOnErrorSampleRate: 1.0`).

Known browser noise (ClientRouter aborts, WebView and link-preview crawler errors, visitor network failures) is dropped by anchored patterns in `src/lib/sentryNoise.ts`, tested in `tests/lib/sentryNoise.test.ts`: add a pattern there with a noise sample and a real-bug sample next to it, never a bare substring such as `'AbortError'`. A failed call to the CMS (`STRAPI_URL` at build time, default in `astro.config.mjs`) is still reported.

## Performance (réglages par défaut)

Pensé pour un visiteur loin du serveur (La Réunion → Hetzner, 300 à 500 ms par aller-retour) : le HTML est prérendu ou cachable à l'edge, le premier affichage reste léger.

- **Statique par défaut** (`output: 'static'`, `astro.config.mjs`) : toute page est prérendue au build. Une page qui lit la session, traite un formulaire ou affiche du contenu Strapi déclare `export const prerender = false` (ex. `src/pages/login.astro`, `src/pages/mentions-legales.astro`). L'adaptateur Node (`standalone`) sert ces routes, les actions et les server islands. Le balisage propre au visiteur va dans un `server:defer` (`AvatarIsland`).
- **Cache HTTP** (`server/cacheControl.ts`, `src/lib/pageCache.ts`, `src/middleware/pageCache.ts`) : HTML public anonyme en `public, max-age=0, s-maxage=86400, stale-while-revalidate=604800` ; `private, no-store` dès que le cookie `user_token` existe, pour `PRIVATE_ROUTES` (`src/data/routes.ts`), les server islands, les redirections, les erreurs (un asset `/_astro/` absent n'est jamais caché) et les POST. Une page peut se retirer elle-même avec `Astro.response.headers.set('Cache-Control', PRIVATE_CACHE_CONTROL)`. Assets hashés en `immutable`. Côté Cloudflare : règle de cache « Eligible » sur le HTML, contournée quand le cookie `user_token` est présent.
- **Compression** : `src/integrations/precompress.ts` écrit `.br` (qualité 11) et `.gz` à côté de chaque fichier texte de `dist/client` ; `server/start.ts` les sert selon `Accept-Encoding` (`Vary`, `ETag`, 304). Le HTML rendu à la demande n'est pas compressé par Node : Cloudflare ou le proxy s'en charge.
- **Arrêt propre** : sur `SIGTERM`, `start.mjs` cesse d'accepter, laisse finir les requêtes en cours et sort en 0 sous `SHUTDOWN_TIMEOUT_MS` (8 s, sous les 10 s de Coolify). Sans ça, Bun en PID 1 ignorait `SIGTERM` jusqu'au `SIGKILL`.
- **Navigation** : `prefetch` au survol par défaut, `data-astro-prefetch='viewport'` sur la nav principale.
- **Premier affichage** : `compressHTML`, `build.inlineStylesheets: 'auto'` (CSS < 4 ko inline), polices `@fontsource-variable/*` self-hostées et préchargées (`src/layouts/base.astro`), image LCP via `<Picture formats={['avif', 'webp']} priority>` (`src/pages/index.astro`), îlots sous la ligne de flottaison en `client:visible` (`src/pages/dashboard/account.astro`). Le service worker ne précache pas les vendors d'upload (HEIC, compression d'image).
- **Build sous Bun** : `make build` = `bun --bun vp run build`, comme l'image Docker.

## Deployment

Multi-stage Docker build (Alpine + Bun):

- `base` → `deps` (prod-only via `bun install --production`) → `build` → `runtime`
- BuildKit cache mount on `~/.bun/install/cache`
- The build RUN sets build-only placeholders for the required `astro:env` secrets (prerendering loads them); real values come at runtime
- `HEALTHCHECK` baked in: `GET /api/health` returns 200
- Exposes port `4321`, runtime via `bun ./start.mjs` (`server/`), graceful exit on `SIGTERM`

```bash
docker build --secret id=SENTRY_AUTH_TOKEN,env=SENTRY_AUTH_TOKEN -t your-project .
docker run -p 4321:4321 --env-file .env your-project
```

## Technologies

- [Astro](https://astro.build) (static by default, on-demand routes on the Node adapter)
- [React](https://react.dev) (islands)
- [Tailwind CSS](https://tailwindcss.com)
- [Bun](https://bun.sh) (runtime + package manager)
- [Vite+](https://vite.plus) (toolchain)
- [Strapi](https://strapi.io) (API backend)
