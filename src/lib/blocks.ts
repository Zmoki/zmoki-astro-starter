// Shared by the content blocks (src/components/blocks/).

/** The level of a block's titles. The page picks it, so the outline has no gaps. */
export type TitleLevel = 2 | 3 | 4 | 5 | 6;

/** The heading tag for a level. MDX may pass it as a string. */
export function headingTag(level: TitleLevel | `${TitleLevel}`): "h2" | "h3" | "h4" | "h5" | "h6" {
  const n = Number(level);
  if (!Number.isInteger(n) || n < 2 || n > 6) {
    throw new Error(`A block's level must be 2 to 6, got "${level}".`);
  }
  return `h${n as TitleLevel}`;
}

/**
 * A child (AccordionItem, Step, Item) can't see its parent's `level`, so it renders
 * its title as <block-title>, and the parent turns that into a heading. A nested
 * block has already replaced its own.
 */
export const setTitleLevel = (html: string, level: TitleLevel | `${TitleLevel}`) =>
  html.replace(/<(\/?)block-title(?=[\s>])/g, `<$1${headingTag(level)}`);

/** Attributes for a link that may leave the site, as rehypeExternalLinks sets on Markdown links. */
export const linkAttrs = (href: string) =>
  /^https?:\/\//.test(href)
    ? { href, target: "_blank", rel: "noopener noreferrer", "data-external": "true" }
    : { href };

/**
 * Markdown inside a block's box: no margin above the first element or below the last.
 * A code block's margin is on the <pre> inside its copy-button wrapper.
 */
export const blockBody =
  "[&>:first-child]:mt-0! [&>:last-child]:mb-0! [&>:first-child>pre]:mt-0! [&>:last-child>pre]:mb-0!";

const counts = new WeakMap<Request, number>();

/** An id prefix unique on the page, the same on every build. */
export function blockId(request: Request, name: string): string {
  const n = (counts.get(request) ?? 0) + 1;
  counts.set(request, n);
  return `${name}-${n}`;
}

export interface TabPanel {
  id: string;
  tabId: string;
  /** Escaped HTML, as Astro rendered it into the attribute. */
  label: string;
}

/** Turns the <block-tab data-label> elements that Tab renders into labelled tab panels. */
export function tabPanels(html: string, prefix: string): { tabs: TabPanel[]; html: string } {
  const tabs: TabPanel[] = [];
  const panels = html
    // Other attributes may come too: `astro dev` adds data-astro-source-*.
    .replace(/<block-tab((?:\s+[\w-]+(?:="[^"]*")?)*)\s*>/g, (_match, attrs: string) => {
      const label = /\sdata-label="([^"]*)"/.exec(attrs)?.[1] ?? "";
      const n = tabs.length + 1;
      const tab = { id: `${prefix}-panel-${n}`, tabId: `${prefix}-tab-${n}`, label };
      tabs.push(tab);
      // until-found: the browser's find-in-page can open a closed tab.
      const hidden = n === 1 ? "" : ' hidden="until-found"';
      return `<div role="tabpanel" id="${tab.id}" aria-labelledby="${tab.tabId}" tabindex="0"${hidden}>`;
    })
    .replaceAll("</block-tab>", "</div>");
  return { tabs, html: panels };
}
