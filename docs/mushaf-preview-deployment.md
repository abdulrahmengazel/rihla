# Independent Mushaf preview deployment

This is a development preview of the plain 1441H reader, not a production release or an authorized colored Tajweed mode.

The main branch, original Pages deployment and existing user data must remain untouched. Do not run the main Pages deployment workflow on this branch: GitHub Pages is one site per repository. To publish independently, create a separate hosting project (for example Netlify) linked to the mushaf-reader branch, not main. The root netlify.toml builds the app and packages only the reader shell and its imported assets. The publish directory is app/mushaf-site; / redirects to /mushaf-preview.html. The isolated preview service worker remains scoped to that document. No external Quran fonts, audio or experimental Tajweed data are embedded.

For local packaging: cd app; npm ci; npm run build; node scripts/package-mushaf-preview.mjs. Serve mushaf-site with an HTTP server. The separate GitHub Actions packaging workflow produces the same directory as a downloadable artifact; it does not deploy to a public site. For a public URL a separately authorized hosting project is required. On Netlify select branch mushaf-reader when importing the repository and use the committed configuration.
