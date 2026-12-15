// Documents: PDFs on an object store, served at the site's own URLs so nothing names
// the store and a storage move breaks no links. Records: src/content/documents.yaml.
// `npm run build:redirects` turns each into a rewrite (on Cloudflare, an entry for
// the Pages Function in functions/documents/) and a 301 from each legacy path.

export interface DocumentRecord {
  id: string;
  title: string;
  /** The object key under site.platform.documentsStore. */
  file: string;
  year: number;
  /** Old paths (e.g. /wp-content/uploads/…) that 301 to the document. */
  legacy: string[];
}

export const DOCUMENTS_FILE = "src/content/documents.yaml";

const ID = /^[a-z0-9][a-z0-9-]*$/;

/** A document's URL. Pages link documents only through this, never the store. */
export const documentHref = (id: string): string => `/documents/${id}.pdf`;

/** A resource asset's href: its document's URL, or its own `url`. */
export const assetHref = (asset: { url?: string; document?: { id: string } }): string =>
  asset.document ? documentHref(asset.document.id) : (asset.url ?? "");

/** The object's URL on the store, each key segment encoded. */
export const storeUrl = (store: string, file: string): string =>
  `${store.replace(/\/+$/, "")}/${file.replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/")}`;

/**
 * Checks the parsed yaml, a map keyed by id (a repeated id is already a YAML error),
 * and returns the valid records. Problems go to `errors`.
 */
export function readDocuments(data: unknown, errors: string[]): DocumentRecord[] {
  if (data === null || data === undefined) return [];
  if (typeof data !== "object" || Array.isArray(data)) {
    errors.push(`${DOCUMENTS_FILE}: expected a map of records keyed by id`);
    return [];
  }
  const records: DocumentRecord[] = [];
  const legacyOwner = new Map<string, string>();
  for (const [id, raw] of Object.entries(data as Record<string, unknown>)) {
    const where = `${DOCUMENTS_FILE} → ${id}`;
    const before = errors.length;
    const record = (raw ?? {}) as Record<string, unknown>;
    if (!ID.test(id)) errors.push(`${where}: id must be lowercase letters, digits and hyphens`);
    for (const field of ["title", "file"] as const) {
      if (typeof record[field] !== "string" || !record[field].trim()) {
        errors.push(`${where}: missing "${field}"`);
      }
    }
    if (typeof record.file === "string" && record.file.includes("://")) {
      errors.push(`${where}: "file" is the object key, not a URL`);
    }
    if (!Number.isInteger(record.year)) errors.push(`${where}: missing "year" (a number)`);
    const legacy = record.legacy ?? [];
    if (
      !Array.isArray(legacy) ||
      legacy.some((p) => typeof p !== "string" || !p.startsWith("/") || /\s/.test(p))
    ) {
      // Redirect files split rules on whitespace, so a space must be written as %20.
      errors.push(`${where}: "legacy" must be a list of paths starting with /, spaces as %20`);
    } else {
      for (const path of legacy as string[]) {
        const owner = legacyOwner.get(path);
        if (owner) errors.push(`${where}: legacy path ${path} is already listed under ${owner}`);
        else legacyOwner.set(path, id);
      }
    }
    if (errors.length === before) {
      records.push({
        id,
        title: record.title as string,
        file: record.file as string,
        year: record.year as number,
        legacy: legacy as string[],
      });
    }
  }
  return records;
}
