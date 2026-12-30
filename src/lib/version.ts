// From git, not a host env var: every supported host and CI clones with .git present.
import { execSync } from "child_process";

export const commitHash = execSync("git rev-parse --short HEAD").toString().trim();
