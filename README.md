# IUL Success Stories

React/Vite website with an Express server for local development and production.

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Optional: copy `.env.example` to `.env` and add Meta tracking credentials.
3. Run the app:
   `npm run dev`

Open `http://localhost:3000`.

## Checks

- `npm run lint` — type-check the project
- `npm run build` — create a production build
- `npm start` — serve the production build

## Public pages

Use Node 22.12 or later. Run `npm run build`, then `HOST=127.0.0.1 PORT=3181 npm run preview`. Open [the built preview](http://127.0.0.1:3181/). In a second terminal run `npm run --silent verify:pages -- http://127.0.0.1:3181 > /tmp/iul-audit.json` to check the HTML, links, reports, metadata, sitemap, assets and legacy URLs without executing browser scripts. The development server uses a Vite shell for fast edits. Inspect the built preview for search and sharing checks.

- Add public content in `src/App.tsx` and one matching entry in `src/pages.json`. Keep existing IDs, order and paths stable. Use the next permanent story ID or a short education slug. Use `pathFor` in links and `story:ID` or `article:ID` in article references.
- For an annual update, review the matching title and description against the updated report, especially any year counts, dollar amounts and comparisons. The story count on the hub updates automatically. The build checks ID order and duplicate metadata, then regenerates HTML, social tags, canonicals, the sitemap and robots.txt. It cannot verify editorial claims against statements.
- Each link loads a complete document. React hydrates it for filtering, charts, media and calculator controls. Public files go in `dist/`. The Express server bundle stays in `build/` outside the public directory.
- Express and the root Vercel middleware use the same legacy query parser. Vercel uses clean HTML URLs with no catch-all rewrite. After a separately approved deployment, retest the custom domain, campaign redirects, status codes, assets and sharing previews. Local middleware checks do not exercise the hosted edge or caches.
