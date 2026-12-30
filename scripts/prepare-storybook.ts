// predev:storybook: gives the local Storybook the site's content collections.
// `astro sync` stores them where a build reads them; Storybook's dev server, like
// `astro dev`, reads them from .astro/.
import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";

execFileSync("npx", ["astro", "sync"], { stdio: "inherit" });
copyFileSync("node_modules/.astro/data-store.json", ".astro/data-store.json");
