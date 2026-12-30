// Satori card templates, built as vdom nodes with `el` (no JSX).
// Satori requires `display: flex` on every container with more than one child.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { site } from "@/site.config";
import { theme, type OgFrame } from "./theme";
import type { OgEntry } from "./types";

type Node = { type: string; props: Record<string, unknown> };

const el = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, ...(children === undefined ? {} : { children }) },
});

const domain = site.domain.replace(/^https?:\/\//, "").replace(/\/$/, "");

// Rasterized once from public/brand-mark.svg, the favicons' source, so cards
// match the icon. cwd is the project root in both `astro dev` and `astro build`.
const brandMarkSvg = readFileSync(join(process.cwd(), "public/brand-mark.svg"));
const brandMarkPng = new Resvg(brandMarkSvg, { fitTo: { mode: "width", value: 200 } })
  .render()
  .asPng();
const brandMarkUri = `data:image/png;base64,${Buffer.from(brandMarkPng).toString("base64")}`;

/** The brand mark, rendered from public/brand-mark.svg with softly rounded corners. */
const brandMark = (size: number): Node => ({
  type: "img",
  props: {
    src: brandMarkUri,
    width: size,
    height: size,
    style: { borderRadius: Math.round(size * 0.26) },
  },
});

/** A size in landscape pixels, scaled to the frame. */
const px = (frame: OgFrame, n: number) => Math.round(n * frame.scale);

const root = (frame: OgFrame, children: Node[]): Node =>
  el(
    "div",
    {
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      // Satori sizes boxes like browsers (content-box), so keep the padding inside the card.
      boxSizing: "border-box",
      width: frame.width,
      height: frame.height,
      padding: px(frame, 80),
      backgroundColor: theme.bg,
      color: theme.ink,
      fontFamily: "Noto Sans",
    },
    children,
  );

const text = (frame: OgFrame, size: number, value: string, style: Record<string, unknown>): Node =>
  el("div", { display: "flex", fontSize: px(frame, size), ...style }, value);

const heading = (
  { title, description }: OgEntry,
  frame: OgFrame,
  titleSize: number,
  lineHeight: number,
): Node =>
  el("div", { display: "flex", flexDirection: "column" }, [
    text(frame, titleSize, title, { fontWeight: 700, lineHeight, color: theme.ink }),
    text(frame, 24, description, {
      marginTop: px(frame, 28),
      lineHeight: 1.4,
      color: theme.muted,
    }),
  ]);

function articleCard(entry: OgEntry, frame: OgFrame): Node {
  const brand = el("div", { display: "flex", alignItems: "center" }, [
    brandMark(px(frame, 52)),
    text(frame, 28, site.name, { marginLeft: px(frame, 20), fontWeight: 700, color: theme.ink }),
  ]);
  return root(frame, [
    text(frame, 24, entry.eyebrow ?? "", { color: theme.muted, fontWeight: 700 }),
    heading(entry, frame, 56, 1.15),
    el("div", { display: "flex", alignItems: "center", justifyContent: "space-between" }, [
      brand,
      text(frame, 24, domain, { color: theme.muted }),
    ]),
  ]);
}

const siteCard = (entry: OgEntry, frame: OgFrame): Node =>
  root(frame, [
    el("div", { display: "flex" }, [brandMark(px(frame, 72))]),
    heading(entry, frame, 74, 1.1),
    text(frame, 24, domain, { color: theme.muted }),
  ]);

export function renderCard(entry: OgEntry, frame: OgFrame): Node {
  return entry.template === "site" ? siteCard(entry, frame) : articleCard(entry, frame);
}
