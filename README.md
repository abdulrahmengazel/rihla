# رحلة مع الله — Rihla

The sole maintained application is the latest React/TypeScript implementation on `main`, served at https://abdulrahmengazel.github.io/rihla/.

- `v4/`: canonical application source (historical directory name only).
- `rds/`: shared design system.
- `v3/src/`: shared model, API and statistics dependencies; not a separate deployed application.
- Historical branches and commits are not release targets. Do not merge older UI implementations over main.
- Existing storage keys are retained for compatibility.

## Development

Install dependencies in rds and v4, then run `npm run dev` in v4.
Run `npm run build` and `npm run test:e2e` in v4 (install Playwright Chromium first).

## Deployment

Deploy Rihla Pages builds and tests the canonical app before publishing only its dist directory to the root URL. No versioned preview URLs are maintained. A source commit is not a verified release until the workflow succeeds.
