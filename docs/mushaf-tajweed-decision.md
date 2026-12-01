# ADR: Tajweed rendering for the 1441H Mushaf preview

Status: blocked pending verification, not implemented. The primary Mushaf stays pinned to QCF4 (MohamadHajjRabee/quran-qcf4, 5130511027e769f0a8f4eeb7f00f46bde3788d60). Its word-level PUA glyphs and grouped fonts are not a character-level tajweed map.

## Evidence
- https://github.com/MohamadHajjRabee/quran-qcf4 — 1441H word-group fonts, no dedicated tajweed font files in the pinned tree.
- https://api-docs.quran.com/docs/tutorials/fonts/font-rendering/ — QCF V4 Tajweed uses code_v2, Mushaf 19, 604 page-specific color fonts, and separate layout data.
- https://qul.tarteel.ai/docs/glyph-based — QUL reports its V4 color font disabled during proofreading.
- https://qul.tarteel.ai/mushaf_layouts — separate QPC V4 Tajweed layout.

## Decision
Do not substitute color fonts for existing QCF4 code points or apply whole-word CSS colors as if they were accurate rules. A separate, explicitly identified mode would require verified source/version and approval if its edition or layout differs. Do not bundle font files before verifying redistribution rights. Preserve plain 1441H display, audio and bookmark keys.

## Acceptance gate
1. Verify edition, Hafs recitation, licensing, complete color-font and glyph-code provenance and proofreading status.
2. Validate all 604 pages, line and word identities, verse boundaries and headings against source and primary edition; record discrepancies.
3. Validate color palettes and sample rule annotations against the authoritative color key; confirm browser rendering and offline licensing.
4. Provide separate mode only when data, fonts and layout can be loaded atomically; never show mismatched glyphs or falsely imply color support.
5. Obtain approval before changing the primary edition or introducing a different layout.

## 2026-12-02: candidate comparison (research only)

