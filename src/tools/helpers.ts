import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { ZodError } from "zod";
import { ApifyClientError, maskSecrets } from "../apify-client.js";

export function createJsonSuccessResult(payload: unknown): CallToolResult {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

export function createToolErrorResult(
  error: unknown,
  secretsToMask: readonly (string | undefined)[] = [],
): CallToolResult {
  let code = "INTERNAL_ERROR";
  let statusCode: number | undefined;
  let message: string;

  if (error instanceof ApifyClientError) {
    code = error.code;
    statusCode = error.statusCode;
    message = error.message;
  } else if (error instanceof ZodError) {
    code = "VALIDATION_ERROR";
    message = error.issues
      .map((issue) => {
        const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
        return `${path}${issue.message}`;
      })
      .join("; ");
  } else if (error instanceof Error) {
    message = error.message;
  } else {
    message = String(error);
  }

  const sanitizedMessage = maskSecrets(message, secretsToMask);

  return {
    isError: true,
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            error: {
              code,
              ...(statusCode !== undefined ? { statusCode } : {}),
              message: sanitizedMessage,
            },
          },
          null,
          2,
        ),
      },
    ],
  };
}
