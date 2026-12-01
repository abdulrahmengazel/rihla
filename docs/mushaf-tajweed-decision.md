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
