// Gives the local Storybook the site's content: `astro sync` stores it where a build reads
// it, but Storybook's dev server, like `astro dev`, reads .astro/.
import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";

execFileSync("npx", ["astro", "sync"], { stdio: "inherit" });
copyFileSync("node_modules/.astro/data-store.json", ".astro/data-store.json");
