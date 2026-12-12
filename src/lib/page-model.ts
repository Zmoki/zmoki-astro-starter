// The page model's two widths, shared by Hero and Section so a band and the Hero above
// it line up. Change the reading column here. See AGENTS.md → Page model.
export const PAGE_WIDTHS = {
  /** The landing width. */
  wide: "max-w-6xl",
  /** The reading column, for prose and the page Hero's card. */
  read: "max-w-4xl",
} as const;
