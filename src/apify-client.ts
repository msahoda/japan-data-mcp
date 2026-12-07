import { APIFY_API_BASE_URL, DEFAULT_TIMEOUT_SECS } from "./config.js";

export type ApifyErrorCode =
  | "MISSING_TOKEN"
  | "HTTP_ERROR"
  | "TIMEOUT"
  | "NETWORK_ERROR"
  | "INVALID_RESPONSE";

export class ApifyClientError extends Error {
  readonly code: ApifyErrorCode;
  readonly statusCode?: number;

  constructor(code: ApifyErrorCode, message: string, statusCode?: number) {
    super(message);
    this.name = "ApifyClientError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Redacts explicit secrets (raw and URL-encoded) and known credential patterns
 * from arbitrary diagnostic or error text.
 */
export function maskSecrets(
  text: string,
  secrets: readonly (string | undefined)[] = [],
): string {
  let sanitized = text;

  for (const secret of secrets) {
    const trimmed = secret?.trim();
    if (!trimmed || trimmed.length < 4) {
      continue;
    }

    const candidates = new Set<string>([trimmed, encodeURIComponent(trimmed)]);
    for (const candidate of candidates) {
      if (candidate.length >= 4 && sanitized.includes(candidate)) {
        sanitized = sanitized.split(candidate).join("[REDACTED]");
      }
    }
  }

  sanitized = sanitized.replace(/Bearer\s+\S+/gi, "Bearer [REDACTED]");
  sanitized = sanitized.replace(/([?&]token=)[^&\s]+/gi, "$1[REDACTED]");
  sanitized = sanitized.replace(/apify_api_[A-Za-z0-9_-]+/g, "[REDACTED]");

  return sanitized;
}

export interface ApifyClientOptions {
  apifyToken?: string;
  baseUrl?: string;
  timeoutSecs?: number;
  fetchImpl?: typeof fetch;
  extraSecretsToMask?: readonly (string | undefined)[];
}

export interface RunActorOptions {
  timeoutSecs?: number;
}

export class ApifyClient {
  private readonly apifyToken: string | undefined;
  private readonly baseUrl: string;
  private readonly timeoutSecs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly secretsToMask: readonly (string | undefined)[];

  constructor(options: ApifyClientOptions = {}) {
    this.apifyToken = options.apifyToken;
    this.baseUrl = (options.baseUrl ?? APIFY_API_BASE_URL).replace(/\/+$/, "");
    this.timeoutSecs = options.timeoutSecs ?? DEFAULT_TIMEOUT_SECS;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.secretsToMask = [
      options.apifyToken,
      ...(options.extraSecretsToMask ?? []),
    ];
  }

  sanitize(text: string): string {
    return maskSecrets(text, this.secretsToMask);
  }

  /**
   * Executes a synchronous Apify Actor run and returns its dataset items.
   * APIFY_TOKEN is sent strictly via the Authorization: Bearer header.
   */
  async runSyncGetDatasetItems(
    actorId: string,
    input: Record<string, unknown>,
    options: RunActorOptions = {},
  ): Promise<unknown[]> {
    if (!this.apifyToken) {
      throw new ApifyClientError(
        "MISSING_TOKEN",
        "APIFY_TOKEN environment variable is required to run Apify Actors. Set APIFY_TOKEN in your MCP client environment configuration.",
      );
    }

    const effectiveTimeoutSecs = options.timeoutSecs ?? this.timeoutSecs;
    const url = `${this.baseUrl}/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?timeout=${effectiveTimeoutSecs}`;

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apifyToken}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout((effectiveTimeoutSecs + 5) * 1000),
      });
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError")
      ) {
        throw new ApifyClientError(
          "TIMEOUT",
          `Apify Actor request timed out after ${effectiveTimeoutSecs}s.`,
        );
      }

      const message = error instanceof Error ? error.message : String(error);
      throw new ApifyClientError(
        "NETWORK_ERROR",
        this.sanitize(`Network error calling Apify API: ${message}`),
      );
    }

    if (!response.ok) {
      let bodySnippet = "";
      try {
        const rawText = await response.text();
        bodySnippet = rawText.slice(0, 500).trim();
      } catch {
        bodySnippet = "";
      }

      const sanitizedSnippet = bodySnippet
        ? ` Details: ${this.sanitize(bodySnippet)}`
        : "";

      let hint = "";
      if (response.status === 401 || response.status === 403) {
        hint = " Verify that APIFY_TOKEN is valid and authorized for this Actor.";
      } else if (response.status === 402) {
        hint = " Apify usage limit reached or payment required on the account.";
      }

      throw new ApifyClientError(
        "HTTP_ERROR",
        `Apify API returned HTTP ${response.status} (${response.statusText || "Error"}).${hint}${sanitizedSnippet}`,
        response.status,
      );
    }

    let parsed: unknown;
    try {
      parsed = await response.json();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new ApifyClientError(
        "INVALID_RESPONSE",
        this.sanitize(`Failed to parse JSON response from Apify API: ${message}`),
      );
    }

    if (!Array.isArray(parsed)) {
      throw new ApifyClientError(
        "INVALID_RESPONSE",
        "Unexpected non-array dataset response from Apify API.",
      );
    }

    return parsed;
  }
}
