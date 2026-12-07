#!/usr/bin/env node
/**
 * Opt-in live E2E smoke test against the published Apify Actors via stdio MCP.
 * Requires APIFY_TOKEN in the environment. Never logs or prints secret values.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

if (!process.env.APIFY_TOKEN || !process.env.APIFY_TOKEN.trim()) {
  console.error(
    "[smoke-live] APIFY_TOKEN is not set.\n" +
      "Set APIFY_TOKEN in your shell before running live E2E verification.\n" +
      "Windows PowerShell example:\n" +
      '  $env:APIFY_TOKEN="apify_api_..."; $env:NODE_OPTIONS="--use-system-ca"; npm.cmd run test:live',
  );
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distIndexPath = path.resolve(__dirname, "../dist/index.js");

const child = spawn(process.execPath, [distIndexPath], {
  env: process.env,
  stdio: ["pipe", "pipe", "pipe"],
});

let stderr = "";
child.stderr.on("data", (chunk) => {
  stderr += chunk.toString();
});

let buffer = "";
const responses = new Map();
const waiters = new Map();

child.stdout.on("data", (chunk) => {
  buffer += chunk.toString();
  const lines = buffer.split(/\r?\n/);
  buffer = lines.pop() ?? "";
  for (const line of lines) {
    if (!line.trim()) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined) {
      responses.set(msg.id, msg);
      const resolve = waiters.get(msg.id);
      if (resolve) {
        waiters.delete(msg.id);
        resolve(msg);
      }
    }
  }
});

function send(payload) {
  child.stdin.write(`${JSON.stringify(payload)}\n`);
}

function waitFor(id, timeoutMs = 120000) {
  if (responses.has(id)) return Promise.resolve(responses.get(id));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timeout waiting for JSON-RPC id ${id}`)),
      timeoutMs,
    );
    waiters.set(id, (msg) => {
      clearTimeout(timer);
      resolve(msg);
    });
  });
}

(async () => {
  send({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "smoke-live", version: "0.1.0" },
    },
  });
  await waitFor(1, 10000);
  send({ jsonrpc: "2.0", method: "notifications/initialized" });

  send({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: { name: "list_jp_data_sources", arguments: {} },
  });
  const dsRes = await waitFor(2, 10000);
  assert.ok(!dsRes.result.isError);
  const dsJson = JSON.parse(dsRes.result.content[0].text);
  assert.equal(dsJson.configuration.apifyTokenConfigured, true);

  send({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: {
      name: "get_jp_company_filings",
      arguments: { maxItems: 1 },
    },
  });
  const filingsRes = await waitFor(3);
  assert.ok(
    !filingsRes.result.isError,
    `get_jp_company_filings error: ${filingsRes.result.content?.[0]?.text}`,
  );
  const filingsJson = JSON.parse(filingsRes.result.content[0].text);
  assert.ok(Array.isArray(filingsJson.items));
  assert.ok(filingsJson._meta?.actorUrl);

  send({
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: {
      name: "search_jp_local_events",
      arguments: { maxItems: 1, maxDatasetsPerPortal: 1 },
    },
  });
  const eventsRes = await waitFor(4);
  assert.ok(
    !eventsRes.result.isError,
    `search_jp_local_events error: ${eventsRes.result.content?.[0]?.text}`,
  );
  const eventsJson = JSON.parse(eventsRes.result.content[0].text);
  assert.ok(Array.isArray(eventsJson.items));
  assert.ok(eventsJson._meta?.actorUrl);

  assert.equal(stderr, "");
  console.log(
    JSON.stringify({
      status: "LIVE_E2E_PASSED",
      filingsCount: filingsJson.count,
      eventsCount: eventsJson.count,
    }),
  );
})()
  .catch((err) => {
    console.error("[smoke-live] Failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => {
    child.kill();
  });
