import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { ApifyClient } from "../src/apify-client.js";
import { ACTORS, type AppConfig, CITEBASE_URL } from "../src/config.js";
import { handleGetJpCompanyFilings } from "../src/tools/company-filings.js";
import { handleListJpDataSources } from "../src/tools/data-sources.js";
import { handleSearchJpLocalEvents } from "../src/tools/local-events.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_INDEX_PATH = path.resolve(__dirname, "../../dist/index.js");

function makeConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    apifyToken: "apify_api_test_token_1234",
    edinetApiKey: undefined,
    gbizinfoApiToken: undefined,
    timeoutSecs: 120,
    ...overrides,
  };
}

describe("MCP tool handlers", () => {
  it("list_jp_data_sources reports status booleans without exposing tokens", () => {
    const secret = "apify_api_do_not_leak_999";
    const resultUnset = handleListJpDataSources(
      makeConfig({ apifyToken: undefined }),
    );
    const jsonUnset = JSON.parse(
      (resultUnset.content[0] as { text: string }).text,
    );
    assert.equal(jsonUnset.configuration.apifyTokenConfigured, false);
    assert.equal(jsonUnset.ecosystem.citeBase.url, CITEBASE_URL);
    assert.ok(jsonUnset.edinetDocTypeCodes["120"]);

    const resultSet = handleListJpDataSources(
      makeConfig({ apifyToken: secret }),
    );
    const textSet = (resultSet.content[0] as { text: string }).text;
    const jsonSet = JSON.parse(textSet);
    assert.equal(jsonSet.configuration.apifyTokenConfigured, true);
    assert.equal(textSet.includes(secret), false);
  });

  it("get_jp_company_filings sends skipProcessed=false, optional env secrets only when set, and CiteBase _meta", async () => {
    const calls: Array<{ actorId: string; input: Record<string, unknown> }> =
      [];

    const mockClient = {
      runSyncGetDatasetItems: async (
        actorId: string,
        input: Record<string, unknown>,
      ) => {
        calls.push({ actorId, input });
        return [{ docID: "S100TEST", secCode: "7203" }];
      },
    } as unknown as ApifyClient;

    const configWithoutOverrides = makeConfig();
    const res1 = await handleGetJpCompanyFilings(
      { secCodes: ["7203"] },
      { config: configWithoutOverrides, client: mockClient },
    );

    assert.equal(res1.isError, undefined);
    assert.equal(calls[0].actorId, ACTORS.companyFilings.id);
    assert.equal(calls[0].input.skipProcessed, false);
    assert.equal("edinetApiKey" in calls[0].input, false);
    assert.equal("gbizinfoApiToken" in calls[0].input, false);

    const payload1 = JSON.parse((res1.content[0] as { text: string }).text);
    assert.equal(payload1.count, 1);
    assert.equal(payload1._meta.actorUrl, ACTORS.companyFilings.url);
    assert.equal(payload1._meta.reference.url, CITEBASE_URL);

    const configWithOverrides = makeConfig({
      edinetApiKey: "edinet_secret_override_11",
      gbizinfoApiToken: "gbiz_secret_override_22",
    });
    await handleGetJpCompanyFilings(
      {},
      { config: configWithOverrides, client: mockClient },
    );
    assert.equal(calls[1].input.edinetApiKey, "edinet_secret_override_11");
    assert.equal(calls[1].input.gbizinfoApiToken, "gbiz_secret_override_22");
  });

  it("get_jp_company_filings redacts all configured secrets on failure", async () => {
    const config = makeConfig({
      apifyToken: "apify_api_secret_A",
      edinetApiKey: "edinet_secret_B",
      gbizinfoApiToken: "gbiz_secret_C",
    });

    const failingClient = {
      runSyncGetDatasetItems: async () => {
        throw new Error(
          `Failed: ${config.apifyToken} / ${config.edinetApiKey} / ${config.gbizinfoApiToken}`,
        );
      },
    } as unknown as ApifyClient;

    const res = await handleGetJpCompanyFilings({}, { config, client: failingClient });
    assert.equal(res.isError, true);
    const text = (res.content[0] as { text: string }).text;
    assert.equal(text.includes("apify_api_secret_A"), false);
    assert.equal(text.includes("edinet_secret_B"), false);
    assert.equal(text.includes("gbiz_secret_C"), false);
    assert.match(text, /\[REDACTED\]/);
  });

  it("search_jp_local_events targets Actor #4 with skipProcessed=false and CC BY 4.0 _meta", async () => {
    const calls: Array<{ actorId: string; input: Record<string, unknown> }> =
      [];

    const mockClient = {
      runSyncGetDatasetItems: async (
        actorId: string,
        input: Record<string, unknown>,
      ) => {
        calls.push({ actorId, input });
        return [{ eventName: "Tokyo Tech Meetup", prefecture: "Tokyo" }];
      },
    } as unknown as ApifyClient;

    const res = await handleSearchJpLocalEvents(
      { prefectures: ["Tokyo"] },
      { config: makeConfig(), client: mockClient },
    );

    assert.equal(res.isError, undefined);
    assert.equal(calls[0].actorId, ACTORS.localEvents.id);
    assert.equal(calls[0].input.skipProcessed, false);

    const payload = JSON.parse((res.content[0] as { text: string }).text);
    assert.equal(payload.count, 1);
    assert.equal(payload._meta.actorUrl, ACTORS.localEvents.url);
    assert.match(payload._meta.license, /CC BY 4\.0/);
  });
});

