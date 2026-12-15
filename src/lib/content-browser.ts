import type { CollectionKey } from "astro:content";
import { IMAGE_ORIGIN } from "./image-origin.ts";

// The content browser's registry (/-/astro/content/): how each collection shows
// there, and which of its fields are references, since a reference() field doesn't
// expose its target. Adding a collection to the browser is one entry here; the page
// fails the build if a collection or a reference field is missing from it.

export interface BrowserCollection {
  collection: CollectionKey;
  label: string;
  /** Reference fields (dotted paths for nested ones) and the collection each points at. */
  references?: Record<string, CollectionKey>;
  /** The entry's last change, for the collection's "latest" date. */
  modified?: (data: Record<string, unknown>) => Date | undefined;
}

const contentModified = (data: Record<string, unknown>) =>
  data.contentModifiedDate instanceof Date ? data.contentModifiedDate : undefined;

export const browserCollections: BrowserCollection[] = [
  {
    collection: "blog",
    label: "Blog posts",
    references: { author: "people", category: "blogCategories" },
    modified: contentModified,
  },
  {
    collection: "resources",
    label: "Resources",
    references: { "asset.document": "documents" },
    modified: contentModified,
  },
  { collection: "legal", label: "Legal pages", modified: contentModified },
  {
    collection: "people",
    label: "People",
    modified: (data) => contentModified((data.profile ?? {}) as Record<string, unknown>),
  },
  { collection: "blogCategories", label: "Blog categories" },
  { collection: "documents", label: "Documents" },
];

// ── Schema overview ──────────────────────────────────────────────────────────
// Reads a collection's Zod schema (Zod 4 internals: `_zod.def`) into a field tree.

export interface SchemaField {
  name: string;
  type: string;
  required: boolean;
  children?: SchemaField[];
}

interface ZodLike {
  _zod: { def: ZodDef };
}
interface ZodDef {
  type: string;
  shape?: Record<string, ZodLike>;
  innerType?: ZodLike;
  element?: ZodLike;
  options?: ZodLike[];
  entries?: Record<string, string>;
  in?: ZodLike;
  format?: string;
}

const isZod = (value: unknown): value is ZodLike =>
  typeof value === "object" && value !== null && "_zod" in value;

/** One field's type, unwrapping optional and default wrappers. `path` is its dotted path. */
function describe(
  name: string,
  schema: ZodLike,
  references: Record<string, string>,
  path = name,
): SchemaField {
  let def = schema._zod.def;
  let required = true;
  while (["optional", "default", "nullable"].includes(def.type) && def.innerType) {
    if (def.type !== "nullable") required = false;
    def = def.innerType._zod.def;
  }
  if (references[path]) {
    return { name, type: `→ ${references[path]}${def.type === "array" ? "[]" : ""}`, required };
  }
  switch (def.type) {
    case "object":
      return { name, type: "object", required, children: fields(def, references, path) };
    case "array": {
      const item = def.element ? describe("item", def.element, {}) : undefined;
      return {
        name,
        type: `${item?.type ?? "unknown"}[]`,
        required,
        ...(item?.children ? { children: item.children } : {}),
      };
    }
    case "enum":
      return {
        name,
        type: Object.values(def.entries ?? {})
          .map((v) => `"${v}"`)
          .join(" | "),
        required,
      };
    case "pipe":
      return def.in
        ? { ...describe(name, def.in, references, path), required }
        : { name, type: "pipe", required };
    case "union":
      return {
        name,
        type: (def.options ?? []).map((o) => describe(name, o, {}).type).join(" | "),
        required,
      };
    case "string":
      return { name, type: def.format ?? "string", required };
    default:
      return { name, type: def.type, required };
  }
}

function fields(def: ZodDef, references: Record<string, string>, prefix = ""): SchemaField[] {
  return Object.entries(def.shape ?? {}).map(([name, s]) =>
    describe(name, s, references, prefix ? `${prefix}.${name}` : name),
  );
}

/** A collection's fields, from its schema as defined in src/content.config.ts. */
export function schemaFields(
  schema: unknown,
  references: Record<string, string> = {},
): SchemaField[] {
  return isZod(schema) && schema._zod.def.type === "object"
    ? fields(schema._zod.def, references)
    : [];
}

// ── Entry tables ─────────────────────────────────────────────────────────────

export interface Reference {
  collection: CollectionKey;
  id: string;
}

/** A resolved reference() value, as it sits in an entry's data. */
export const isReference = (value: unknown): value is Reference =>
  typeof value === "object" && value !== null && "collection" in value && "id" in value;

/**
 * A value as table text: dates as days, references as their id, objects flattened by
 * the caller. Image-origin URLs show as paths, since the origin is never published
 * (`check:origin`), not even on this noindex page.
 */
export function cellText(value: unknown, origin = IMAGE_ORIGIN): string {
  const text = rawText(value);
  return origin ? text.replaceAll(origin, "[image origin]") : text;
}

function rawText(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (isReference(value)) return value.id;
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** An entry's data as dotted keys (nested objects flattened; arrays and references kept whole). */
export function flatten(data: Record<string, unknown>, prefix = ""): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    const path = prefix ? `${prefix}.${key}` : key;
    const plainObject =
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value) &&
      !(value instanceof Date) &&
      !isReference(value);
    if (plainObject) Object.assign(out, flatten(value as Record<string, unknown>, path));
    else out[path] = value;
  }
  return out;
}
