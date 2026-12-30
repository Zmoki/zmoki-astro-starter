# Redirects

Host-neutral redirects, one CSV per group, merged in filename order.

```csv
source,destination,code
/feed/old-slug/,/blog/1-new-slug/,301
/legacy/,/blog/,
```

After an edit, run `npm run build:redirects` and commit the CSV with the regenerated file. The format, hosts and limits: the [`/redirects` skill](../../.claude/skills/redirects/SKILL.md).
