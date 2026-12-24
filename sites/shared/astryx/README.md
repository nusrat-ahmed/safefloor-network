# Astryx theme files

Copied from Meta's open-source Astryx design system (MIT, see LICENSE):

- `theme.css`: `@astryxdesign/theme-neutral@0.7.34` `dist/theme.css`, unchanged. It sets the Astryx design tokens (colors, type scale, radii, shadows, motion) on any element with `data-astryx-theme="neutral"`.
- `fonts.css` and `fonts/`: the Latin Figtree faces that the theme ships.

The sites are plain HTML and JavaScript, not React, so they use the Astryx tokens and type scale through their own `styles.css` rather than the React components. `make.mjs` copies this folder into each site as `astryx/`.
