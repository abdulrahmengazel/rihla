# ITQAN migration feasibility — approved 2026-12-11

Scope: research only, based on engineering/w4-ux; no main merge, deployment, production provider switch, or change to the Flutter architecture without acceptance. Rihla targets Madinah Hafs 1441 AH, 604 pages, 6236 verses, dynamic glyph rendering, optional colored tajweed, and Minshawy Teacher.

## Status
- ITQ-01: complete for public catalog discovery (run 48774263934; 34 packages, 39 reciters, 77 recitations). Asset content inspection is separate.
- ITQ-02: partial — access and license procedure identified; no asset-specific rights confirmed.
- ITQ-03 through ITQ-05 and ITQ-07 through ITQ-09: pending. ITQ-06: catalog verified; teacher replacement blocked.

## Baseline
- Legacy QCF4 experimental adapter: app/src/quran/mushaf-repository.ts, mushaf-fonts.ts, mushaf-source.ts. 47 Hafs font groups and separate Basmala font; WOFF2, private-use glyph mapping; first two pages 8 lines, other pages 15.
- Official Quran Foundation Content API / Content Sync path remains unchanged. Historical comparison showed differences in tokens and glyph mappings: docs/mushaf-tajweed-decision.md. Do not mix font and layout revisions.
- app/src/quran/mushaf-audio-data.ts uses EveryAyah Minshawy_Teacher_128kbps, per-verse filenames. Preserve canonical verse keys, playback ranges and bookmarks.
- Imad Flutter default hafs1441 is image based, not a drop-in dynamic font renderer. Evaluate separately for reference and optional fallback, subject to rights and UI acceptance.

## Fanar discovery
Base https://api.cms.itqan.dev
GET /packages/ lists installable ready assets; excludes recitations.
GET /reciters/ and GET /recitations/ list audio resources; GET /recitations/:asset_id/ lists tracks.
Use itqan browse --category font --json and itqan browse --json as independent catalog checks (official itqan-cli repository). Pin exact asset versions and lockfile only after selecting verified assets. No keys in clients or Git. API keys belong in a secret manager, use X-API-Key header and preserve attribution parameters on audio URLs.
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
- https://github.com/Itqan-community/itqan-cli
- https://github.com/Itqan-community/mushaf-imad-flutter

