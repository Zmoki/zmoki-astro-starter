// Icons that content can name, as in <Item icon="search">. Add one here to use it:
// https://lucide.dev/icons. A fixed list keeps the build from loading all of Lucide.
import {
  ArrowRightLeft,
  Bot,
  Check,
  Code,
  FileText,
  Gauge,
  Globe,
  Image,
  Lock,
  Mail,
  Palette,
  Rocket,
  Search,
  Settings,
  Sparkles,
  Users,
} from "@lucide/astro";

export const blockIcons = {
  bot: Bot,
  check: Check,
  code: Code,
  file: FileText,
  gauge: Gauge,
  globe: Globe,
  image: Image,
  lock: Lock,
  mail: Mail,
  palette: Palette,
  redirect: ArrowRightLeft,
  rocket: Rocket,
  search: Search,
  settings: Settings,
  sparkles: Sparkles,
  users: Users,
};

export type BlockIcon = keyof typeof blockIcons;

/** The icon for a name. Throws on an unknown one, since MDX props aren't type-checked. */
export function getBlockIcon(name: BlockIcon) {
  if (!Object.hasOwn(blockIcons, name)) {
    throw new Error(
      `No icon "${name}". Add it to src/lib/block-icons.ts, or use one of: ${Object.keys(blockIcons).join(", ")}.`,
    );
  }
  return blockIcons[name];
}
