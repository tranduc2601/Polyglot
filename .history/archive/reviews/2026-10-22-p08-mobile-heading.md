# P08-MOBILE-HEADING-02 — result title containment

The native320px screenshot suggested clipped English `Assisted practice`. A new direct glyph-range test reproduced two failures across18actual layouts (two canonical courses, three UI locales,320/375/1280px): fixed76px title text needed275px inside238px. Document scroll width alone had missed it because the outer layout clips overflow.

The shared result-heading rule now uses `clamp(2rem, 6vw, 4.75rem)` and `overflow-wrap: anywhere`. Desktop retains76px. This changes typography only; scoring, access, saved work and presentation selection are untouched. Same native test:18cases/0fail/native0. Fixed mobile image opened and inspected. Existing checkpoint component suite passes5/5/native0, including a persistent glyph-containment regression in assisted result rendering at all three widths. That suite uses mocked API fixtures; separate main native results remain in checkpoint-canonical-native-evidence.json.

Source frozen at2303c07c for the CSS change; main receives the identical rule while preserving the external Cinematic commit. These results do not validate that separate Cinematic candidate or external score equivalence.

P08 remains open: a later native probe confirmed P08-EARNED-ENTRY-03 (earned next-course grant still encounters409PLACEMENT_REQUIRED). Do not mark the milestone complete from this typography repair.
