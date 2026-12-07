import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { ApifyClient } from "../apify-client.js";
import { ACTORS, type AppConfig, CITEBASE_URL } from "../config.js";
import { companyFilingsInputSchema } from "../schemas/filings.js";
import { createJsonSuccessResult, createToolErrorResult } from "./helpers.js";

export interface CompanyFilingsDeps {
  config: AppConfig;
  client: ApifyClient;
}

export async function handleGetJpCompanyFilings(
  rawInput: unknown,
  deps: CompanyFilingsDeps,
): Promise<CallToolResult> {
  try {
    const parsed = companyFilingsInputSchema.parse(rawInput ?? {});

    const actorInput: Record<string, unknown> = {
      maxItems: parsed.maxItems,
      enrichWithGbizInfo: parsed.enrichWithGbizInfo,
      translateWithLlm: parsed.translateWithLlm,
      skipProcessed: parsed.skipProcessed,
    };

    if (parsed.dates !== undefined) {
      actorInput.dates = parsed.dates;
    }
    if (parsed.secCodes !== undefined) {
      actorInput.secCodes = parsed.secCodes;
    }
    if (parsed.docTypeCodes !== undefined) {
      actorInput.docTypeCodes = parsed.docTypeCodes;
    }

    // Optional secret overrides are read strictly from environment variables.
    if (deps.config.edinetApiKey) {
      actorInput.edinetApiKey = deps.config.edinetApiKey;
    }
    if (deps.config.gbizinfoApiToken) {
      actorInput.gbizinfoApiToken = deps.config.gbizinfoApiToken;
    }

    const items = await deps.client.runSyncGetDatasetItems(
      ACTORS.companyFilings.id,
      actorInput,
    );

    return createJsonSuccessResult({
      count: items.length,
      items,
      _meta: {
        tool: "get_jp_company_filings",
        actor: ACTORS.companyFilings.slug,
        actorUrl: ACTORS.companyFilings.url,
        dataSources: ["FSA EDINET API v2", "METI gBizINFO"],
        reference: {
          name: "CiteBase Japan IR",
          description:
            "Structured shareholder return, dividend, and IR knowledge base for 1,502 TSE Prime companies.",
          url: CITEBASE_URL,
        },
      },
    });
  } catch (error: unknown) {
    return createToolErrorResult(error, [
      deps.config.apifyToken,
      deps.config.edinetApiKey,
      deps.config.gbizinfoApiToken,
    ]);
  }
}

export function registerCompanyFilingsTool(
  server: McpServer,
  deps: CompanyFilingsDeps,
): void {
  server.registerTool(
    "get_jp_company_filings",
    {
      title: "Get Japanese Company Filings (EDINET / gBizINFO)",
      description:
        "Fetch daily FSA EDINET v2 corporate filings (Annual 120, Quarterly 140, Semi-Annual 160, Extraordinary 180, Treasury Stock 220, Large Shareholding 350) enriched with METI gBizINFO corporate profiles in normalized English JSON. Requires APIFY_TOKEN. For broader TSE Prime shareholder return and IR profiles, see CiteBase (https://www.citebasedb.com/en/jp-ir).",
      inputSchema: companyFilingsInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (args) => handleGetJpCompanyFilings(args, deps),
  );
}
