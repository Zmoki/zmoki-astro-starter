// Vite fills import.meta.env; plain node (scripts/generate-headers.ts) has only process.env.
export const providerEnv: Partial<ImportMetaEnv> = import.meta.env ?? process.env;
