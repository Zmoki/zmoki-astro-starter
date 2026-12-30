import { colors as brandColors, fonts } from "./src/design-tokens.mjs";
import twColors from "tailwindcss/colors";
import typography from "@tailwindcss/typography";
import plugin from "tailwindcss/plugin";

const headingFontStack = `var(${fonts.sans.variable})`;

const ink = twColors.stone[900];

const accent = twColors.indigo[600];
const accentHover = twColors.indigo[700];

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  theme: {
    extend: {
      typography: {
        DEFAULT: {
          css: {
            "--tw-prose-headings": ink,
            "--tw-prose-body": twColors.stone[700],
            "--tw-prose-bold": ink,
            "--tw-prose-links": accent,
            "h1, h2, h3, h4, h5, h6": {
              fontFamily: headingFontStack,
            },
            // Drop the backticks Typography adds around inline <code>.
            "code::before": { content: '""' },
            "code::after": { content: '""' },
            a: {
              color: accent,
              "text-decoration": "underline",
              "text-decoration-thickness": "1px",
              "text-underline-offset": "2px",
            },
            "a:hover": {
              color: accentHover,
              "text-decoration-thickness": "2px",
            },
            "[data-external]": {
              color: accent,
            },
            "[data-resource]": {
              color: accent,
            },
            "[data-anchor]": {
              color: accent,
            },
          },
        },
      },
      fontFamily: {
        sans: [`var(${fonts.sans.variable})`],
        mono: [`var(${fonts.mono.variable})`],
      },
      colors: brandColors,
    },
  },
  plugins: [
    typography,
    plugin(({ addBase }) => {
      addBase({
        "h1, h2, h3, h4, h5, h6": {
          fontFamily: headingFontStack,
        },
        // `:where()` has zero specificity, so a link's own color (`text-white` on a button) wins.
        a: {
          "text-decoration": "none",
          transition: "color 200ms",
        },
        "a:where(:hover)": {
          color: accentHover,
        },
      });
    }),
  ],
};
