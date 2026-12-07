#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { maskSecrets } from "./apify-client.js";
import { createServer } from "./server.js";

async function main(): Promise<void> {
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const safeMessage = maskSecrets(rawMessage, [
    process.env.APIFY_TOKEN,
    process.env.EDINET_API_KEY,
    process.env.GBIZINFO_API_TOKEN,
  ]);
  console.error(`[japan-data-mcp] Fatal startup error: ${safeMessage}`);
  process.exit(1);
});
