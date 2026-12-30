// Code comes first, so a callout shown as an example stays as written.
const CALLOUT =
  /(^[ \t]*(`{3,})[\s\S]*?^[ \t]*\2|`[^`\n]+`)|<Callout((?:\s+\w+=(?:"[^"]*"|'[^']*'))*)\s*>|<\/Callout>/gm;

/** For the RSS feed, which renders Markdown only: a <Callout>'s tag becomes its title. */
export function calloutsToMarkdown(mdx: string): string {
  return mdx.replace(CALLOUT, (_match, code?: string, _fence?: string, attrs?: string) => {
    if (code) return code;
    if (attrs === undefined) return "\n\n";
    const prop = (name: string) => new RegExp(`\\s${name}=(["'])(.*?)\\1`).exec(attrs)?.[2];
    const type = prop("type") ?? "note";
    return `\n\n**${prop("title") ?? type[0].toUpperCase() + type.slice(1)}**\n\n`;
  });
}
