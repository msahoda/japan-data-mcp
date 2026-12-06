export const SERVER_NAME = "japan-data-mcp";
export const SERVER_VERSION = "0.1.0";

export const APIFY_API_BASE_URL = "https://api.apify.com/v2";
export const CITEBASE_URL = "https://www.citebasedb.com/en/jp-ir";
export const DEFAULT_TIMEOUT_SECS = 120;

export const ACTORS = {
  companyFilings: {
    id: "XfebgFutkVcubnbp2",
    slug: "kur0.nek0/jp-company-filings-en",
    url: "https://apify.com/kur0.nek0/jp-company-filings-en",
  },
  localEvents: {
    id: "W2pdLebNU0u2IwJ0t",
    slug: "kur0.nek0/jp-local-events-en",
    url: "https://apify.com/kur0.nek0/jp-local-events-en",
  },
} as const;

export interface AppConfig {
  apifyToken: string | undefined;
  edinetApiKey: string | undefined;
  gbizinfoApiToken: string | undefined;
  timeoutSecs: number;
}

function normalizeSecret(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function parseTimeoutSecs(value: string | undefined): number {
  if (!value) {
    return DEFAULT_TIMEOUT_SECS;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_TIMEOUT_SECS;
  }
  return Math.min(parsed, 300);
}

/**
 * Load runtime configuration from environment variables without logging secret values.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    apifyToken: normalizeSecret(env.APIFY_TOKEN),
    edinetApiKey: normalizeSecret(env.EDINET_API_KEY),
    gbizinfoApiToken: normalizeSecret(env.GBIZINFO_API_TOKEN),
    timeoutSecs: parseTimeoutSecs(env.APIFY_TIMEOUT_SECS),
  };
}