describe("stdio MCP server integration", () => {
  it("lists 3 tools without secret properties and handles token-free vs missing-token calls cleanly", async () => {
    const env = { ...process.env };
    delete env.APIFY_TOKEN;
    delete env.EDINET_API_KEY;
    delete env.GBIZINFO_API_TOKEN;

    const child = spawn(process.execPath, [DIST_INDEX_PATH], {
      env,
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    let buffer = "";
    const responses = new Map<number, Record<string, unknown>>();
    const waiters = new Map<number, (msg: Record<string, unknown>) => void>();

    child.stdout.on("data", (chunk: Buffer) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        const parsed = JSON.parse(line) as Record<string, unknown>;
        if (typeof parsed.id === "number") {
          responses.set(parsed.id, parsed);
          const resolve = waiters.get(parsed.id);
          if (resolve) {
            waiters.delete(parsed.id);
            resolve(parsed);
          }
        }
      }
    });

    const send = (payload: Record<string, unknown>) => {
      child.stdin.write(`${JSON.stringify(payload)}\n`);
    };

    const waitFor = (id: number) => {
      const existing = responses.get(id);
      if (existing) return Promise.resolve(existing);
      return new Promise<Record<string, unknown>>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error(`Timeout waiting for JSON-RPC id ${id}`)),
          5000,
        );
        waiters.set(id, (msg) => {
          clearTimeout(timer);
          resolve(msg);
        });
      });
    };

    try {
      send({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2024-11-05",
          capabilities: {},
          clientInfo: { name: "node-test", version: "1.0.0" },
        },
      });
      const initMsg = (await waitFor(1)) as {
        result: { serverInfo: { name: string } };
      };
      assert.equal(initMsg.result.serverInfo.name, "japan-data-mcp");

      send({ jsonrpc: "2.0", method: "notifications/initialized" });

      send({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
      const listMsg = (await waitFor(2)) as {
        result: {
          tools: Array<{
            name: string;
            inputSchema?: { properties?: Record<string, unknown> };
          }>;
        };
      };

      const names = listMsg.result.tools.map((t) => t.name).sort();
      assert.deepEqual(names, [
        "get_jp_company_filings",
        "list_jp_data_sources",
        "search_jp_local_events",
      ]);

      for (const tool of listMsg.result.tools) {
        const props = Object.keys(tool.inputSchema?.properties ?? {});
        for (const forbidden of [
          "apifyToken",
          "edinetApiKey",
          "gbizinfoApiToken",
        ]) {
          assert.equal(props.includes(forbidden), false);
        }
      }

      send({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "list_jp_data_sources", arguments: {} },
      });
      const dsMsg = (await waitFor(3)) as {
        result: { isError?: boolean; content: Array<{ text: string }> };
      };
      assert.ok(!dsMsg.result.isError);
      const dsBody = JSON.parse(dsMsg.result.content[0].text);
      assert.equal(dsBody.configuration.apifyTokenConfigured, false);

      send({
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: { name: "get_jp_company_filings", arguments: {} },
      });
      const missingMsg = (await waitFor(4)) as {
        result: { isError?: boolean; content: Array<{ text: string }> };
      };
      assert.equal(missingMsg.result.isError, true);
      const missingBody = JSON.parse(missingMsg.result.content[0].text);
      assert.equal(missingBody.error.code, "MISSING_TOKEN");

      assert.equal(stderr, "");
    } finally {
      child.kill();
    }
  });
});
