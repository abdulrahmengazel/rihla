# Mushaf QA acceptance gates

The preview remains isolated on mushaf-reader. No release or merge is authorized.
- Existing regression and offline shell suite must pass.
- Source audit: 604 real JSON pages from pinned QCF4, 6236 end markers in canonical sequence, font mapping, required font files, and sampled real-font browser rendering at mobile/desktop sizes. Screenshots are temporary CI artifacts; they are not an independent proof of printed-Mushaf conformity.
- Live provider checks: browser CORS, QCF4 JSON and font load, Al Quran Cloud edition/verse identity, and EveryAyah audio download and decode. Passing only proves sampled technical compatibility, not reciter identity or Quran text verification.
- Manual comparison with the official printed 1441H Mushaf remains required; inspect line spacing, headings, ornaments, diacritics and all page transitions.
- Tajweed remains blocked pending a verified compatible colored-glyph source and permissions.
- Licensing and download rights remain unconfirmed; do not bundle or publish third-party font/audio data until verified.
- Test actual devices and storage quota/eviction, especially iOS Safari, Android Chrome, and offline audio playback.
