import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ApifyClient } from "./apify-client.js";
import {
  type AppConfig,
  loadConfig,
  SERVER_NAME,
  SERVER_VERSION,
} from "./config.js";
import { registerCompanyFilingsTool } from "./tools/company-filings.js";
import { registerDataSourcesTool } from "./tools/data-sources.js";
import { registerLocalEventsTool } from "./tools/local-events.js";

export interface CreateServerOptions {
  config?: AppConfig;
  client?: ApifyClient;
}

/**
 * Create and configure the japan-data-mcp McpServer instance.
 */
export function createServer(options: CreateServerOptions = {}): McpServer {
  const config = options.config ?? loadConfig();
  const client =
    options.client ??
    new ApifyClient({
      apifyToken: config.apifyToken,
      timeoutSecs: config.timeoutSecs,
      extraSecretsToMask: [config.edinetApiKey, config.gbizinfoApiToken],
    });

  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  registerCompanyFilingsTool(server, { config, client });
  registerLocalEventsTool(server, { config, client });
  registerDataSourcesTool(server, config);

  return server;
}
