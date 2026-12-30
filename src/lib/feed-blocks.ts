// The RSS feed renders a post's Markdown, not its components, so a block's title,
// label or link would be lost with its tag. This writes them as Markdown.
type Props = Record<string, string>;

const titled = (title: string | undefined) => (title ? `**${title}**` : "");
const source = ({ source, href }: Props) =>
  source ? `Source: ${href ? `[${source}](${href})` : source}` : "";

/** What each block's props add around its body: before, then after. */
const blocks: Record<string, (props: Props) => { before?: string; after?: string }> = {
  Accordion: () => ({}),
  AccordionItem: ({ title }) => ({ before: titled(title) }),
  CallToAction: ({ title, action, href }) => ({
    before: titled(title),
    after: `[${action}](${href})`,
  }),
  Callout: ({ title, type = "note" }) => ({
    before: titled(title ?? type[0].toUpperCase() + type.slice(1)),
  }),
  Item: ({ title }) => ({ before: titled(title) }),
  Items: () => ({}),
  KeyTakeaways: ({ title = "Key takeaways" }) => ({ before: titled(title) }),
  PullQuote: ({ by, href }) => ({ after: by && (href ? `[${by}](${href})` : by) }),
  Stat: (props) => ({ before: titled(props.value), after: source(props) }),
  Step: ({ title }) => ({ before: titled(title) }),
  Stepper: () => ({}),
  Tab: ({ label }) => ({ before: titled(label) }),
  Tabs: () => ({}),
};

export const feedBlockNames = Object.keys(blocks);

const names = feedBlockNames.join("|");
const attr = String.raw`\s+[\w-]+(?:=(?:"[^"]*"|'[^']*'|\{[^}]*\}))?`;
// Code comes first, so a block shown as an example stays as written.
const token = new RegExp(
  String.raw`(^[ \t]*(\x60{3,})[\s\S]*?^[ \t]*\2|\x60[^\x60\n]+\x60)|<(${names})((?:${attr})*)\s*(/?)>|</(${names})>`,
  "gm",
);

function parseProps(source: string): Props {
  const props: Props = {};
  for (const [, name, double, single] of source.matchAll(/([\w-]+)=(?:"([^"]*)"|'([^']*)')/g))
    props[name] = double ?? single;
  return props;
}

/** Drops the indentation of a block's body, which Markdown would read as code. */
function dedent(body: string): string {
  const lines = body.replace(/^[ \t]*\n/, "").split("\n");
  const indents = lines.filter((line) => line.trim()).map((line) => line.search(/\S/));
  const indent = Math.min(...indents, Infinity);
  return lines.map((line) => line.slice(Math.min(indent, line.search(/\S|$/)))).join("\n");
}

export function blocksToMarkdown(mdx: string): string {
  const open: { name: string; props: Props; text: string }[] = [];
  let out = "";
  let last = 0;
  const write = (text: string) => {
    if (open.length) open[open.length - 1].text += text;
    else out += text;
  };
  const writeBlock = (name: string, props: Props, body: string) => {
    const { before, after } = blocks[name](props);
    const parts = [before, dedent(body).trim(), after].filter(Boolean);
    write(`\n\n${parts.join("\n\n")}\n\n`);
  };

  for (const match of mdx.matchAll(token)) {
    const [text, code, , name, attrs, selfClosing, closing] = match;
    write(mdx.slice(last, match.index));
    last = match.index + text.length;
    if (code) write(code);
    else if (closing) {
      const block = open.pop();
      if (block) writeBlock(block.name, block.props, block.text);
    } else if (selfClosing) writeBlock(name, parseProps(attrs), "");
    else open.push({ name, props: parseProps(attrs), text: "" });
  }
  write(mdx.slice(last));
  return out;
}
