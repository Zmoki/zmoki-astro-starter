# Forms

Every form on the site, its id at the form provider, and what a submission unlocks. Change this file in the same commit as any form. How forms work and how to swap the provider: AGENTS.md → Swappable providers.

The provider is Brevo (account `BREVO_ACCOUNT_ID` in `src/components/forms/brevo.astro`). A form posts straight to Brevo, which checks the captcha, stores the contact, emails the asset and redirects to the thank-you page. Those steps are set up on the Brevo form, not in this repo.

| Form                                                        | Id (`formId`) and where it lives                                                                             | Unlocks                                                                                                              |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| SEO Checklist gate, `/resources/new-website-seo-checklist/` | `MUIFAN53VSzED40rvP…`, in the resource's frontmatter (`src/content/resources/new-website-seo-checklist.mdx`) | Brevo emails the checklist, then redirects to `/thank-you/resources/new-website-seo-checklist/`, which also links it |

Events: `resource_gate_viewed` and `resource_gate_submitted` (`src/ANALYTICS.md`).

For a new site, replace the row with your own forms, or delete it and the `form` blocks if you have none.
