/** Prints a problem and its details to stderr, and makes the script exit with 1 once it ends. */
export function reportProblem(title: string, details: string[] = []): void {
  console.error(`✖ ${title}`);
  for (const detail of details) console.error(`  • ${detail}`);
  process.exitCode = 1;
}

/** Reports a problem the script can't continue past. */
export function exitWithProblem(title: string, details: string[] = []): never {
  reportProblem(title, details);
  process.exit();
}
