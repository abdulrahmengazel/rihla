# ITQAN migration feasibility — approved 2026-12-11

Scope: research only, based on engineering/w4-ux; no main merge, deployment, production provider switch, or change to the Flutter architecture without acceptance. Rihla targets Madinah Hafs 1441 AH, 604 pages, 6236 verses, dynamic glyph rendering, optional colored tajweed, and Minshawy Teacher.

## Status
- ITQ-01: partial — existing Rihla sources and Fanar API contracts inspected; live catalog pending (DNS failure in execution environment).
- ITQ-02: partial — access and license procedure identified; no asset-specific rights confirmed.
- ITQ-03 through ITQ-09: pending.

## Baseline
- Legacy QCF4 experimental adapter: app/src/quran/mushaf-repository.ts, mushaf-fonts.ts, mushaf-source.ts. 47 Hafs font groups and separate Basmala font; WOFF2, private-use glyph mapping; first two pages 8 lines, other pages 15.
- Official Quran Foundation Content API / Content Sync path remains unchanged. Historical comparison showed differences in tokens and glyph mappings: docs/mushaf-tajweed-decision.md. Do not mix font and layout revisions.
- app/src/quran/mushaf-audio-data.ts uses EveryAyah Minshawy_Teacher_128kbps, per-verse filenames. Preserve canonical verse keys, playback ranges and bookmarks.
- Imad Flutter default hafs1441 is image based, not a drop-in dynamic font renderer. Evaluate separately for reference and optional fallback, subject to rights and UI acceptance.

## Fanar discovery
Base https://api.cms.itqan.dev
GET /packages/ lists installable ready assets; excludes recitations.
GET /reciters/ and GET /recitations/ list audio resources; GET /recitations/:asset_id/ lists tracks.
Use quran-pm browse --category font --json and quran-pm browse --json as independent catalog checks. Pin exact asset versions and lockfile only after selecting verified assets. No keys in clients or Git. API keys belong in a secret manager, use X-API-Key header and preserve attribution parameters on audio URLs.
Public reads are documented as accessible without a key; access approval may be required for individual packages. MIT code license does not establish content redistribution, caching or embedding rights. Record publisher, provenance, edition, exact revision, license text, permitted storage/redistribution, attribution and approval status for each asset. No raw third-party content committed.

## Gates
ITQ-03: download only approved assets into isolated workspace, hash and compare font cmap, color tables and matched glyph IDs/layout.
ITQ-04: compare all 604 pages, canonical 6236 verse ends, word identities and lines with authorized baseline; explicitly record discrepancies.
ITQ-05: compare tajweed on/off, Basmala, surah headings, waqf, sajda and quarter signs; visual review, Chromium/WebKit and Flutter Android.
ITQ-06: identify exact Minshawy teacher recording (not merely reciter name); check riwayah, coverage, segment boundaries, teacher/children repetition, seeking, playback continuity and permissions.
ITQ-07: offline and performance, app bundle/cache size, startup, memory, audio download rights, failure/rollback.
ITQ-08: separate Flutter prototype after assets pass gates. Provider adapters behind repository, no direct secrets or new dependencies in production.
ITQ-09: decide per component; keep existing providers until replacement is verified. No automatic upgrades or mixing incompatible asset revisions.

## Live audit
Run from repository root:
`python3 research/itqan/probe_catalog.py`
Optional API key via ITQAN_API_KEY environment variable, only when required. Probe prints status/count/field names and matching catalog metadata, not audio files or secrets. A successful metadata probe alone is not acceptance.

## References
- https://docs.cms.itqan.dev/docs/getting-started/quickstart/
- https://docs.cms.itqan.dev/docs/reference/api/fanar-public-apis/
- https://docs.cms.itqan.dev/docs/reference/api/apps-package-manager-api-public-packages-list-packages/
- https://github.com/Itqan-community/quran-pm
- https://github.com/Itqan-community/mushaf-imad-flutter
