/**
 * Preloaded by `bun test` (see bunfig.toml). Unit tests exercise modules that
 * read validated environment variables at import time, so give them stable
 * values that do not depend on the developer's `.env` file.
 */
process.env.SKIP_ENV_VALIDATION ??= 'true';
process.env.NEXT_PUBLIC_API_URL ??= 'http://api.test';
process.env.NEXT_PUBLIC_STELLAR_NETWORK ??= 'testnet';
