// One entry per OG card: the collection pages, the standalone pages and a default.
import { site } from "@/site.config";
import { formatShortDate } from "@/lib/dates";
import { getPageRecords } from "@/lib/page-collections";
import { getStandalonePages } from "@/lib/standalone-pages";
import { OG_FRAMES } from "./theme";
import type { OgEntry } from "./types";

/** Card text has no line-clamp, so cap lengths that would overflow the layout. */
const truncate = (s: string, n: number): string =>
  s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;

const TITLE_MAX = 90;
const DESC_MAX = 160;

/** `route` is null for the default card. */
interface RoutedEntry {
  route: string | null;
  entry: OgEntry;
}

const article = (
  key: string,
  title: string,
  description: string,
  date: Date,
  by: string,
): OgEntry => ({
  key,
  template: "article",
  title: truncate(title, TITLE_MAX),
  description: truncate(description, DESC_MAX),
  eyebrow: `${formatShortDate(date)} · ${by}`,
  alt: `${title} — ${site.name}`,
});

const siteEntry = (key: string, title: string, description: string): OgEntry => ({
  key,
  template: "site",
  title: truncate(title, TITLE_MAX),
  description: truncate(description, DESC_MAX),
  alt: `${title} — ${description}`,
});

const DEFAULT_ENTRY: OgEntry = siteEntry("default", site.name, site.description);

// Memoized: BaseLayout asks for an OG image on every page.
let entriesPromise: Promise<RoutedEntry[]> | undefined;
const buildEntries = () => (entriesPromise ??= computeEntries());

async function computeEntries(): Promise<RoutedEntry[]> {
  const records = await getPageRecords();

  const standalonePages = getStandalonePages();
  for (const page of standalonePages) {
    if ((page.title === undefined) !== (page.description === undefined)) {
      throw new Error(
        `Standalone page "${page.path || "/"}" must set title and description together, or neither (src/pages/${page.path}index.astro).`,
      );
    }
  }

  return [
    ...standalonePages.flatMap((page) =>
      page.title !== undefined && page.description !== undefined
        ? [
            {
              route: page.path === "" ? "/" : `/${page.path}`,
              entry: siteEntry(page.ogKey, page.title, page.description),
            },
          ]
        : [],
    ),
    ...records.map((record) => {
      const key = record.path.replace(/\/$/, "");
      return {
        route: `/${record.path}`,
        entry:
          record.card === "site"
            ? siteEntry(key, record.title, record.description)
            : article(key, record.title, record.description, record.publishDate, record.byline),
      };
    }),
    { route: null, entry: DEFAULT_ENTRY },
  ];
}

export async function getOgEntries(): Promise<OgEntry[]> {
  return (await buildEntries()).map((r) => r.entry);
}

const norm = (p: string): string => {
  const s = p.replace(/\/+$/, "");
  return s === "" ? "/" : s;
};

export interface OgImage {
  /** The landscape card's path. */
  path: string;
  alt: string;
  /** Every frame's card, landscape first. */
  images: { name: string; path: string; width: number; height: number }[];
}

/** A page's cards, or the default one's. */
export async function getOgImage(pathname: string): Promise<OgImage> {
  const routed = await buildEntries();
  const match = routed.find((r) => r.route !== null && norm(r.route) === norm(pathname));
  const entry = match?.entry ?? DEFAULT_ENTRY;
  const images = OG_FRAMES.map((frame) => ({
    name: frame.name,
    path: `/og/${frame.dir}${entry.key}.png`,
    width: frame.width,
    height: frame.height,
  }));
  // Consumers take the first og:image, and twitter:image wants landscape.
  images.sort((a, b) => Number(b.name === "landscape") - Number(a.name === "landscape"));
  return { path: images[0].path, alt: entry.alt, images };
}
