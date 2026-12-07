import { z } from "zod";

export const EVENT_PORTALS = ["bodik", "tokyo"] as const;

export const localEventsInputSchema = z
  .object({
    prefectures: z
      .array(z.string().trim().min(1).max(40))
      .min(1)
      .max(47)
      .optional()
      .describe(
        "Optional list of English prefecture names to filter (e.g., Tokyo, Osaka, Aichi, Fukuoka).",
      ),
    portals: z
      .array(z.enum(EVENT_PORTALS))
      .min(1)
      .max(2)
      .default(["bodik", "tokyo"])
      .describe(
        "Open-data portals to query: bodik (BODIK ODCS) and/or tokyo (Tokyo Open Data CKAN).",
      ),
    query: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .default("title:イベント")
      .describe("CKAN package_search query string (default: 'title:イベント')."),
    fromDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "fromDate must be YYYY-MM-DD (JST)")
      .optional()
      .describe(
        "Optional lower-bound date (YYYY-MM-DD, JST) when onlyUpcoming is true.",
      ),
    onlyUpcoming: z
      .boolean()
      .default(true)
      .describe("Return only upcoming or ongoing events (default: true)."),
    maxDatasetsPerPortal: z
      .number()
      .int()
      .min(1)
      .max(15)
      .default(5)
      .describe(
        "Maximum recently updated CC BY CSV datasets to fetch per portal (1-15, default: 5).",
      ),
    maxItems: z
      .number()
      .int()
      .min(1)
      .max(200)
      .default(30)
      .describe(
        "Maximum number of event records to return (1-200, default: 30).",
      ),
    translateWithLlm: z
      .boolean()
      .default(false)
      .describe(
        "Enable Actor LLM English translation when configured on Apify (default: false).",
      ),
    skipProcessed: z
      .boolean()
      .default(false)
      .describe(
        "Skip events previously processed by the Actor's nightly hash store (default: false for on-demand MCP queries).",
      ),
  })
  .strict();

export type LocalEventsInput = z.infer<typeof localEventsInputSchema>;
