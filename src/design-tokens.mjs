// The site's colors and fonts: every Tailwind palette, as `zmoki-<name>`, plus custom scales.
// Pages import it too, so no Node-only APIs here.

import twColors from "tailwindcss/colors";

export const paletteNames = [
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
];

// Templates use `zmoki-indigo` (accent), `zmoki-stone` (text, borders) and `zmoki-cream`
// (background). To re-skin, see the /brand skill.

// `100` is the page background.
const cream = {
  50: "#FDFCFA",
  100: "#FAF8F3",
  200: "#F3EFE6",
  300: "#E9E2D3",
  400: "#D8CDB8",
  500: "#C2B393",
  600: "#A6946E",
  700: "#867655",
  800: "#5F5340",
  900: "#3D362A",
  950: "#221E17",
};

/** @type {Record<string, Record<string | number, string>>} */
const customPalettes = {
  "zmoki-cream": cream,
};

// Without the prefix, for the brand color page.
export const customPaletteNames = Object.keys(customPalettes).map((key) =>
  key.replace(/^zmoki-/, ""),
);

/** @type {Record<string, Record<string | number, string>>} */
export const colors = {
  ...Object.fromEntries(paletteNames.map((name) => [`zmoki-${name}`, twColors[name]])),
  ...customPalettes,
};

// To switch fonts, edit them here, then the provider and weights in astro.config.mjs. The
// `variable` literals are typed exactly to satisfy `<Font cssVariable>`.
/**
 * @type {{
 *   sans: { name: string, variable: "--font-noto-sans" },
 *   mono: { name: string, variable: "--font-noto-sans-mono" },
 * }}
 */
export const fonts = {
  sans: { name: "Noto Sans", variable: "--font-noto-sans" },
  mono: { name: "Noto Sans Mono", variable: "--font-noto-sans-mono" },
};
