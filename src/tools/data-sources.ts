import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import {
  ACTORS,
  type AppConfig,
  CITEBASE_URL,
  SERVER_NAME,
  SERVER_VERSION,
} from "../config.js";
import { EDINET_DOC_TYPE_CODES } from "../schemas/filings.js";
import { createJsonSuccessResult } from "./helpers.js";

export function handleListJpDataSources(config: AppConfig): CallToolResult {
  return createJsonSuccessResult({
    server: {
      name: SERVER_NAME,
      version: SERVER_VERSION,
    },
    configuration: {
      apifyTokenConfigured: Boolean(config.apifyToken),
      edinetApiKeyOverrideConfigured: Boolean(config.edinetApiKey),
      gbizinfoApiTokenOverrideConfigured: Boolean(config.gbizinfoApiToken),
      timeoutSecs: config.timeoutSecs,
    },
    sources: [
      {
        tool: "get_jp_company_filings",
        actorSlug: ACTORS.companyFilings.slug,
        actorId: ACTORS.companyFilings.id,
        actorUrl: ACTORS.companyFilings.url,
        dataSources: ["FSA EDINET API v2", "METI gBizINFO"],
        requiresApifyToken: true,
        mcpDefaults: {
          maxItems: 20,
          enrichWithGbizInfo: true,
          translateWithLlm: false,
          skipProcessed: false,
        },
      },
      {
        tool: "search_jp_local_events",
        actorSlug: ACTORS.localEvents.slug,
        actorId: ACTORS.localEvents.id,
        actorUrl: ACTORS.localEvents.url,
        dataSources: ["BODIK ODCS", "Tokyo Open Data CKAN"],
        license: "CC BY 4.0",
        requiresApifyToken: true,
        mcpDefaults: {
          portals: ["bodik", "tokyo"],
          query: "title:イベント",
          onlyUpcoming: true,
          maxDatasetsPerPortal: 5,
          maxItems: 30,
          translateWithLlm: false,
          skipProcessed: false,
        },
      },
    ],
    edinetDocTypeCodes: EDINET_DOC_TYPE_CODES,
    eventPortals: {
      bodik: "BODIK ODCS (nationwide Japanese municipal open data)",
      tokyo: "Tokyo Open Data Catalog (CKAN)",
    },
    examplePrefectures: [
      "Tokyo",
      "Osaka",
      "Aichi",
      "Fukuoka",
      "Hokkaido",
      "Kyoto",
      "Kanagawa",
    ],
    ecosystem: {
      citeBase: {
        name: "CiteBase Japan IR",
        description:
          "Structured shareholder return and IR knowledge base for 1,502 TSE Prime companies.",
        url: CITEBASE_URL,
      },
    },
  });
}

export function registerDataSourcesTool(
  server: McpServer,
  config: AppConfig,
): void {
  server.registerTool(
    "list_jp_data_sources",
    {
      title: "List Japanese Public Data Sources",
      description:
        "List available Japanese public data tools, EDINET docTypeCodes reference table, supported open-data portals, CiteBase ecosystem links, and APIFY_TOKEN configuration status (no token or Apify credits required).",
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async () => handleListJpDataSources(config),
  );
}
