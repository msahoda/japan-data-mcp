import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { localEventsInputSchema } from "../src/schemas/events.js";
import { companyFilingsInputSchema } from "../src/schemas/filings.js";

describe("companyFilingsInputSchema", () => {
  it("applies safe MCP defaults including skipProcessed=false", () => {
    const parsed = companyFilingsInputSchema.parse({});
    assert.deepEqual(parsed, {
      maxItems: 20,
      enrichWithGbizInfo: true,
      translateWithLlm: false,
      skipProcessed: false,
    });
  });

  it("accepts valid dates, 4-5 char secCodes, and 3-digit docTypeCodes", () => {
    const parsed = companyFilingsInputSchema.parse({
      dates: ["2026-12-07"],
      secCodes: ["7203", "285A"],
      docTypeCodes: ["120", "350"],
      maxItems: 50,
    });

    assert.deepEqual(parsed.dates, ["2026-12-07"]);
    assert.deepEqual(parsed.secCodes, ["7203", "285A"]);
    assert.deepEqual(parsed.docTypeCodes, ["120", "350"]);
    assert.equal(parsed.maxItems, 50);
  });

  it("rejects invalid date formats, out-of-range limits, and malformed codes", () => {
    assert.throws(() =>
      companyFilingsInputSchema.parse({ dates: ["2026/12/07"] }),
    );
    assert.throws(() =>
      companyFilingsInputSchema.parse({
        dates: [
          "2026-12-01",
          "2026-12-02",
          "2026-12-03",
          "2026-12-04",
          "2026-12-05",
          "2026-12-06",
          "2026-12-07",
          "2026-12-08",
        ],
      }),
    );
    assert.throws(() =>
      companyFilingsInputSchema.parse({ docTypeCodes: ["12"] }),
    );
    assert.throws(() =>
      companyFilingsInputSchema.parse({ secCodes: ["BADCODE"] }),
    );
    assert.throws(() => companyFilingsInputSchema.parse({ maxItems: 0 }));
    assert.throws(() => companyFilingsInputSchema.parse({ maxItems: 101 }));
  });

  it("strictly rejects secret key fields in tool arguments", () => {
    for (const secretKey of [
      "apifyToken",
      "edinetApiKey",
      "gbizinfoApiToken",
    ]) {
      assert.throws(() =>
        companyFilingsInputSchema.parse({ [secretKey]: "secret-value" }),
      );
    }
  });
});

describe("localEventsInputSchema", () => {
  it("applies safe MCP defaults including skipProcessed=false", () => {
    const parsed = localEventsInputSchema.parse({});
    assert.deepEqual(parsed, {
      portals: ["bodik", "tokyo"],
      query: "title:イベント",
      onlyUpcoming: true,
      maxDatasetsPerPortal: 5,
      maxItems: 30,
      translateWithLlm: false,
      skipProcessed: false,
    });
  });

  it("accepts valid prefectures, fromDate, and portal subset", () => {
    const parsed = localEventsInputSchema.parse({
      prefectures: ["Tokyo", "Fukuoka"],
      portals: ["tokyo"],
      fromDate: "2026-12-07",
      maxItems: 10,
    });

    assert.deepEqual(parsed.prefectures, ["Tokyo", "Fukuoka"]);
    assert.deepEqual(parsed.portals, ["tokyo"]);
    assert.equal(parsed.fromDate, "2026-12-07");
    assert.equal(parsed.maxItems, 10);
  });

  it("rejects invalid portals, dates, bounds, and secret fields", () => {
    assert.throws(() =>
      localEventsInputSchema.parse({ portals: ["unknown"] }),
    );
    assert.throws(() =>
      localEventsInputSchema.parse({ fromDate: "12-07-2026" }),
    );
    assert.throws(() =>
      localEventsInputSchema.parse({ maxDatasetsPerPortal: 16 }),
    );
    assert.throws(() => localEventsInputSchema.parse({ maxItems: 201 }));
    assert.throws(() =>
      localEventsInputSchema.parse({ apifyToken: "secret-value" }),
    );
  });
});
