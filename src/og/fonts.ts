// Satori needs font files: copies of @fontsource/noto-sans, separate from the site's web
// fonts. If you swap the brand font, update them too.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Font } from "satori";

// From cwd, not import.meta.url, which Vite rewrites.
const load = (file: string): Buffer => readFileSync(join(process.cwd(), "src/og/fonts", file));

export const fonts: Font[] = [
  {
    name: "Noto Sans",
    data: load("noto-sans-latin-400-normal.woff"),
    weight: 400,
    style: "normal",
  },
  {
    name: "Noto Sans",
    data: load("noto-sans-latin-700-normal.woff"),
    weight: 700,
    style: "normal",
  },
];
