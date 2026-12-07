import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { ApifyClient } from "../apify-client.js";
import { ACTORS, type AppConfig, CITEBASE_URL } from "../config.js";
import { localEventsInputSchema } from "../schemas/events.js";
import { createJsonSuccessResult, createToolErrorResult } from "./helpers.js";

export interface LocalEventsDeps {
  config: AppConfig;
  client: ApifyClient;
}

export async function handleSearchJpLocalEvents(
  rawInput: unknown,
  deps: LocalEventsDeps,
): Promise<CallToolResult> {
  try {
    const parsed = localEventsInputSchema.parse(rawInput ?? {});

    const actorInput: Record<string, unknown> = {
      portals: parsed.portals,
      query: parsed.query,
      maxDatasetsPerPortal: parsed.maxDatasetsPerPortal,
      maxItems: parsed.maxItems,
      onlyUpcoming: parsed.onlyUpcoming,
      translateWithLlm: parsed.translateWithLlm,
      skipProcessed: parsed.skipProcessed,
    };

    if (parsed.fromDate !== undefined) {
      actorInput.fromDate = parsed.fromDate;
    }
    if (parsed.prefectures !== undefined) {
      actorInput.prefectures = parsed.prefectures;
    }

    const items = await deps.client.runSyncGetDatasetItems(
      ACTORS.localEvents.id,
      actorInput,
    );

    return createJsonSuccessResult({
      count: items.length,
      items,
      _meta: {
        tool: "search_jp_local_events",
        actor: ACTORS.localEvents.slug,
        actorUrl: ACTORS.localEvents.url,
        dataSources: ["BODIK ODCS", "Tokyo Open Data CKAN"],
        license:
          "CC BY 4.0 (attribution required per source municipality/dataset)",
        reference: {
          name: "CiteBase Japan IR",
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

export function registerLocalEventsTool(
  server: McpServer,
  deps: LocalEventsDeps,
): void {
  server.registerTool(
    "search_jp_local_events",
    {
      title: "Search Japanese Local Events (BODIK / Tokyo Open Data)",
      description:
        "Search CC BY 4.0 Japanese municipal open-data event catalogs (BODIK ODCS and Tokyo Open Data CKAN) normalized into structured English JSON with dates, fees, and locations. Requires APIFY_TOKEN.",
      inputSchema: localEventsInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (args) => handleSearchJpLocalEvents(args, deps),
  );
}
