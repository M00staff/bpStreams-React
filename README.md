# bpStreams

Stream live recordings of **Brothers Past** and **The Disco Biscuits** from the
[Internet Archive Live Music Archive](https://archive.org/details/etree).

Pick a band, a year and a night, then hit play. When a show has several
recordings (different tapers or sources), you can switch between them.

## How it works

It's a static single-page app with no backend. The browser calls archive.org
directly. Both APIs it uses allow cross-origin requests.

| What                       | Endpoint                                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------------------- |
| Every show for a band      | `https://archive.org/advancedsearch.php?q=collection:<Collection>` (one request, cached for 6 hours) |
| A show's setlist and files | `https://archive.org/metadata/<identifier>`                                                          |
| Audio                      | `https://archive.org/download/<identifier>/<file>.mp3`                                               |

Recordings are grouped by date into shows. For each track the app plays the
VBR MP3 file when one exists and falls back to Ogg.

### Stack

Vite, React 19, TypeScript (strict), Tailwind CSS v4, TanStack Query,
React Router, Zustand (player state), Vitest + Testing Library, Playwright.

```
src/
  api/          archive.org client, parsing, React Query hooks
  config/       bands.ts — add a band here
  components/   layout, player bar, shared UI
  pages/        home, band (years + shows), show (setlist)
  store/        player queue/state
```

### Adding a band

Add an entry to `src/config/bands.ts` with the band's archive.org collection
identifier (the `collection:` value in an archive.org search URL). The new
band gets its own home-page card, nav link and routes.

## Development

Requires Node 22.12+ (Node 24 LTS recommended, see `.nvmrc`).

```sh
npm install
npm run dev          # http://localhost:5173
npm run test         # unit + component tests (watch mode)
npm run lint
npm run typecheck
npm run build        # outputs dist/
npm run test:e2e     # Playwright smoke tests against the real archive.org
```

Run `npx playwright install chromium` once before the first e2e run.

## Deploying to Cloudflare Pages

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** →
   **Connect to Git**, then pick this repository.
2. Build settings:
   - Framework preset: **None** (or Vite)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Production branch: `master`
3. Deploy. Cloudflare reads `.nvmrc` for the Node version. Every push to
   `master` deploys to production, and each branch or PR gets a preview URL.

Deep links such as `/disco-biscuits/show/<id>` work without extra
configuration. When a Pages project has no `404.html`, Cloudflare serves
`index.html` for unknown paths. `public/_headers` sets long-lived caching for
the hashed assets.

To deploy from your machine instead of through Git:
`npx wrangler pages deploy dist --project-name bpstreams`.
