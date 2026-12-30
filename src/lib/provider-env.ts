// Where a provider's id can come from besides its config file: the host's environment.
// Vite fills import.meta.env; plain node (scripts/generate-headers.ts) has only process.env.
export const providerEnv: Partial<ImportMetaEnv> = import.meta.env ?? process.env;
