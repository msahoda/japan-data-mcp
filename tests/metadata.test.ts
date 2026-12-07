import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { SERVER_VERSION } from "../src/config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "../..");

describe("distribution metadata consistency", () => {
  it("keeps package.json, server.json, and SERVER_VERSION synchronized", () => {
    const pkg = JSON.parse(
      readFileSync(path.join(ROOT_DIR, "package.json"), "utf8"),
    ) as {
      name: string;
      version: string;
      mcpName?: string;
      publishConfig?: { access?: string };
    };

    const serverJson = JSON.parse(
      readFileSync(path.join(ROOT_DIR, "server.json"), "utf8"),
    ) as {
      name: string;
      description: string;
      version: string;
      packages: Array<{
        registryType: string;
        identifier: string;
        version: string;
        transport: { type: string };
        environmentVariables: Array<{
          name: string;
          isRequired: boolean;
          isSecret: boolean;
        }>;
      }>;
    };

    assert.equal(pkg.name, "japan-data-mcp");
    assert.equal(pkg.version, SERVER_VERSION);
    assert.equal(pkg.mcpName, "io.github.msahoda/japan-data-mcp");
    assert.equal(pkg.publishConfig?.access, "public");

    assert.equal(serverJson.name, pkg.mcpName);
    assert.equal(serverJson.version, pkg.version);
    assert.ok(
      serverJson.description.length <= 100,
      `server.json description too long (${serverJson.description.length})`,
    );

    const npmPkg = serverJson.packages[0];
    assert.ok(npmPkg);
    assert.equal(npmPkg.registryType, "npm");
    assert.equal(npmPkg.identifier, pkg.name);
    assert.equal(npmPkg.version, pkg.version);
    assert.equal(npmPkg.transport.type, "stdio");

    const apifyTokenVar = npmPkg.environmentVariables.find(
      (v) => v.name === "APIFY_TOKEN",
    );
    assert.ok(apifyTokenVar);
    assert.equal(apifyTokenVar.isRequired, true);
    assert.equal(apifyTokenVar.isSecret, true);
  });
});
