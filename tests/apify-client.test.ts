import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ApifyClient,
  ApifyClientError,
  maskSecrets,
} from "../src/apify-client.js";

describe("maskSecrets", () => {
  it("redacts explicit secrets in raw and URL-encoded forms", () => {
    const rawSecret = "secret_token+abc/123=";
    const encoded = encodeURIComponent(rawSecret);
    const input = `raw=${rawSecret} encoded=${encoded} ok=visible`;

    const masked = maskSecrets(input, [rawSecret]);

    assert.equal(masked.includes(rawSecret), false);
    assert.equal(masked.includes(encoded), false);
    assert.equal(masked, "raw=[REDACTED] encoded=[REDACTED] ok=visible");
  });

  it("redacts Bearer headers, query token params, and apify_api_ patterns", () => {
    const input =
      "Authorization: Bearer my-bearer-val url=https://example.com?foo=1&token=xyz999 token2=apify_api_AbCdEf123456";

    const masked = maskSecrets(input);

    assert.equal(masked.includes("my-bearer-val"), false);
    assert.equal(masked.includes("xyz999"), false);
    assert.equal(masked.includes("apify_api_AbCdEf123456"), false);
    assert.match(masked, /Bearer \[REDACTED\]/);
    assert.match(masked, /&token=\[REDACTED\]/);
  });

  it("ignores undefined, empty, or very short (<4 char) secrets", () => {
    const input = "abc 123 normal text";
    const masked = maskSecrets(input, [undefined, "", "   ", "abc"]);
    assert.equal(masked, input);
  });
});

describe("ApifyClient", () => {
  it("throws MISSING_TOKEN when apifyToken is omitted", async () => {
    const client = new ApifyClient({ apifyToken: undefined });

    await assert.rejects(
      () => client.runSyncGetDatasetItems("XfebgFutkVcubnbp2", {}),
      (error: unknown) => {
        assert.ok(error instanceof ApifyClientError);
        assert.equal(error.code, "MISSING_TOKEN");
        return true;
      },
    );
  });

  it("sends APIFY_TOKEN strictly in Authorization: Bearer header and never in URL", async () => {
    const secret = "apify_api_SuperSecretToken999";
    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;

    const mockFetch: typeof fetch = async (input, init) => {
      capturedUrl = typeof input === "string" ? input : input.toString();
      capturedInit = init;
      return new Response(JSON.stringify([{ id: 1, companyName: "Test KK" }]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const client = new ApifyClient({
      apifyToken: secret,
      timeoutSecs: 45,
      fetchImpl: mockFetch,
    });

    const items = await client.runSyncGetDatasetItems("XfebgFutkVcubnbp2", {
      maxItems: 5,
    });

    assert.equal(
      capturedUrl,
      "https://api.apify.com/v2/acts/XfebgFutkVcubnbp2/run-sync-get-dataset-items?timeout=45",
    );
    assert.equal(capturedUrl.includes(secret), false);
    assert.equal(capturedUrl.includes("token="), false);
    assert.equal(capturedInit?.method, "POST");

    const headers = capturedInit?.headers as Record<string, string>;
    assert.equal(headers.Authorization, `Bearer ${secret}`);
    assert.equal(headers["Content-Type"], "application/json");
    assert.deepEqual(items, [{ id: 1, companyName: "Test KK" }]);
  });

  it("redacts secrets from upstream HTTP error bodies (401/402/403/500)", async () => {
    const secret = "apify_api_SecretEchoTest123";

    for (const status of [401, 402, 403, 500]) {
      const mockFetch: typeof fetch = async () =>
        new Response(
          `Upstream error echoing Bearer ${secret} and ?token=${secret}`,
          { status, statusText: "Error" },
        );

      const client = new ApifyClient({
        apifyToken: secret,
        fetchImpl: mockFetch,
      });

      await assert.rejects(
        () => client.runSyncGetDatasetItems("XfebgFutkVcubnbp2", {}),
        (error: unknown) => {
          assert.ok(error instanceof ApifyClientError);
          assert.equal(error.code, "HTTP_ERROR");
          assert.equal(error.statusCode, status);
          assert.equal(error.message.includes(secret), false);
          assert.match(error.message, /\[REDACTED\]/);
          return true;
        },
      );
    }
  });

  it("maps TimeoutError/AbortError to TIMEOUT", async () => {
    const mockFetch: typeof fetch = async () => {
      const err = new Error("The operation timed out");
      err.name = "TimeoutError";
      throw err;
    };

    const client = new ApifyClient({
      apifyToken: "apify_api_valid",
      timeoutSecs: 10,
      fetchImpl: mockFetch,
    });

    await assert.rejects(
      () => client.runSyncGetDatasetItems("XfebgFutkVcubnbp2", {}),
      (error: unknown) => {
        assert.ok(error instanceof ApifyClientError);
        assert.equal(error.code, "TIMEOUT");
        assert.match(error.message, /10s/);
        return true;
      },
    );
  });

  it("redacts secrets in NETWORK_ERROR messages", async () => {
    const secret = "apify_api_NetSecret456";
    const mockFetch: typeof fetch = async () => {
      throw new Error(`connect failed using ${secret}`);
    };

    const client = new ApifyClient({
      apifyToken: secret,
      fetchImpl: mockFetch,
    });

    await assert.rejects(
      () => client.runSyncGetDatasetItems("XfebgFutkVcubnbp2", {}),
      (error: unknown) => {
        assert.ok(error instanceof ApifyClientError);
        assert.equal(error.code, "NETWORK_ERROR");
        assert.equal(error.message.includes(secret), false);
        assert.match(error.message, /\[REDACTED\]/);
        return true;
      },
    );
  });

  it("throws INVALID_RESPONSE when response JSON is not an array", async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ data: [] }), { status: 200 });

    const client = new ApifyClient({
      apifyToken: "apify_api_valid",
      fetchImpl: mockFetch,
    });

    await assert.rejects(
      () => client.runSyncGetDatasetItems("XfebgFutkVcubnbp2", {}),
      (error: unknown) => {
        assert.ok(error instanceof ApifyClientError);
        assert.equal(error.code, "INVALID_RESPONSE");
        return true;
      },
    );
  });
});
