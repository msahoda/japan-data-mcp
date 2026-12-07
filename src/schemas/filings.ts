import { z } from "zod";

export const EDINET_DOC_TYPE_CODES = {
  "120": "Annual Securities Report (Yuho)",
  "130": "Amended Annual Securities Report",
  "140": "Quarterly Securities Report",
  "160": "Semi-Annual Securities Report",
  "180": "Extraordinary Report",
  "220": "Treasury Stock Purchase Report",
  "350": "Large Shareholding Report",
  "360": "Amended Large Shareholding Report",
} as const;

export const companyFilingsInputSchema = z
  .object({
    dates: z
      .array(
        z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD (JST)"),
      )
      .min(1)
      .max(7)
      .optional()
      .describe(
        "Filing dates in YYYY-MM-DD (JST), up to 7 dates. Defaults to today JST when omitted.",
      ),
    secCodes: z
      .array(
        z
          .string()
          .regex(
            /^[0-9A-Za-z]{4,5}$/,
            "Securities code must be a 4-character TSE code (e.g. 7203)",
          ),
      )
      .min(1)
      .max(50)
      .optional()
      .describe(
        "Optional list of 4-character TSE securities codes (e.g., 7203 for Toyota, 6758 for Sony).",
      ),
    docTypeCodes: z
      .array(
        z
          .string()
          .regex(
            /^\d{3}$/,
            "docTypeCode must be a 3-digit EDINET code (e.g. 120)",
          ),
      )
      .min(1)
      .max(20)
      .optional()
      .describe(
        "Optional list of 3-digit EDINET docTypeCodes (e.g., 120=Annual, 140=Quarterly, 160=Semi-Annual, 180=Extraordinary, 220=Treasury Stock, 350=Large Shareholding).",
      ),
    maxItems: z
      .number()
      .int()
      .min(1)
      .max(100)
      .default(20)
      .describe("Maximum number of filings to return (1-100, default: 20)."),
    enrichWithGbizInfo: z
      .boolean()
      .default(true)
      .describe(
        "Enrich filings with METI gBizINFO corporate profiles when available (default: true).",
      ),
    translateWithLlm: z
      .boolean()
      .default(false)
      .describe(
        "Enable Actor LLM English summary translation when configured on Apify (default: false).",
      ),
    skipProcessed: z
      .boolean()
      .default(false)
      .describe(
        "Skip filings previously processed by the Actor's nightly hash store (default: false for on-demand MCP queries).",
      ),
  })
  .strict();

export type CompanyFilingsInput = z.infer<typeof companyFilingsInputSchema>;