## 2026-12-11 live audit evidence
- [Run 48773807310](https://github.com/abdulrahmengazel/rihla/actions/runs/48773807310): offline assertions passed. Public reciters and recitations requests succeeded without secrets; 39 and 77 records respectively. Packages response failed parsing (ValueError), not evidence of missing fonts. Revised parser accepts an assets envelope and reports unknown field types for diagnosis; rerun pending verification.
- Minshawy reciter 27 has one catalog recitation: 131, second murattal, Hafs, 114 surahs, published by the Egyptian Supreme Council for Islamic Affairs. It is not labeled teacher; do not substitute for EveryAyah Minshawy Teacher. Retain current teacher provider. No audio bytes inspected, no license verified.
- Documented list pagination uses count/results and page/page_size, not next links; probe now follows count and rejects incomplete pagination. See https://docs.cms.itqan.dev/docs/guides/pagination/ .
- No production files, secrets or deployments changed.

## Successful catalog audit (2026-12-11)
[Run 48774263934](https://github.com/abdulrahmengazel/rihla/actions/runs/48774263934): all three endpoints and offline assertions passed. The packages list is count/results paginated too; 34 distinct entries after requesting page_size=100.

| Asset slug | Category | Version (ar) | Access | Decision |
|---|---|---|---|---|
| madinah-mushaf-hafs-1441 | mushaf | 1.0.0 | open | candidate, inspect file format |
| unicode-uthmanic-font-hafs-narration | font | 1.0.0 | open | candidate, inspect cmap/layout |
| unicode-uthmanic-font-hafs-narration-smart-devices | font | 1.0.0 | open | candidate, inspect mobile compatibility |
| tajweed-muyassar | tajweed | no language version returned | open | metadata only; inspect resolver |
| tafseer-muyassar | text | 1.1.0 | open | candidate, separate scope |

No package in the returned list was explicitly named QCF4 or a colored word-glyph font. The 1441 printing asset does not establish availability of dynamic line/word data. Unicode fonts cannot be assumed compatible with PUA word-glyph layout. Open access is not proof of redistribution rights. Resolve manifests and inspect metadata before any download. Official resolver: https://docs.cms.itqan.dev/docs/reference/api/apps-package-manager-api-public-packages-resolve-package-single/ .

## Candidate resolution — 2026-12-11
[Run 48774953977](https://github.com/abdulrahmengazel/rihla/actions/runs/48774953977) resolved four candidate package envelopes: the 1441 printing mushaf, both Hafs Unicode fonts and Tafseer Muyassar. Each returned Arabic metadata and King Fahd Glorious Qur'an Printing Complex as publisher. Tajweed Muyassar returned HTTP 400 validation_error even with language=ar and no version. Do not assume it is downloadable or compatible. The resolver initially omitted structure and resolved_version from its safe projection; commit 9861835 corrects this and checks identity, exact version, language and withdrawal. No assets downloaded, no license or content validation yet.

## Font compatibility and usage rights — 2026-12-11
Publisher documentation for printing mushaf: https://qurancomplex.gov.sa/mushaf-printing (free use in software and websites, vector Illustrator format; exact Fanar package identity and archive contents not yet checked). This is a candidate visual reference, not word layout data. Font directory references https://quran.tech/resources/cms-137 and https://quran.tech/resources/cms-138: smart-device Hafs font is explicitly intended for ayah-level display, not exact page reproduction. Do not substitute it into QCF4 renderer. General Hafs Unicode is a separate text-rendering candidate. Font-specific redistribution rights remain unverified.
Added inspect_fonts.py at 394601b: pinned Fanar versions 62/61, HTTPS, bounded in-memory downloads, no extraction to disk, SHA-256, cmap Arabic/PUA counts, OpenType tables, color tables, fsType and notice-file metadata. No asset uploads or publishing. Independent CI font job added at 5e4a8df so tajweed resolution failure cannot skip font inspection. Font results pending verification; printing archive intentionally not downloaded (publisher page advertises 423.3 MB, exact Fanar size unknown). No changes to main or production sources.

## Actual font package inspection — 2026-12-11
[Font job 149950948954](https://github.com/abdulrahmengazel/rihla/actions/runs/48775717507/job/149950948954) succeeded 2/2. Overall workflow remains failed because separate tajweed package resolution returns 400.

| Asset | Internal file / version | Bytes | Glyphs | cmap entries | PUA entries | GSUB/GPOS | Color tables | fsType |
|---|---|---:|---:|---:|---:|---|---|---:|
| Hafs Uthmanic 62 | uthmanic_hafs_v20.ttf / 2.0 | 795444 | 1572 | 608 | 0 | yes | none | 0 |
| Hafs Smart 61 | HafsSmart_08.ttf / 0.08 | 301184 | 2910 | 2754 | 2737 | no | none | 0 |

Package SHA-256:
- 62: a7b0e5591945712ec5e4d6142938ae4d1e9b49bdc89dff06222789bfebdfd72c
- 61: e0db8d3ccb9889abe70606a70fef102f1e3a4646e682c0263ef9554775a05ffe

Font SHA-256:
- 62: d560bbbc7a90a4f4d416d206a5ac48bd8a1ad00273d64d232f16ca54941bd041
- 61: 18c5641d1a9433499660122eccc6388bf89b9c8b752e5957aff41a2bed2c976b

Both font files contain embedded KFGQPC EULA (name ID 13) and both archives contain read.me. fsType=0 indicates unrestricted technical embedding flags, not legal approval. Neither can be accepted as drop-in color QCF4 replacement; Unicode font has no PUA mapping; Smart has PUA but identity and source mapping unknown. Inspect archive entries and exact license clauses, no font modifications or distribution. Follow-up commit c81668e adds hash verification and notice/entry metadata. No source switches, no Flutter prototype, no production changes yet.

## Paired data discovery and licenses — 2026-12-11
[Font job 149952839246](https://github.com/abdulrahmengazel/rihla/actions/runs/48776272832/job/149952839246) passed hash-pinned downloads 2/2. Both embedded EULAs permit free use, copy and distribution subject to conditions; sale, modification and reverse engineering are prohibited. Exact notice and data redistribution conditions remain to be verified before bundling. No production approval.
Both archives include matching JSON, CSV, SQL, XML, XLSX, DOCX and PDF. Uthmanic JSON hafsData_v2-0.json: 3,594,552 bytes. Smart JSON hafs_smart_v8.json: 4,192,442 bytes. Smart read.me explicitly mentions line_start and line_end fields, but not word-level line assignments or exact 1441 fidelity. Added inspect_data.py (50a398f) and CI step (4c46fd6) for pinned archive validation, 6236 canonical verse identities/order, 604 pages, line bounds, missing cmap codepoints and cross-package page comparison. No raw Quran data or font assets logged or committed. Result pending; a passing structural audit will not establish visual match or text correctness. Tajweed still blocked; source changes remain prohibited.

## Structural data audit passed — 2026-12-11
[Job 149955406406](https://github.com/abdulrahmengazel/rihla/actions/runs/48777020203/job/149955406406) passed both paired font/data checks. Each contains 6236 unique canonical verses in order, all 604 page numbers, nondecreasing page order, no empty verse text, valid 1..15 line-start/end values and no unmapped non-whitespace/non-format codepoints. Both contain sura_no, aya_no, aya_text, aya_text_emlaey, id, jozz, line_start, line_end, page and Arabic/English surah names. Page assignments match between the two packages for all 6236 verses. This is a structural check only, not a text or visual proof. ITQ-03 font/data binary and structure inspection passed; printing asset inspection and data rights still pending. ITQ-04 structural subgate passed; exact baseline and visual checks pending.
JSON SHA-256: Uthmanic d2960b3217962e7e4252abdcece67bea3d6b48271e4cd3af45bbbb2dd5c872ca; Smart a272a119a4272f10cf42d8e389857b469183d3217fa23aa38b6a7331d0ac4aa2. Commit 89cbe4a pins both JSON hashes and compares page assignments against Rihla's existing legacy QCF4-derived audio index (not an authoritative official snapshot); compares paired exact line metadata, imlaey text and juz indices without logging verse text. Reports reversed line bounds and multiline verses for investigation. CI run 48777429954 queued when checked. No production change. Tajweed resolver remains a separate failing gate.

## Expanded baseline audit — 2026-12-11
[Job 149956827975](https://github.com/abdulrahmengazel/rihla/actions/runs/48777429954/job/149956827975): both packages match the existing QCF4-derived Rihla page index for all 6236 verses. Between packages there are zero page, line-start, line-end and juz differences; 4455 multiline verses per package, zero reversed line bounds and zero unmapped codepoints under the audit policy. Five exact imlaey search-text differences remain. [Job 149958984751](https://github.com/abdulrahmengazel/rihla/actions/runs/48778058270/job/149958984751) classifies 17:2, 19:31, 21:112, 69:27, 77:26 as requiring review even after canonical normalization, whitespace/tatweel and combining-mark checks. Do not alter source Quran text or silently select a search field; review against publisher documentation and authorized reference. These are imlaey search-field differences, not established errors in rendered Quran text.
ITQ-04 page-index subgate passed against legacy reference only. Exact word-level line placement and visual proof still open; verse line bounds alone are insufficient. Added inspect_shaping.py (b58a3a8), wired pinned HarfBuzz binding in CI (b584102): shape all verses RTL with paired fonts, count missing glyphs, empty shapes and nonpositive total advances. This is a shaping diagnostic, not proof of visual page matching or Android rendering. Results not yet verified. Tajweed resolver and data distribution rights remain open. No production change.

## Shaping passed; isolated Flutter flow probe — 2026-12-11
[Job 149959373675](https://github.com/abdulrahmengazel/rihla/actions/runs/48778170362/job/149959373675) passed both HarfBuzz audits: 6236 verses each, 683881 Uthmanic and 703786 Smart shaped glyphs, no missing-glyph verses, empty shapes or nonpositive advances. Not a visual or line-fidelity proof. The catalog job still fails on unresolved tajweed.
Added staging script f99d4e6 for exact hash-pinned public pairs in ephemeral runner directory, Flutter TextPainter flow test c99a20c / df28b2e, and isolated CI job 10edef7 (Flutter 3.32.8). Tests all 604 page groups per font at logical widths 320,390,600, RTL at font size 22, finite positive height and line metrics, horizontal overflow, with aggregate output only. This is a flowing page-group layout probe, not a reproduction of Madinah printing line breaks, Basmala or headings, or an Android device test. It does not provide exact word-level layout data. Temporary assets removed in always cleanup; no asset uploads, no production changes. Pending execution/verification.

## Flutter flow success and exact line-layout discovery — 2026-12-11
[Job 149962407532](https://github.com/abdulrahmengazel/rihla/actions/runs/48779067554/job/149962407532) passed 2/2 engine tests covering 3624 layouts. Uthmanic line ranges at widths 320/390/600: 5–23, 4–19, 3–12 (total 10798/8823/5742); Smart 5–22, 4–18, 3–12 (total 10637/8690/5665). Flow is not exact printed layout. No Android device or visual fidelity proof.
ITQAN UQSAD research repository documents QPC V4 Tajweed 15-line SQLite layout, with word ID ranges per line. https://github.com/Itqan-community/Unified-Quranic-Syntax-Adapted-Database . Upstream QUL resource identifies 1441H layout but states license unconfirmed, V4 Tajweed fonts disabled during proofreading, and download requires free account: https://qul.tarteel.ai/resources/mushaf-layout/kfgqpc-v4-layout-1441h-print . UQSAD is candidate for research only, not production-approved or known compatible with font JSON. Added inspect_layout.py (6a68b37) and independent CI job (539e980): discover commit and candidate paths using public GitHub API; inspect bounded single database read-only, hash, pages, unique line slots, line types and word ranges; no raw assets logged or committed. Need establish word ID to exact publisher text mapping and compare line-level identity against authorized references. Do not split verse text by approximate line widths or use mismatched PUA glyphs. Status: layout probe pending verification; no production changes.