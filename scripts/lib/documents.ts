import { existsSync, readFileSync } from "node:fs";
import { parse } from "yaml";
import { DOCUMENTS_FILE, readDocuments, type DocumentRecord } from "../../src/lib/documents.ts";

/** The records in src/content/documents.yaml, with any problems in `errors`. */
export function loadDocuments(errors: string[]): DocumentRecord[] {
  if (!existsSync(DOCUMENTS_FILE)) return [];
  try {
    return readDocuments(parse(readFileSync(DOCUMENTS_FILE, "utf-8")), errors);
  } catch (error) {
    errors.push(`${DOCUMENTS_FILE}: ${(error as Error).message.split("\n")[0]}`);
    return [];
  }
}
