/** YYYY-MM-DD */
export const isoDate = (d: Date): string => d.toISOString().substring(0, 10);

/** "January 1, 2025" */
export const formatLongDate = (d: Date): string =>
  d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

/** "Jan 1, 2025", for the compact OG cards. */
export const formatShortDate = (d: Date): string =>
  d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
