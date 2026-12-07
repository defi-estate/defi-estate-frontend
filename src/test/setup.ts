/**
 * Preloaded by `bun test` (see bunfig.toml). Unit tests exercise modules that
 * read validated environment variables at import time, so pin values that do
 * not depend on the developer's shell or `.env` file.
 */
process.env.SKIP_ENV_VALIDATION = 'true';
process.env.NEXT_PUBLIC_API_URL = 'http://api.test';
process.env.NEXT_PUBLIC_STELLAR_NETWORK = 'testnet';
delete process.env.NEXT_PUBLIC_USE_MOCK_API;
delete process.env.LHCI_MOCK_API;
