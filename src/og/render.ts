// Draws a card as a PNG: Satori renders SVG, resvg turns it into PNG. Shared by the
// endpoint and the brand guide's OG images page.
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { renderCard } from "./card";
import { fonts } from "./fonts";
import type { OgFrame } from "./theme";
import type { OgEntry } from "./types";

export async function renderCardPng(entry: OgEntry, frame: OgFrame): Promise<Uint8Array> {
  const svg = await satori(renderCard(entry, frame) as never, {
    width: frame.width,
    height: frame.height,
    fonts,
  });
  return new Resvg(svg, { fitTo: { mode: "width", value: frame.width } }).render().asPng();
}
