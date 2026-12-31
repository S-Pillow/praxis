# Atmospheric Botanical Editorial

Original Praxis art direction, named following owner feedback on Expression in motion (Reference Studies 02), 26 December 2026. This is one optional visual language, not a canonical framework rule, a default palette or a requirement to animate.

[Complete interactive composition](../examples/expressive-interactions.html)

## Palette: exact authored CSS values

| Role | Value |
| --- | --- |
| Forest charcoal background | `#141817` |
| Warm ivory primary text | `#F2EEE4` |
| Muted stone secondary text | `#B8B9B3` |
| Soft mint accent | `#A6E3BA` |
| Forest-gray structural divider | `#414B45` |
| Card surface | `#222B28` |
| Button surface | `#26342D` |
| Interactive border | `#82998B` |
| Gallery forest-to-sage gradient | `linear-gradient(135deg, #254334, #8DAD8D)` |
| Gallery smoky-plum-to-dusty-rose gradient | `linear-gradient(135deg, #593B4C, #B18B89)` |
| Pointer-origin accent layer | `#547D65`, `#294C3D`, `#23342D` |
| Modal surface | `#202A25` |

These are source values, not screenshot estimates. The color names are descriptive interpretations. Owner observed that the second gallery did not look violet; the gallery caption and modal copy were corrected without changing styling or animation logic.

## Typography, composition and motion personality

- Georgia serif display heading: weight 500, clamp(2.6rem, 7vw, 5.8rem), line-height .98, letter-spacing -.045em. Serif detail headings and art numerals echo the display voice.
- System sans body: 16px / 1.5; uppercase, letter-spaced mint section labels. Monospace text-scramble display: weight 600, clamp(1.7rem, 6vw, 3.8rem), line-height 1.2, tracking -.055em.
- 960px maximum content width; 42px top, 22px inline, 64px bottom padding. Thin section dividers, generous vertical breathing room, modest rounded controls, responsive gallery with 14px gap. No external font or image dependency.
- Quiet resting state; deliberate, user-triggered text scramble, pointer-origin accent reveal, and native modal opening geometry. Retain meaningful keyboard/touch controls, focus restoration and reduced-motion behavior. Do not infer a full bidirectional transition or universal accessibility from this example.

## Applying the reference

A possible fit for premium product showcases, creative portfolios, editorial sites, architectural studios or boutique SaaS where an organic, warm dark aesthetic serves the brand. Adapt density, type choices, accent colors, contrast and motion to the task. Preserve existing identity when required; do not force this style onto an unrelated project. Check text contrast in actual states, focus, mobile layout, legibility and project performance. A successful original composition may use none of these effects.

## Related working references

- praxis:examples:text-scramble
- praxis:examples:directional-reveal
- praxis:examples:expanding-gallery

Owner screenshot and positive feedback establish aesthetic preference for this reference, not generalized visual superiority or release acceptance. Original source is Apache-2.0 repository material; no third-party assets. Local Chromium checked corrected gallery labels in resting and modal states, computed gradient/typography equality, Escape and focus return; no cross-browser or assistive-technology qualification.
