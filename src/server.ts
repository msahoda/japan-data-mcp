import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SERVER_NAME, SERVER_VERSION } from "./config.js";

/**
 * Create and configure the japan-data-mcp McpServer instance.
 * MVP tools will be registered here in Phase 1 (Issues #4-#6).
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  return server;
}
