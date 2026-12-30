/** Top-nav links: anchors or routes. */
const nav: { label: string; href: string }[] = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "SEO", href: "/#seo" },
  { label: "Brand", href: "/#brand" },
  { label: "Blog", href: "/blog/" },
  { label: "SEO Checklist", href: "/resources/new-website-seo-checklist/" },
];

/** Everything personal to this site. See SETUP.md. */
export const site = {
  /** Production URL, no trailing slash. */
  domain: "https://starter.zmoki.xyz",

  /** Shown in the header logo and footer copyright. */
  name: "Zmoki Astro Starter",

  /** The default meta description. */
  description:
    "A free Astro starter for personal and project websites, with a blog, technical SEO, and a brand guide. Your AI assistant sets it up for you.",

  nav,

  /** The site owner, in the footer and image credits. Authors are in src/content/people.yaml. */
  organization: {
    name: "Zarema Khalilova",
    url: "https://zmoki.xyz",
    /** For search engines: a site path to a square PNG of at least 112px. */
    logo: "/icon-512.png",
  },

  contact: {
    email: "hey@zmoki.xyz",
  },

  /** Standing asks: a click on a link to one, anywhere, fires `cta_clicked` with its key. */
  asks: {
    use_template: "https://github.com/Zmoki/zmoki-astro-starter",
    seo_checklist: "/resources/new-website-seo-checklist/",
  },

  social: {
    /** The footer link. */
    github: "https://github.com/Zmoki/zmoki-astro-starter",
  },

  copyright: {
    /** The first year in the footer. */
    year: 2026,
    images: {
      /** Your terms or licensing page, for each image's markup. */
      license: "https://starter.zmoki.xyz/legal/terms/",
    },
  },

  platform: {
    /** "cloudflare", "netlify", "vercel" or "amplify" (Amplify Hosting, not Gen 3). */
    deploy: "cloudflare",
    /** Where image originals live, a full URL; "" keeps them in src/images. See /images. */
    imagesCDNHost: "https://images.zmoki.xyz",
    /** Where PDFs live, a full URL; "" for none. See src/content/documents.yaml. */
    documentsStore: "https://images.zmoki.xyz/starter/documents",
  },
} as const;