QUL identifies layout 19 as the 1441H print but continues to mark its V4 color font as under proofreading (https://qul.tarteel.ai/resources/mushaf-layout/19). Quran Foundation documents page-specific V4 Tajweed fonts using code_v2 and conditions for caching/bundling (active developer account and attribution): https://api-docs.quran.com/docs/tutorials/fonts/font-rendering/. The candidate mirror https://github.com/hussainsajib/qpc-v4-mushaf-bundle at f84ccb5688d5404748a0d38e6c53e09df4469ec9 contains a derived glyph mapping, not an independently approved source.

A sample comparison by exact surah:ayah:position keys on pages 1,2,3,22,42,187,282,440,585,586,604 found identical word/end marker sequences for all eleven pages but different line breaks on pages 187,282,585,586. Some words need multiple glyph codes. Preserve the current layout; never replace it with the candidate layout by default. Candidate data/fonts are checked only in a separate research CI job and are not bundled, fetched by the application, or exposed as a reader mode.

The research script tests all 604 page sequences, line breaks, word mapping coverage, per-page font cmap and color-table presence. Any mapping candidate still requires authoritative validation of glyph shapes and tajweed annotations, official visual reference, and confirmed permission. A passing structural audit does not authorize release.

## Full audit outcome and boundary diagnostics

Research CI run 46744836949: all 604 candidate fonts had color tables, 16 pages had word-sequence differences and 16 had missing or wrong-page glyphs, 380 differed in line breaks. A separate check of the pinned candidate CSV versus the primary verse index found all 6,236 verse-ending page numbers equal. This suggests page-boundary word displacement, not proof of missing Quran verses. The enhanced audit records global word sequence equality, exact verse-ending identity/page differences, every displaced word location and whether its codepoints are present in its own candidate font, without altering the reader.

Official visual reference: https://qurancomplex.gov.sa/mushaf-printing (digital printing resources). Confirm the exact edition and its colophon before using a file as the comparison baseline. QUL layout 19 still reports disabled V4 Tajweed fonts during proofreading: https://qul.tarteel.ai/resources/mushaf-layout/19/licence. No third-party font or mapping files are added to this repository. Any cross-page font use would require separate validation of glyph shape, tajweed rules and the source license; a successful cmap check alone is insufficient.

## Exact exception diagnosis and research reconciliation

Run 46746329670 disproved the cross-page displacement hypothesis (0 displaced words, 16 unresolved exact positions). Inspection of all 16 affected pages shows 15 separate QCF4 sajda tokens (#1969) incorporated into the last lexical token by the candidate, plus the candidate's combined token for 37:130 positions 3–4. Verse-ending page numbers still agree. The research audit now explicitly reconciles these two known representations, checks the marker and verse number, consumes all candidate IDs in order and checks glyph coverage, and reports any source-line crossing. No general positional shift or arbitrary skip is allowed.

This is structural reconciliation only. It neither proves that the rendered candidate glyphs contain the correct sajda sign nor that the Tajweed palette is correct. Actual font shape, spacing, source-line fidelity, primary printed-edition comparison, proofreading and licensing remain release gates. No runtime reader change, source data import or publication is authorized by this result.

## Browser research preview

Run 46747063124 reconciled all 604 pages, with 15 sajda groups and one merged-word group, no cross-line groups and no reconciliation failures. The exact-token audit still intentionally records 16 differences. The research-only visual fixture generator uses the same reconciliation algorithm for 25 sample pages (including all 16 exceptions). It retains source line boundaries and original ornaments, builds paired plain/color browser sheets, validates loaded fonts, group identity, nonempty canvas ink, horizontal bounds and chromatic pixels in Chromium at 390 and 1280 px. No font or candidate mapping is copied to the project, release bundle or CI artifact. Screenshots are research samples only, not official visual verification or confirmation of correct Tajweed rules. The reader is unchanged and the release gate remains closed.

## Opt-in reader experiment

The independent preview now exposes an off-by-default, session-only color mode. The runtime loads the pinned candidate CSV data from its original public repository (verified Git blob identities), reconciles exact source word/line identities with the same 16 explicit exceptions, and loads fonts only from the documented Quran Foundation CDN. Each font must match the exact Git blob hash of the previously audited research font before being used. If any check fails, the primary monochrome page remains visible with a retry option. No color fonts or CSV data are bundled or deliberately persisted; the page remains light in color mode to avoid unverified dark palettes. This mode is clearly marked research/unapproved and is not a production release. The official CDN byte-match test is diagnostic, not permission to publish or evidence of Tajweed correctness. Independent visual/rule verification and licensing remain gates for a final mode and offline distribution.

## All-page live reliability check
The earlier live probe covered five pages only; users reported incomplete coloring. The browser suite now checks the actual CDN for every one of the 604 pages, including CORS, exact byte hashes, real FontFace decoding and chromatic pixels. The reader retries transient network errors, cancels obsolete page requests, retains at most eight loaded color fonts in memory and shows the page number and failure detail when falling back. It does not bypass integrity checks, switch to unverified font files, or persist colored fonts offline. The cause of individual reported failures must be confirmed from the live audit or device diagnostics.

## CDN revision audit: metadata-only subset
Run 46754777123 found 21 fonts whose only differing table is name (besides head checksum/timestamps). All other tables, cmap and glyph order match exactly. Accept both original and observed hashes for these 21 pages only. 70 fonts have potentially meaningful changes and remain blocked. A diagnostic compares every distinct used glyph string at 32 and 80 px using actual browser rendering, with bounds and metrics checks, against the pinned reference. Even matching samples are not a substitute for all-platform or religious verification. No auto-approval of changed glyphs or palettes.

## Alternate official font containers
Quran Foundation documents WOFF and TTF versions of the same COLRv1 fonts in addition to WOFF2 (https://api-docs.quran.com/docs/tutorials/fonts/font-rendering/). Probe these two alternate containers for the 70 still-blocked pages. Report exact rendering-table equivalence and observed blob hashes; no automatic runtime changes or approval. Quran Foundation's caching/bundling permission requires an active Developer Console account and attribution; this has not been confirmed. QUL's 1441H resource still flags color font proofreading, so do not silently use an unverified mirror as a runtime fallback. No files are redistributed or persisted.

## 2026-12-02 — actual test results and authoritative mapping gate
Run 46756555615: no matching alternate official WOFF/TTF rendering tables for the 70 unresolved pages. Run 46755616929: 33/91 visually identical at 32/80 px in Chromium (21 metadata-only, 12 further candidates); 58 have visible or metric differences. The all-page test itself failed on a stale variable reference, not a confirmed 534/604 result. Fix the test to use acceptedTajweedHashes(n), and separately test the 12 additional candidates in Chromium and WebKit, five sizes and both directions. Do not approve them automatically. Current official API docs specify code_v2 with mushaf=19 and authenticated Content API (https://api-docs.quran.foundation/docs/tutorials/fonts/page-layout/); the old derived mapping is not sufficient evidence for changed glyph drawings. QUL's 1441H color font proofreading remains explicitly incomplete (https://qul.tarteel.ai/resources/mushaf-layout/19/licence). A direct authoritative mapping comparison requires a Developer Console account; no secret should be embedded in the static React app. Font caching/bundling conditions are described at https://api-docs.quran.foundation/docs/tutorials/fonts/font-rendering/. No Netlify deployment or main modification in this commit.

## Official mapping audit preparation
Run 46757703710 confirmed only pages 4, 162, 403 match across both browsers at all five sizes and directions. Seven differ in WebKit, two exceeded the canvas bounds. Keep the changed font revisions blocked pending authoritative mapping review. The new manual workflow audits official code_v2, page and word identities with authenticated, read-only OAuth2 Client Credentials. It defaults to pre-live (sample pages in Al-Fatihah/Al-Baqarah only); the full 604-page audit requires approved production credentials. Set repository Actions secrets QF_CLIENT_ID and QF_CLIENT_SECRET, and optionally variable QF_SCOPE (content for legacy permissions, content.quran.read for new granular scopes). No secrets in frontend, no automatic import or acceptance, and only identity/difference reports are uploaded. Unit tests are network-free. See https://api-docs.quran.com/docs/quickstart/ and https://api-docs.quran.foundation/docs/tutorials/fonts/page-layout/ .

## Official source migration
Full authenticated audit 46761449354 fetched all 604 pages, with 600 exact in compared fields, 27/177/254 differing in token count, and 451 in 126 glyph fields. Do not patch or persist raw official responses in the public repository. Use an application-only authenticated backend for live reading; Content Sync is the required route for durable offline copies of supported resources. Developer Terms also require public Privacy Policy/Terms of Use. The official-font audit uses the actual API word codes (not old CSV) to check CDN cmap coverage, color tables, verse and end identities against the existing navigation reference, and heading slots across all pages. Only technical diagnostics/hashes are retained for seven days; no raw API content or fonts are published. Rendering checks and UI integration remain separate gates. Official documentation: https://api-docs.quran.foundation/docs/tutorials/fonts/font-rendering/ and https://api-docs.quran.foundation/legal/developer-terms/ .
