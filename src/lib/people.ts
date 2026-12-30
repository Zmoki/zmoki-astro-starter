import {
  getCollection,
  getEntry,
  type CollectionEntry,
  type ReferenceDataEntry,
} from "astro:content";

export type PersonEntry = CollectionEntry<"people">;

/** What components take, instead of the collection entry. */
export interface PersonProps {
  id: string;
  name: string;
  role: string;
  company?: string;
  url?: string;
  bio?: string;
  image?: { src: ImageMetadata | string; alt: string };
  socials: { label: string; url: string }[];
  /** Their profile page's path, when they have one. */
  profilePath?: string;
}

export const profilePath = (id: string) => `/people/${id}/`;

export function personToProps(entry: PersonEntry): PersonProps {
  const { name, role, company, url, bio, image, socials = [], profile } = entry.data;
  return {
    id: entry.id,
    name,
    role,
    company,
    url,
    bio,
    image,
    socials,
    profilePath: profile ? profilePath(entry.id) : undefined,
  };
}

/** Throws on a dangling id. */
export async function getPerson(ref: ReferenceDataEntry<"people">): Promise<PersonEntry> {
  const entry = await getEntry(ref);
  if (!entry) throw new Error(`No person "${ref.id}" in src/content/people.yaml.`);
  return entry;
}

/** People with a profile page, by name. */
export async function getProfiles(): Promise<PersonEntry[]> {
  const people = await getCollection("people", (entry) => !!entry.data.profile);
  return people.sort((a, b) => a.data.name.localeCompare(b.data.name));
}
