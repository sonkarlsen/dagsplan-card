import { build } from "esbuild";
import { readFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync("package.json", "utf8"));
await build({
  entryPoints: ["src/index.js"], outfile: "dist/dagsplan-card.js", bundle: true, minify: true,
  format: "esm", target: "safari17", charset: "utf8", legalComments: "inline", conditions: ["production"],
  define: { __VERSION__: JSON.stringify(version) }, logLevel: "info",
});
